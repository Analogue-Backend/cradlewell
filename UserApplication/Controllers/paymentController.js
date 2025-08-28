const dotenv = require("dotenv").config();

const UserSubscription = require("../../Models/UserSubscriptionModel");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const UserModel = require("../../Models/UserModel");
const CarePackages = require("../../Models/CarePackageModel");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_SECRET,
  // key_id: 'rzp_test_HsQvSfQkRqaNWN',
  // key_secret: 'DmJEesW997kI4EuRR0Rtdh30',
});

//subscribe to package
exports.subscribeToPackage = async (req, res) => {
  try {
    const userId = req.userId ;
    // const userId = req.userId || req.body.userId;
    const { carePackageId, selectedTimeSlot, startDate, babyId, isTrial, duration } = req.body;

    if (!carePackageId || !selectedTimeSlot || !babyId || !startDate) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.profile.isKycVerified !== true) {
      return res.status(403).json({ message: "KYC verification is required to subscribe" });
    }

    const carePackage = await CarePackages.findById(carePackageId);
    if (!carePackage) return res.status(404).json({ message: "Care Package not found" });

    const parsedStartDate = new Date(startDate);
    let endDate = new Date(parsedStartDate); // default to startDate

    let price = 0;

    if (isTrial) {
      const existingTrial = await UserSubscription.findOne({ userId, isTrial: true });
      if (existingTrial) {
        return res.status(400).json({ message: "Trial already used" });
      }

      // For trial: startDate = endDate (same day), duration = 1 day, amount = 0
    } else {
      if (![15, 30].includes(Number(duration))) {
        return res.status(400).json({ message: "Invalid duration. Must be 15 or 30 days" });
      }

      price = Number(duration) === 15 ? Math.floor(carePackage.price / 2) : carePackage.price;

      endDate.setDate(parsedStartDate.getDate() + Number(duration) - 1);
    }

    const amountInPaise = price * 100;

    const newSubscription = new UserSubscription({
      userId,
      carePackageId,
      selectedTimeSlot,
      packageName: carePackage.name,
      babyId,
      isTrial,
      startDate: parsedStartDate,
      endDate,
      duration: isTrial ? 1 : Number(duration),
      paymentStatus: isTrial ? "paid" : "pending",
      amountPaid: isTrial ? 0 : amountInPaise,
    });
    await newSubscription.save();

    if (isTrial) {
      return res.status(200).json({ message: "Trial Activated", subscription: newSubscription });
    }

    if (amountInPaise > 5000000) {
      return res.status(400).json({ message: "Amount exceeds Razorpay limit of ₹5,00,000" });
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });


    newSubscription.razorpayOrderId = razorpayOrder.id;
    await newSubscription.save();

    return res.status(200).json({
      message: "Payment Required",
      subscriptionId: newSubscription._id,
      key_id: process.env.RAZORPAY_KEY_ID,
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    });

    
  } catch (error) {
    console.error("Subscription Error:", error);
    return res.status(500).json({ message: "Subscription failed", error: error.message });
  }
};


exports.verifySubscriptionPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      subscriptionId,
    } = req.body;

    console.log("rest 2")
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto.createHmac('sha256', process.env.RAZORPAY_SECRET).update(sign).digest('hex');
    console.log("expectedSign      ", expectedSign);
    console.log("razorpay_signature", razorpay_signature);

    if (expectedSign !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }

    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) return res.status(404).json({ message: "Subscription not found" });

    if (subscription.paymentStatus === "paid") {
      return res.status(400).json({ message: "Payment already verified" });
    }

    subscription.paymentStatus = "paid";
    subscription.razorpayPaymentId = razorpay_payment_id;
    subscription.subscribedAt = new Date();
    subscription.expiresAt = subscription.endDate || null;

    await subscription.save();

    return res.status(200).json({
      message: "Payment verified and subscription activated",
      subscription,
    });
  } catch (error) {
    console.error("Payment Verification Error:", error);
    return res.status(500).json({ message: "Payment verification failed", error: error.message });
  }
};


