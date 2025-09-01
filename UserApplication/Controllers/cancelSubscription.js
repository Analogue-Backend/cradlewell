const UserSubscription = require("../../Models/UserSubscriptionModel");
const SubscriptionDeleteRequest = require("../../Models/subscriptionDeleteRequests");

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
    console.log(existingRequest);
    if (existingRequest) {
      return res.status(400).json({ success: false, message: "Cancellation request already pending" });
    }
    console.log(subscriptionId,userId);
    await SubscriptionDeleteRequest.create({
      subscriptionId,
      userId,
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


const moment = require("moment"); 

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

    // Check if subscription has endDate or expiresAt
    const endDate = subscription.endDate || subscription.expiresAt;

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

