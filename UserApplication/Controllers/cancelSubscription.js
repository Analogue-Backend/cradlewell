const UserSubscription = require("../../Models/UserSubscriptionModel");
const SubscriptionDeleteRequest = require("../../Models/subscriptionDeleteRequests");

exports.requestCancelSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.body;
    const userId = req.userId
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
    const deleteRequest = await SubscriptionDeleteRequest.create({
      subscriptionId,
      userId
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
