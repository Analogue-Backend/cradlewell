const SlotChangeRequest = require("../../Models/SlotChangeRequest");
const UserSubscriptionModel = require("../../Models/UserSubscriptionModel");

exports.requestSlotChange = async (req, res) => {
  try {
    const userId = req.userId;
    const { subscriptionId, newTimeSlot } = req.body;

    const subscription = await UserSubscriptionModel.findById(subscriptionId);
    if (!subscription) return res.status(404).json({ message: "Subscription not found" });


    if (subscription.selectedTimeSlot === newTimeSlot) {
      return res.status(400).json({ message: "New slot is same as current slot" });
    }

    // Store request
    await SlotChangeRequest.create({
      subscriptionId,
      userId,
      oldTimeSlot: subscription.selectedTimeSlot,
      newTimeSlot,
      
    });

    return res.status(200).json({ message: "Slot change request submitted for admin approval" });
  } catch (err) {
    console.error("Slot Change Request Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
