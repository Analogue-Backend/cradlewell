const dotenv = require("dotenv").config();
const UserSubscription = require("../../Models/UserSubscriptionModel");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const UserModel = require("../../Models/UserModel");
const CarePackages = require("../../Models/CarePackageModel");
const BabyModel = require("../../Models/BabyModel");
const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_SECRET,
});

//subscribe to package
exports.subscribeToPackage = async (req, res) => {
  try {
    const userId = req.userId;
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

    const baby = await BabyModel.findOne({ _id: babyId, userId });
    if (!baby) {
      return res.status(404).json({ message: "Baby not found or does not belong to user" });
    }

    //  Prevent multiple active subscriptions for the same baby
    const existingActiveSubscription = await UserSubscription.findOne({
      babyId,
      endDate: { $gte: new Date() },
      paymentStatus: { $nin: ["failed", "cancelled"] }
    });

    if (existingActiveSubscription) {
      return res.status(400).json({
        message: "This baby already has an active subscription",
        activeSubscriptionId: existingActiveSubscription._id
      });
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
      const title = "🎉 Trial Activated";
      const body = `Your free trial for 📦 ${carePackage.name} has started on 📅 ${parsedStartDate.toDateString()} ⏰ ${selectedTimeSlot}. Enjoy!`;

      if (user?.fcmToken && user?.fcmTokenType) {
        const response = await sendPushNotification(
          user._id,
          user.fcmToken,
          user.fcmTokenType,
          title,
          body,
          { type: "trialActivated", role: "user", subscriptionId: newSubscription._id }
        );

        await notificationModel.create({
          title,
          body,
          recipients: [
            {
              userId: user._id,
              fcmToken: user.fcmToken,
              fcmTokenType: user.fcmTokenType,
              responseId: response.responseId || null,
              read: false,
            },
          ],
          status: response.success ? "sent" : "failed",
          type: "trialActivated",
        });
      }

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
      carePackageId,
    } = req.body;
    const userId = req.userId;
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_SECRET)
      .update(sign)
      .digest("hex");

    console.log("expectedSign      ", expectedSign);
    console.log("razorpay_signature", razorpay_signature);
    if (expectedSign !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }
    const carePackage = await CarePackages.findById(carePackageId);
    if (!carePackage) {
      return res.status(404).json({ message: "Package not found" });
    }
    const subscription = await UserSubscription.findOne({
      userId,
      carePackageId,
      razorpayOrderId: razorpay_order_id,
    });

    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }
    subscription.paymentStatus = "paid";
    subscription.razorpayPaymentId = razorpay_payment_id;
    subscription.subscribedAt = new Date();
    subscription.expiresAt = subscription.endDate || null;
    await subscription.save();

    const user = await UserModel.findById(userId);

    if (user && user.fcmToken && user.fcmTokenType) {
      const title = "Subscription Activated 🎉";
      const body = `Your subscription for ${carePackage.name} has been activated successfully.`;

      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "subscription" }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: user._id,
            fcmToken: user.fcmToken,
            fcmTokenType: user.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "subscription",
      });
    }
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

      console.log(startDate);
      console.log(endDate)

      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(0, 0, 0, 0);

      // Calculate total days (from start → end)
      const totalDays =
        Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      console.log("totalDays", totalDays)

      // Count paused days within subscription period
      const daysPaused = subscription.pauseDates
        ? subscription.pauseDates.filter((pause) => {
          const d = new Date(pause.date); // 👈 fix here
          d.setHours(0, 0, 0, 0);
          return d >= startDate && d <= endDate;
        }).length
        : 0;

      console.log("daysPaused", daysPaused)
      const remainingDays =
        today <= endDate
          ? Math.floor((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) + 1
          : 0;
      const daysLeft = Math.max(remainingDays - daysPaused, 0);
  return {
        subscriptionId: subscription._id,
        carePackageId:subscription.carePackageId._id,
        carePackage: subscription.carePackageId?.name || "N/A",
        hours: subscription.carePackageId?.duration || 0,
        timeSlot: subscription.selectedTimeSlot,
        babyName: subscription.babyId?.name || "Unnamed",
        babyId: subscription.babyId._id,
        isTrial: subscription.isTrial,
        startDate: subscription.startDate,
        isNurseAssigned:subscription.isNurseAssigned,
        canUpdateNurseVisit:subscription.canUpdateNurseVisit,
        canUpdateNurseVisitCount:subscription.canUpdateNurseVisitCount,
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

exports.getPausedDays = async (req, res) => {
  try {
    const { subscriptionId } = req.params;
   if (!subscriptionId) {
      return res.status(400).json({ message: "Subscription ID is required" });
    }
    const subscription = await UserSubscription.findOne({
      _id: subscriptionId,
      paymentStatus: "paid",
    });
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }
    const pauseDatesArray = subscription.pauseDates || [];

    const pauseDetails = pauseDatesArray.map(pause => ({
      pausedOn: new Date(pause.date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
      reason: pause.reason || "No reason provided",
    }));

    return res.status(200).json({
      subscriptionId: subscription._id,
      totalPausedDays: pauseDatesArray.length,
      pauseDetails,
      canPauseMore: pauseDatesArray.length < 3, // 👈 check if pause allowed
    });
  } catch (error) {
    console.error("Paused days error:", error.message);
    return res.status(500).json({
      message: "Failed to fetch paused days",
      error: error.message,
    });
  }
};













