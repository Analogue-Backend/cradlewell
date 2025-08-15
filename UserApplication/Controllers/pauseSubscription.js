const UserSubscription = require("../../Models/UserSubscriptionModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");

exports.pauseSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const { pauseDates } = req.body;

    if (!pauseDates || !Array.isArray(pauseDates) || pauseDates.length === 0) {
      return res.status(400).json({ message: "Pause dates are required" });
    }

    if (pauseDates.length > 3) {
      return res.status(400).json({ message: "You can only pause up to 3 dates" });
    }
    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }
    const startDate = new Date(subscription.startDate);
    const currentEndDate = new Date(subscription.endDate);

    let pauseDatesParsed = pauseDates.map(d => new Date(d));

    pauseDatesParsed = pauseDatesParsed.filter(
      date => date >= startDate && date <= currentEndDate
    );

    if (pauseDatesParsed.length === 0) {
      return res.status(400).json({ message: "No valid pause dates within subscription period" });
    }
    const existingPauseTimestamps = subscription.pauseDates.map(d => d.getTime());
    pauseDatesParsed = pauseDatesParsed.filter(
      date => !existingPauseTimestamps.includes(date.getTime())
    );

    if (pauseDatesParsed.length === 0) {
      return res.status(400).json({ message: "All provided dates are already paused" });
    }

    pauseDatesParsed.forEach(date => {
      subscription.pauseDates.push(date);
      subscription.pauseReasons.push({ date, reason });
    });

    const extraDays = pauseDatesParsed.length;
    subscription.endDate = new Date(currentEndDate.setDate(currentEndDate.getDate() + extraDays));

    await subscription.save();
    await SlotAssignment.updateMany(
      {
        subscriptionId: subscription._id,
        "dates.date": { $in: pauseDatesParsed }
      },
      {
        $set: {
          "dates.$[elem].isNurseLeave": true
        }
      },
      {
        arrayFilters: [{ "elem.date": { $in: pauseDatesParsed } }]
      }
    );

    // Shift upcoming slot dates forward
    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: subscription._id });
    if (slotAssignment) {
      let updatedDates = slotAssignment.dates.map(slot => {
        if (slot.date > new Date()) {
          slot.date = new Date(slot.date.setDate(slot.date.getDate() + extraDays));
        }
        return slot;
      });
      slotAssignment.dates = updatedDates;
      await slotAssignment.save();
    }

    return res.status(200).json({
      message: "Subscription paused successfully",
      pauseDates: pauseDatesParsed,
      newEndDate: subscription.endDate
    });

  } catch (error) {
    console.error("Pause Subscription Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};
