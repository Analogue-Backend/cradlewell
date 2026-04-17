const crypto = require("crypto");
const Razorpay = require("razorpay");
const UserModel = require("../../Models/UserModel");
const BabyModel = require("../../Models/BabyModel");
const CarePackages = require("../../Models/CarePackageModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");
const settings = require("../../Models/settingsModel");
const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const adminNotificationModel = require("../../Models/adminNotificationModel");
const subscriptionDeleteRequests = require("../../Models/subscriptionDeleteRequests");
const videoConsultations = require("../../Models/videoConsultations");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_SECRET,
});

exports.subscribeToPackage = async (req, res) => {
  try {
    const userId = req.userId;
    const { carePackageId, selectedTimeSlot, startDate, endDate, babyId, duration } = req.body;

    console.log(req.body)
    if (!carePackageId || !selectedTimeSlot || !startDate || !duration) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const baby = await BabyModel.findOne({ _id: babyId, userId });
    if (!baby) return res.status(404).json({ message: "Baby not found or does not belong to user" });

    const carePackage = await CarePackages.findById(carePackageId);
    if (!carePackage) return res.status(404).json({ message: "Care Package not found" });

    const finalDuration = Number(duration);
    const days = carePackage.minDays || 1;
    if (finalDuration < days) {
      return res.status(400).json({
        message: `Duration must be at least ${minDays} days`,
      });
    }

    const parsedStartDate = new Date(startDate);
    const parsedEndDate = new Date(endDate);

    // Find the duration block whose timeSlots contains the selected time slot
    const durationBlock = carePackage.durations
      ? carePackage.durations.find(d => d.timeSlots && d.timeSlots.includes(selectedTimeSlot))
      : null;
    const perDayPriceValue = durationBlock
      ? parseFloat(durationBlock.perDayPrice)
      : parseFloat(carePackage.perDayPrice) || 0;

    if (!perDayPriceValue) {
      return res.status(400).json({ message: "Could not determine price for selected time slot." });
    }

    let basePrice = finalDuration * perDayPriceValue;
    const activeSubscription = await UserSubscription.findOne({
      babyId,
      endDate: { $gte: new Date() },
      paymentStatus: "paid",
    });

    let previousStartDate = null;
    let previousEndDate = null;

    if (activeSubscription) {
      const currentPackage = await CarePackages.findById(activeSubscription.carePackageId);
      // Use stored perDayPrice from subscription if available, otherwise find from duration block
      const currentPerDay = activeSubscription.perDayPrice
        || (() => {
          const block = currentPackage?.durations?.find(d => d.timeSlots?.includes(activeSubscription.selectedTimeSlot));
          return block ? parseFloat(block.perDayPrice) : parseFloat(currentPackage?.perDayPrice) || 0;
        })();
      const currentPrice = activeSubscription.duration * currentPerDay;


      previousStartDate = activeSubscription.startDate;
      previousEndDate = activeSubscription.endDate;

      const today = new Date();
      const previousStart = new Date(previousStartDate);
      const fortyEightHoursBeforeStart = new Date(previousStart.getTime() - 48 * 60 * 60 * 1000);

      // ❌ If today is within 48 hours before subscription start date → block upgrade
      if (today > fortyEightHoursBeforeStart) {
        return res.status(400).json({
          message: "Upgrade allowed only before 48 hours of subscription start date",
        });
      }


      if (basePrice <= currentPrice) {
        return res.status(400).json({ message: "Upgrade must be higher package or longer duration" });
      }

      basePrice = basePrice - currentPrice;
    }

    const setting = await settings.findOne();
    // gstAmount in DB is stored as a percentage (e.g. 18 for 18%), divide by 100 to get fraction
    const gstFraction = setting?.gstAmount ? parseFloat(setting.gstAmount) / 100 : 0.18;
    const gstAmount = basePrice * gstFraction;
    const totalPrice = basePrice + gstAmount;
    const gstPercent = gstFraction * 100;

    const amountInPaise = Math.round(totalPrice * 100);
    if (amountInPaise > 50000000)
      return res.status(400).json({ message: "Amount exceeds Razorpay limit of ₹5,00,000" });

    const newSubscription = new UserSubscription({
      userId,
      carePackageId,
      selectedTimeSlot,
      packageName: carePackage.name,
      babyId,
      isTrial: false,
      startDate: parsedStartDate,
      endDate: parsedEndDate,
      duration: finalDuration,
      paymentStatus: "pending",
      amountPaid: amountInPaise,
      gstAmount,
      gstPercent,
      baseAmount: basePrice,
      totalAmount: totalPrice,
      perDayPrice: parseFloat(carePackage.perDayPrice),
    });

    await newSubscription.save();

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
      details: {
        perDayPrice: perDayPriceValue,
        duration: finalDuration,
        gstPercent,
        gstAmount,
        baseAmount: basePrice,
        totalAmount: totalPrice,
        previousStartDate,
        previousEndDate,
      },
    });
  } catch (error) {
    console.error("Subscription Error:", error);
    return res.status(500).json({ message: "Subscription failed", error: error.message });
  }
};


