const Settings = require("../../Models/settingsModel");

const UserSubscription = require("../../Models/UserSubscriptionModel");
const YogaSessions = require("../../Models/YogaSessions");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const videoConsultations = require("../../Models/videoConsultations");

exports.getSettings = async (req, res) => {
  try {
    const settings = await Settings.findOne();
    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }
    res.status(200).json({
      aboutUs: settings.aboutUs,
      termsAndConditions: settings.termsAndConditions,
      privacyPolicy: settings.exchangePolicy,
      cancellationPolicy: settings.cancellationPolicy,

    });
  } catch (error) {
    console.error("Error fetching settings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


exports.getNeedHelp = async (req, res) => {
  try {
    const settings = await Settings.findOne();
    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }
    res.status(200).json({
      emailSupport: settings.emailSupport,
      contactSupport: settings.contactSupport,
      emergencyHotline: settings.emergencyHotline
    });
  } catch (error) {
    console.error("Error fetching need help settings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
exports.getYogaAccess = async (req, res) => {
  try {
    const userId = req.userId;
    const subscription = await UserSubscription.findOne({
      userId,
      endDate: { $gte: new Date() },
      paymentStatus: "paid"
    }).populate("carePackageId", "yogaEnabled");
    if (!subscription) {
      return res.status(403).json({ success: false, message: "No active subscription found" });
    }
    // if (!subscription.carePackageId.yogaEnabled) {
    //   return res.status(403).json({ success: false, message: "Yoga not available in your package" });
    // }
    const today = new Date().toISOString().split("T")[0];
    const yogaSessions = await YogaSessions.find({ date: { $gte: today } }).sort({ date: 1, startTime: 1 });
    if (yogaSessions.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Yoga access granted but no upcoming sessions",
        sessions: []
      });
    }
    return res.status(200).json({
      success: true,
      message: "Yoga access granted",
      sessions: yogaSessions
    });

  } catch (error) {
    console.error("Error checking yoga access:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.getCurrentPlans = async (req, res) => {
  try {
    const userId = req.userId;

    const subscriptions = await UserSubscription.find({
      userId,
      paymentStatus: "paid",
    })
      .populate("carePackageId")
      .populate("babyId");

    if (!subscriptions || subscriptions.length === 0) {
      return res.status(404).json({ message: "No subscriptions found" });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const getOrdinal = (day) => {
      if (day > 3 && day < 21) return day + "th";
      switch (day % 10) {
        case 1: return day + "st";
        case 2: return day + "nd";
        case 3: return day + "rd";
        default: return day + "th";
      }
    };

 
    const result = await Promise.all(
      subscriptions.map(async (subscription) => {
        const startDate = new Date(subscription.startDate);
        const endDate = subscription.endDate ? new Date(subscription.endDate) : null;

        startDate.setHours(0, 0, 0, 0);
        if (endDate) endDate.setHours(0, 0, 0, 0);

        // Validate pause dates
        const validPauseDates = (subscription.pauseDates || []).filter((pause) => {
          if (!pause?.date) return false;
          if (!endDate) return false;
          const d = new Date(pause.date);
          d.setHours(0, 0, 0, 0);
          return d >= startDate && d <= endDate;
        });

        const daysPaused = validPauseDates.length;


        const sortedDates = validPauseDates
          .map((p) => new Date(p.date))
          .sort((a, b) => a - b);

        const pauseRanges = [];
        let rangeStart = null;
        let prevDate = null;

        for (let d of sortedDates) {
          if (!rangeStart) {
            rangeStart = d;
          } else if (prevDate && (d - prevDate) / (1000 * 60 * 60 * 24) > 1) {
            pauseRanges.push([rangeStart, prevDate]);
            rangeStart = d;
          }
          prevDate = d;
        }
        if (rangeStart) pauseRanges.push([rangeStart, prevDate]);

        const pauseDaysFormatted = pauseRanges.map(([start, end]) => {
          const s = getOrdinal(start.getDate());
          const e = getOrdinal(end.getDate());
          return s === e ? s : `${s} - ${e}`;
        });

    
        let daysLeft = 0;
        if (endDate && today <= endDate) {
          const remaining = Math.floor((endDate - today) / (1000 * 60 * 60 * 24)) + 1;
          daysLeft = Math.max(remaining - daysPaused, 0);
        }

        const status = endDate && endDate < today ? "Expired" : "Active";

  
        const allowedVC = Number(subscription.carePackageId?.videoConsultationCount || 0);

        const usedVC = await videoConsultations.countDocuments({
          userId,
          babyId: subscription.babyId?._id,
          status: { $in: ["approved", "completed"] },
          date: { $gte: startDate, $lte: endDate },
        });

        const remainingVC = Math.max(allowedVC - usedVC, 0);

        return {
          subscriptionId: subscription._id,
          babyName: subscription.babyId?.name || "Unnamed",
          babyId: subscription.babyId?._id,
          carePackageId: subscription.carePackageId?._id,
          carePackage: subscription.carePackageId?.name || subscription.packageName || "N/A",
          hours: subscription.carePackageId?.duration || subscription.duration || 0,
          timeSlot: subscription.selectedTimeSlot,
          isTrial: subscription.isTrial,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
          daysPaused,
          pauseCount: subscription.carePackageId?.pauseCount || 0,
          pauseDates: validPauseDates,
          pauseRanges: pauseDaysFormatted,
          daysLeft,
          isNurseAssigned: subscription.isNurseAssigned,
          price: subscription.amountInRupees || subscription.amountPaid / 100 || 0,
          paymentStatus: subscription.paymentStatus,
          pauseButton: subscription.pauseButton,
          status,
          videoConsultationAllowed: allowedVC,
          videoConsultationsUsed: usedVC,
          videoConsultationsRemaining: remainingVC,
        };
      })
    );

    return res.status(200).json({ subscriptions: result });

  } catch (error) {
    console.error("Subscription status error:", error);
    return res.status(500).json({
      message: "Failed to fetch subscription status",
      error: error.message,
    });
  }
};










