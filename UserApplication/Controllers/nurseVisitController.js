const adminNotificationModel = require("../../Models/adminNotificationModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");

exports.updateNurseVisit = async (req, res) => {
    try {
        const { subscriptionId, startDate, selectedTimeSlot } = req.body;
        const userId = req.userId; 
        console.log(req.body);

        if (!startDate || !selectedTimeSlot) {
            return res.status(400).json({ message: "Start date and time slot are required." });
        }

        const subscription = await UserSubscription.findById(subscriptionId);
        if (!subscription) {
            return res.status(404).json({ message: "Subscription not found" });
        }
        if (subscription.isNurseAssigned) {
            return res.status(404).json({ message: "Your nurse already assigned" })
        }

        if (!subscription.canUpdateNurseVisit) {
            return res.status(403).json({ message: "You have already updated your nursevisit once." });
        }
        const newStartDate = new Date(startDate);
        subscription.startDate = newStartDate;

        const newEndDate = new Date(newStartDate);
        newEndDate.setDate(newEndDate.getDate() + subscription.duration - 1);
        subscription.endDate = newEndDate;

        subscription.selectedTimeSlot = selectedTimeSlot;

        subscription.canUpdateNurseVisitCount = (subscription.canUpdateNurseVisitCount || 0) + 1;
        if (subscription.canUpdateNurseVisitCount >= 1) {
            subscription.canUpdateNurseVisit = false;
        }

        console.log("subscription----->2", subscription)

        await subscription.save();

         const user = await UserModel.findById(userId);

        await adminNotificationModel.create({
            userId: user._id,
            title: "Nurse Visit Updated",
            description: `${user?.profile?.fullName || "User"} updated their nurse visit date & time slot.`,
            type: "subscription",
        });

        return res.status(200).json({
            message: "Nurse visit updated successfully.",
            data: {
                subscriptionId: subscription._id,
                startDate: subscription.startDate,
                endDate: subscription.endDate,
                selectedTimeSlot: subscription.selectedTimeSlot,
                canUpdateNurseVisitCount: subscription.canUpdateNurseVisitCount,
                canUpdateNurseVisit: subscription.canUpdateNurseVisit,
            }
        });
    } catch (error) {
        console.error("Error updating nurse visit:", error);
        return res.status(500).json({ message: "Internal server error." });
    }
};
