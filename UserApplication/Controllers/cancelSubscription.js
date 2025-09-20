const adminNotificationController = require("../../AdminPanel/Controllers/adminNotificationController");
const UserModel = require("../../Models/UserModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");
const adminNotificationModel = require("../../Models/adminNotificationModel");
const SubscriptionDeleteRequest = require("../../Models/subscriptionDeleteRequests");
const moment = require("moment"); 

exports.requestCancelSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.body;
    const userId = req.userId;
    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }
    const existingRequest = await SubscriptionDeleteRequest.findOne({
      subscriptionId,
      status: "pending"
    });
  
    if (existingRequest) {
      return res.status(400).json({ success: false, message: "Cancellation request already pending" });
    }
    console.log(subscriptionId,userId);
    await SubscriptionDeleteRequest.create({
      subscriptionId,
      userId,
    });
        const user = await UserModel.findById(userId).select("profile.fullName").lean();
    const username = user?.profile?.fullName || "Unknown User";

     await adminNotificationModel.create({
      userId,
      title: "Cancellation Request",
      description: `Cancellation for ${subscription.carePackageId?.packageName || "Unknown Package"} by ${username}`,
      type: "cancellationPlan",
      subscriptionId
    });

   return res.status(200).json({
      success: true,
      message: "Cancellation request submitted",
    });
  } catch (error) {
    console.error("Cancel request error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.userId; 
    const subscription = await UserSubscription.findOne({ userId })
      .sort({ createdAt: -1 });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: "No active subscription found"
      });
    }
   const endDate = subscription.endDate;
   if (!endDate) {
      return res.status(400).json({
        success: false,
        message: "Subscription has no expiry date"
      });
    }
    const today = moment();
    const expiryDate = moment(endDate);
   
    const diffDays = expiryDate.diff(today, "days");
     let statusMessage = "";
    if (diffDays < 0) {
      statusMessage = `Your subscription has expired`;
    } else if (diffDays === 0) {
      statusMessage = "Your subscription expires today";
    } else {
      statusMessage = `Your subscription will expire in ${diffDays} days`;
    }

    res.status(200).json({
      success: true,
      subscription: {
        statusMessage
      }
    });
  } catch (error) {
    console.error("Error fetching subscription status:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