exports.verifySubscriptionPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, carePackageId } = req.body;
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

    if (!subscription)
      return res.status(404).json({ message: "Subscription not found" });

    // Update payment fields
    subscription.paymentStatus = "paid";
    subscription.razorpayPaymentId = razorpay_payment_id;
    subscription.subscribedAt = new Date();
    subscription.expiresAt = subscription.endDate;
    await subscription.save();

    // Cancel other active subscriptions for same baby
    await UserSubscription.updateMany(
      {
        userId,
        babyId: subscription.babyId,
        paymentStatus: "paid",
        _id: { $ne: subscription._id },
      },
      { $set: { paymentStatus: "cancelled" } }
    );

    const user = await UserModel.findById(userId);
    if (user) {
      user.subscriptionStatus = "active";
      await user.save();
    }

    const carePackage = await CarePackages.findById(carePackageId);

    // Send push notification to user
    if (user && user.fcmToken && user.fcmTokenType) {
      const title = "Service Activated 🎉";
      const body = `Your service for ${carePackage.name} has been activated successfully.`;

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

    const hadOldSubscription = await UserSubscription.exists({
      userId,
      babyId: subscription.babyId,
      paymentStatus: "cancelled",
    });

    let adminTitle, adminDescription;


    if (hadOldSubscription) {
      adminTitle = "Subscription Updated";
      adminDescription = `${user.profile.fullName} updated their subscription for ${carePackage.name}.`;
    } else {
      adminTitle = "New Service";
      adminDescription = `${user.profile.fullName} paid for ${carePackage.name}. Please assign a nurse.`;
    }

    await adminNotificationModel.create({
      userId: user._id,
      title: adminTitle,
      description: adminDescription,
      type: "subscription",
    });


    return res.status(200).json({
      message: "Payment verified and service activated",
      subscription,
    });

  } catch (error) {
    console.error("Payment Verification Error:", error);
    return res.status(500).json({
      message: "Payment verification failed",
      error: error.message,
    });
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

        const existingRequest = await subscriptionDeleteRequests.findOne({
          subscriptionId: subscription._id,
          status: { $in: ["pending"] },
        });

        const allowedVC = Number(subscription.carePackageId?.videoConsultationCount || 0);

        // Already used video consultations
        const usedVC = await videoConsultations.countDocuments({
          userId: userId,
          babyId: subscription.babyId?._id,
          status: { $in: ["approved", "completed"] },
          date: { $gte: startDate, $lte: endDate },
        });

        const remainingVC = Math.max(allowedVC - usedVC, 0);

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
          pauseCount: subscription.carePackageId?.pauseCount,
          daysLeft,
          status: "active",
          videoConsultationAllowed: allowedVC,
          videoConsultationsUsed: usedVC,
          videoConsultationsRemaining: remainingVC,
        };
      })
    )
    // console.log("subscriptions", subscriptions)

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













