const UserSubscription = require("../../Models/UserSubscriptionModel");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const UserModel = require("../../Models/UserModel");
const CarePackages = require("../../Models/CarePackageModel");

const razorpay = new Razorpay({
  key_id: 'rzp_test_HsQvSfQkRqaNWN',
  key_secret: 'DmJEesW997kI4EuRR0Rtdh30',
});

//subscribe to package
exports.subscribeToPackage = async (req, res) => {
  try {
    const userId = req.userId;
    let {
      carePackageId,
      selectedTimeSlot,
      startDate,
      babyId,
      isTrial,
      duration,
    } = req.body;

    if (!carePackageId || !selectedTimeSlot || !babyId || !startDate) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const carePackage = await CarePackages.findById(carePackageId);
    if (!carePackage) return res.status(404).json({ message: "Care Package not found" });

    // Check if user already took trial
    if (isTrial) {
      const existingTrial = await UserSubscription.findOne({ userId, isTrial: true });
      if (existingTrial) {
        return res.status(400).json({ message: "Trial already used. Only one free trial allowed." });
      }
    }

    const parsedStartDate = new Date(startDate);
    let endDate = null;

    if (!isTrial) {
      if (![15, 30].includes(Number(duration))) {
        return res.status(400).json({ message: "Invalid duration. Must be 15 or 30 days" });
      }

      endDate = new Date(parsedStartDate);
      endDate.setDate(endDate.getDate() + Number(duration) - 1); 
    }

    // Save subscription first
    const newSubscription = new UserSubscription({
      userId,
      carePackageId,
      selectedTimeSlot,
      babyId,
      isTrial,
      startDate: parsedStartDate,
      endDate,
      duration: isTrial ? 1 : Number(duration),
      paymentStatus: isTrial ? "paid" : "pending",
    });

    await newSubscription.save();

    if (isTrial) {
      return res.status(200).json({
        message: "Trial Subscription Activated",
        subscription: newSubscription,
      });
    }

    let price = carePackage.price;
    if (Number(duration) === 15) {
      price = Math.floor(price / 2); 
    }
    const amountInPaise = price * 100;

    if (amountInPaise > 5000000) {
      return res.status(400).json({
        message: "Amount exceeds Razorpay limit of ₹5,00,000",
      });
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    return res.status(200).json({
      message: "Payment required",
      subscriptionId: newSubscription._id,
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    });
  } catch (error) {
    console.log("Subscription Error:", error);
    return res.status(500).json({
      message: "Subscription failed",
      error: error.message,
    });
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

    // Validate Razorpay Signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", razorpay.key_secret)
      .update(body)
      .digest("hex");
  

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }

    console.log("signature",expectedSignature)
    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) return res.status(404).json({ message: "Subscription not found" });

    if (subscription.paymentStatus === "paid") {
      return res.status(400).json({ message: "Payment already verified." });
    }

    subscription.paymentStatus = "paid";
    subscription.subscribedAt = new Date();
    subscription.expiresAt = subscription.endDate ? new Date(subscription.endDate) : null;

    await subscription.save();

    return res.status(200).json({
      message: "Payment verified and subscription activated",
      subscription,
    });
  } catch (error) {
    return res.status(500).json({ message: "Payment verification failed", error: error.message });
  }
};



exports.getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.userId;

    const subscription = await UserSubscription.findOne({
      userId,
      paymentStatus: "paid",
    })

      .populate("carePackageId") 
      .populate("babyId");        

    if (!subscription) {
      return res.status(404).json({ message: "No active subscription found" });
    }

    const today = new Date();
    const endDate = new Date(subscription.endDate);
    const timeDiff = endDate.getTime() - today.getTime();
    const daysLeft = Math.max(Math.ceil(timeDiff / (1000 * 60 * 60 * 24)), 0);

    return res.status(200).json({
      carePackage: subscription.carePackageId.name,
      hours:subscription.carePackageId.duration,
      timeSlot: subscription.selectedTimeSlot,
      babyName: subscription.babyId?.name || "Unnamed",
      daysLeft,
      startDate: subscription.startDate,
      endDate: subscription.endDate,
    });
  } catch (error) {
    console.error("Subscription status error:", error.message);
    return res.status(500).json({ message: "Failed to fetch subscription status", error: error.message });
  }
};


