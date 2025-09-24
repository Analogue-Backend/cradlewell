const dotenv = require("dotenv").config();
const UserSubscription = require("../../Models/UserSubscriptionModel");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const UserModel = require("../../Models/UserModel");
const CarePackages = require("../../Models/CarePackageModel");
const BabyModel = require("../../Models/BabyModel");
const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const adminNotificationModel = require("../../Models/adminNotificationModel");
const SubscriptionDeleteRequest = require("../../Models/subscriptionDeleteRequests")

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_SECRET,
});

exports.subscribeToPackage = async (req, res) => {
  try {
    const userId = req.userId;
    const { carePackageId, selectedTimeSlot, startDate, babyId, isTrial, duration } = req.body;

    if (!carePackageId || !selectedTimeSlot || !startDate || (!isTrial && !duration)) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.profile.kycStatus || user.profile.kycStatus !== "accepted") {
      return res.status(403).json({ message: "KYC verification is required before subscribing" });
    }

    const baby = await BabyModel.findOne({ _id: babyId, userId });
    if (!baby) return res.status(404).json({ message: "Baby not found or does not belong to user" });

    const carePackage = await CarePackages.findById(carePackageId);
    if (!carePackage) return res.status(404).json({ message: "Care Package not found" });

    const activeSubscription = await UserSubscription.findOne({
      babyId,
      endDate: { $gte: new Date() },
      paymentStatus: "paid",
    });

    let price = 0;
    let finalDuration = isTrial ? 1 : Number(duration);
    const parsedStartDate = new Date(startDate);
    const endDate = new Date(parsedStartDate);


    if (isTrial) {
      const existingTrial = await UserSubscription.findOne({ userId, isTrial: true });
  
      if (existingTrial) {
        return res.status(400).json({
          message:
            "Your free trial has ended. Each user is entitled to only one free trial. Please subscribe to continue enjoying premium features",
        });
      }

      endDate.setDate(parsedStartDate.getDate());
      price = 0;
    } else {
      if (![15, 30].includes(Number(duration))) {
        return res.status(400).json({ message: "Invalid duration. Must be 15 or 30 days" });
      }

      price = duration === 15 ? Math.floor(carePackage.price / 2) : carePackage.price;
      endDate.setDate(parsedStartDate.getDate() + Number(duration) - 1);

      if (activeSubscription) {
        const currentPackage = await CarePackages.findById(activeSubscription.carePackageId);
        const currentPrice =
          activeSubscription.duration === 15
            ? Math.floor(currentPackage.price / 2)
            : currentPackage.price;

        if (price <= currentPrice) {
          return res.status(400).json({ message: "Upgrade must be higher package or longer duration" });
        }

        price = price - currentPrice;
      }
    }

    const amountInPaise = price * 100;
    if (amountInPaise > 5000000) {
      return res.status(400).json({ message: "Amount exceeds Razorpay limit of ₹5,00,000" });
    }
    console.log("amountInPaise",amountInPaise)

    const newSubscription = new UserSubscription({
      userId,
      carePackageId,
      selectedTimeSlot,
      packageName: carePackage.name,
      babyId,
      isTrial: !!isTrial,
      startDate: parsedStartDate,
      endDate,
      duration: finalDuration,
      paymentStatus: isTrial ? "paid" : "pending",
      amountPaid: isTrial ? 0 : amountInPaise,
      upgradeFrom: activeSubscription ? activeSubscription._id : null, // 👈 Track old sub
    });

    await newSubscription.save();

    if (isTrial) {
      user.subscriptionStatus = "active";
      await user.save();

      await adminNotificationModel.create({
        userId: user._id,
        title: "New Trial Activated",
        description: `${user.profile.fullName} started a trial for ${carePackage.name}. Please assign a nurse as soon as possible.`,
        type: "trial",
      });

      const title = "🎉 Trial Activated";
      const body = `Your free trial for ${carePackage.name} started on ${parsedStartDate.toDateString()} at ${selectedTimeSlot}.`;

      if (user.fcmToken && user.fcmTokenType) {
        const response = await sendPushNotification(
          user._id,
          user.fcmToken,
          user.fcmTokenType,
          title,
          body,
          { type: "trialActivated", subscriptionId: newSubscription._id }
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


    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `subscription_${Date.now()}`,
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
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, carePackageId } = req.body;
    console.log(req.body)
    const userId = req.userId;

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_SECRET)
      .update(sign)
      .digest("hex");

    if (expectedSign !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }

    const subscription = await UserSubscription.findOne({
      userId,
      carePackageId,
      razorpayOrderId: razorpay_order_id,
    });

    if (!subscription) return res.status(404).json({ message: "Subscription not found" });

    // Mark new subscription as paid
    subscription.paymentStatus = "paid";
    subscription.razorpayPaymentId = razorpay_payment_id;
    subscription.subscribedAt = new Date();
    subscription.expiresAt = subscription.endDate;
    await subscription.save();

    // Cancel old subscription only after successful payment
    if (subscription.upgradeFrom) {
      const oldSub = await UserSubscription.findById(subscription.upgradeFrom);
      if (oldSub) {
        oldSub.paymentStatus = "cancelled";
        await oldSub.save();
      }
    }

    const user = await UserModel.findById(userId);
    if (user) {
      user.subscriptionStatus = "active";
      await user.save();
    }

    const carePackage = await CarePackages.findById(carePackageId);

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

    await adminNotificationModel.create({
      userId: user._id,
      title: "New Subscription",
      description: `${user.profile.fullName} subscribed to ${carePackage.name}. Please assign a nurse as soon as possible.`,
      type: "subscription",
    });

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

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await Promise.all(
      subscriptions.map(async (subscription) => {
        const startDate = new Date(subscription.startDate);
        const endDate = new Date(subscription.endDate);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(0, 0, 0, 0);

        // Ignore expired subscriptions
        if (endDate < today) return null;

        const totalDays =
          Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

        const daysPaused = subscription.pauseDates
          ? subscription.pauseDates.filter((pause) => {
              const d = new Date(pause.date);
              d.setHours(0, 0, 0, 0);
              return d >= startDate && d <= endDate;
            }).length
          : 0;

        const effectiveToday = today < startDate ? startDate : today;
        const remainingDaysRaw =
          endDate >= effectiveToday
            ? Math.floor((endDate - effectiveToday) / (1000 * 60 * 60 * 24)) + 1
            : 0;
        const daysLeft = Math.max(remainingDaysRaw - daysPaused, 0);

        const existingRequest = await SubscriptionDeleteRequest.findOne({
          subscriptionId: subscription._id,
          status: { $in: ["pending"] },
        });

        return {
          subscriptionId: subscription._id,
          carePackageId: subscription.carePackageId._id,
          carePackage: subscription.carePackageId?.name || "N/A",
          hours: subscription.carePackageId?.duration || 0,
          timeSlot: subscription.selectedTimeSlot,
          babyName: subscription.babyId?.name || "Unnamed",
          babyId: subscription.babyId?._id,
          isTrial: subscription.isTrial,
          cancelRequest: existingRequest?.status || null,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
          isNurseAssigned: subscription.isNurseAssigned,
          canUpdateNurseVisit: subscription.canUpdateNurseVisit,
          canUpdateNurseVisitCount: subscription.canUpdateNurseVisitCount,
          daysPaused,
          daysLeft,
          status: "active", // since expired ones are filtered out
        };
      })
    )
    console.log("subscriptions",subscriptions)

    const filteredResult = result.filter((sub) => sub !== null);
    return res.status(200).json({ subscriptions: filteredResult });
    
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
      canPauseMore: pauseDatesArray.length < 3, 
    });
  } catch (error) {
    console.error("Paused days error:", error.message);
    return res.status(500).json({
      message: "Failed to fetch paused days",
      error: error.message,
    });
  }
};