exports.getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.userId;

    const subscriptions = await UserSubscription.find({
      userId,
      paymentStatus: "paid",
    })
      .populate("carePackageId")
      .populate("babyId");

    if (!subscriptions || subscriptions.length === 0) {
      return res.status(404).json({ message: "No active subscriptions found" });
    }

    const result = subscriptions.map((subscription) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const startDate = new Date(subscription.startDate);
      const endDate = new Date(subscription.endDate);

      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(0, 0, 0, 0);

      // Calculate total days (from start → end)
      const totalDays =
        Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      // Count paused days within subscription period
      const daysPaused = subscription.pauseDates
        ? subscription.pauseDates.filter((pauseDate) => {
          const d = new Date(pauseDate);
          d.setHours(0, 0, 0, 0);
          return d >= startDate && d <= endDate;
        }).length
        : 0;

      // Remaining days from TODAY
      const remainingDays =
        today <= endDate
          ? Math.floor((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) + 1
          : 0;

      // Subtract paused days from remaining
      const daysLeft = Math.max(remainingDays - daysPaused, 0);

      return {
        subscriptionId : subscription._id,
        carePackage: subscription.carePackageId?.name || "N/A",
        hours: subscription.carePackageId?.d1uration || 0,
        timeSlot: subscription.selectedTimeSlot,
        babyName: subscription.babyId?.name || "Unnamed",
        daysPaused,
        daysLeft,
      };
    });

    return res.status(200).json({ subscriptions: result });
  } catch (error) {
    console.error("Subscription status error:", error.message);
    return res.status(500).json({
      message: "Failed to fetch subscription status",
      error: error.message,
    });
  }
};

// Get Paused Days Details
exports.getPausedDays = async (req, res) => {
  try {
    const userId = req.userId;

    const subscription = await UserSubscription.findOne({
      userId,
      paymentStatus: "paid",
    });

    if (!subscription) {
      return res.status(404).json({ message: "No active subscription found" });
    }

    // Format pause dates nicely
    const pauseDetails = subscription.pauseDates.map(date => ({
      pausedOn: new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
    }));

    return res.status(200).json({
      totalPausedDays: subscription.pauseDates.length,
      pauseDetails,
    });
  } catch (error) {
    console.error("Paused days error:", error.message);
    return res.status(500).json({
      message: "Failed to fetch paused days",
      error: error.message,
    });
  }
};




exports.pauseSubscription = async (req, res) => {
  try {
    const userId = req.userId;
    const { subscriptionId, pauseDates, reason } = req.body;

    if (!subscriptionId || !Array.isArray(pauseDates) || pauseDates.length === 0 || pauseDates.length > 3) {
      return res.status(400).json({ message: "Invalid pause request. Select up to 3 dates." });
    }

    const parsedDates = pauseDates.map(date => new Date(date));

    const subscription = await UserSubscription.findOne({
      _id: subscriptionId,
      userId,
      paymentStatus: "paid",
    });

    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }

    // Filter out duplicates
    const newPauseDates = parsedDates.filter(date =>
      !subscription.pauseDates?.some(d => new Date(d).toDateString() === date.toDateString())
    );

    // Append new pause dates and reasons
    subscription.pauseDates = [...(subscription.pauseDates || []), ...newPauseDates];

    if (!subscription.pauseReasons) subscription.pauseReasons = [];
    newPauseDates.forEach(date => {
      subscription.pauseReasons.push({ date, reason });
    });

    // Extend subscription end date
    if (subscription.endDate) {
      subscription.endDate = new Date(subscription.endDate.getTime() + newPauseDates.length * 24 * 60 * 60 * 1000);
    }

    await subscription.save();

    return res.status(200).json({
      message: "Pause request submitted successfully",
      addedPauseDates: newPauseDates,
      extendedEndDate: subscription.endDate,
    });

  } catch (error) {
    console.error("Error in pauseSubscription:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};





