const SlotAssignment = require("../../Models/SlotAssignmentModel");

exports.applySickLeave = async (req, res) => {
    try {
        const { subscriptionId, dateId } = req.body;

        if (!subscriptionId || !dateId) {
            return res.status(400).json({ message: "Missing required fields." });
        }

        const slot = await SlotAssignment.findOne({ subscriptionId });
        if (!slot) {
            return res.status(404).json({ message: "Slot not found." });
        }

        const dateEntry = slot.dates.id(dateId);
        if (!dateEntry) {
            return res.status(404).json({ message: "Date not found." });
        }

        // Prevent sick leave if already checked in/out
        if (dateEntry.isCheckInCompleted || dateEntry.isCheckoutCompleted) {
            return res.status(400).json({
                message: "Sick leave cannot be applied after check-in or check-out is completed."
            });
        }

        // Get current time
        const currentTime = new Date();

        // Extract slot start time in 24hr format
        const startTimeStr = dateEntry.timeSlot.split(" - ")[0].trim();
        function convertTo24Hour(time12h) {
            const match = time12h.match(/(\d{1,2}):(\d{2})(AM|PM)/i);
            if (!match) throw new Error("Invalid time format: " + time12h);
            let [_, hour, minute, modifier] = match;
            hour = parseInt(hour, 10);
            minute = parseInt(minute, 10);
            if (modifier.toUpperCase() === 'PM' && hour !== 12) hour += 12;
            if (modifier.toUpperCase() === 'AM' && hour === 12) hour = 0;
            return { hour, minute };
        }
        const { hour, minute } = convertTo24Hour(startTimeStr);

        // Create full Date object for slot start
        const slotDate = new Date(dateEntry.date);
        const slotStartTime = new Date(slotDate);
        slotStartTime.setHours(hour, minute, 0, 0);

        // Time difference check
        const timeDifferenceMs = slotStartTime.getTime() - currentTime.getTime();
        const twoHoursInMs = 2 * 60 * 60 * 1000;

        console.log("Current Time:", currentTime.toLocaleString());
        console.log("Slot Start Time:", slotStartTime.toLocaleString());
        console.log("Time Difference (ms):", timeDifferenceMs);

        if (timeDifferenceMs <= 0) {
            return res.status(400).json({
                message: "Cannot apply sick leave after the slot has started."
            });
        }

        if (timeDifferenceMs < twoHoursInMs) {
            return res.status(400).json({
                message: "Sick leave can only be applied at least 2 hours before the slot starts."
            });
        }

        // Mark sick leave
        dateEntry.isNurseLeave = true;

        // Assign backup nurse only if available
        if (dateEntry.backupNurse) {
            dateEntry.primaryNurse = dateEntry.backupNurse;
            dateEntry.primaryNurseName = dateEntry.backupNurseName;
            dateEntry.backupNurse = null;
            dateEntry.backupNurseName = null;
        }

        // Save
        await slot.save();

        res.status(200).json({ message: "Sick leave applied successfully." });

    } catch (error) {
        console.error("Error applying sick leave:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

