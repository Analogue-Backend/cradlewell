const adminNotificationController = require("../../AdminPanel/Controllers/adminNotificationController");
const CarePackageModel = require("../../Models/CarePackageModel");
const UserModel = require("../../Models/UserModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");
const adminNotificationModel = require("../../Models/adminNotificationModel");
const SubscriptionDeleteRequest = require("../../Models/subscriptionDeleteRequests");
const moment = require("moment"); 

exports.requestCancelSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.body;
    const userId = req.userId;
    const subscription = await UserSubscription.findById(subscriptionId)
    .populate("carePackageId", "name");
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }
       if (subscription.isNurseAssigned) {
            return res.status(404).json({ message: "Your nurse already assigned" })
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
      description: `Cancellation for ${subscription.carePackageId?.name || "Unknown Package"} by ${username}`,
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
   const startDate = subscription.startDate;
   if (!endDate) {
      return res.status(400).json({
        success: false,
        message: "Subscription has no expiry date"
      });
    }
    const today = moment(startDate);
    const expiryDate = moment(endDate);
   const daysCount = expiryDate.diff(today, "days") +1;
    console.log(daysCount)
   

    res.status(200).json({
      success: true,
     daysCount,
    });
  } catch (error) {
    console.error("Error fetching subscription status:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


exports.getSpecilization = async(req,res)=>{
    try {
    const { id } = req.params;

    const carePackage = await CarePackageModel.findById(id)
      .populate("specializations", "specializationName") 

    if (!carePackage) {
      return res.status(404).json({ message: "Care package not found" });
    }


    return res.status(200).json(carePackage);
  } catch (error) {
    console.error("Get CarePackage Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
}