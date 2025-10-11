const adminNotificationModel = require("../../Models/adminNotificationModel");
const SlotChangeRequest = require("../../Models/SlotChangeRequest");
const UserSubscriptionModel = require("../../Models/UserSubscriptionModel");
const { generateRequestId } = require("../../utils/services")

exports.requestSlotChange = async (req, res) => {
  try {
    const userId = req.userId;
    const { subscriptionId, newTimeSlot } = req.body;

    const subscription = await UserSubscriptionModel.findById(subscriptionId);
    if (!subscription) return res.status(404).json({ message: "Subscription not found" });

    if (!subscription.canUpdateSlot) {
      return res.status(400).json({ message: "You have already updated your slot 2 times. Further changes are not allowed." });
    }

     if (!subscription.isNurseAssigned) {
      return res.status(400).json({ message: "Nurse is not assigned yet to change slot" });
    }

    if (subscription.selectedTimeSlot === newTimeSlot) {
      return res.status(400).json({ message: "New slot is same as current slot" });
    }
    const requestId = generateRequestId(12);

    const slotRequest = await SlotChangeRequest.create({
      subscriptionId,
      userId,
      oldTimeSlot: subscription.selectedTimeSlot,
      newTimeSlot,
      requestId,
    });

      await adminNotificationModel.create({
        userId,
        title: "Slot Change Request",
        description: `User requested to change slot from ${slotRequest.oldTimeSlot} to ${slotRequest.newTimeSlot}. Please review and approve/reject the request.`,
        type: "slotChange",
      });

    return res.status(200).json({
      message: "Slot change request submitted for admin approval",
      requestId: slotRequest.requestId
    });
  } catch (err) {
    console.error("Slot Change Request Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};