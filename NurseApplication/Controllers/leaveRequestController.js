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

        // 🚫 Prevent sick leave if already checked in or checked out
        if (dateEntry.isCheckInCompleted || dateEntry.isCheckoutCompleted) {
            return res.status(400).json({
                message: "Sick leave cannot be applied after check-in or check-out is completed."
            });
        }
        // Step 1: Get current time
        const currentTime = new Date(); // This gives current local time

        // Step 2: Extract start time string
        const startTimeStr = dateEntry.timeSlot.split(" - ")[0].trim(); // e.g., "11:00AM"
        console.log("Slot Start Time (12hr):", startTimeStr);

        // Step 3: Convert to 24-hour format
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

        // Step 4: Create the slot start time as a Date object
        const slotDate = new Date(dateEntry.date); // Date-only part from DB
        const slotStartTime = new Date(slotDate);
        slotStartTime.setHours(hour, minute, 0, 0); // Set time in local time

        // Step 5: Compare with current time
        const timeDifferenceMs = slotStartTime.getTime() - currentTime.getTime(); // Milliseconds difference
        const twoHoursInMs = 2 * 60 * 60 * 1000;

        console.log("Current Time:", currentTime.toLocaleString());
        console.log("Slot Start Time:", slotStartTime.toLocaleString());
        console.log("Time Difference (ms):", timeDifferenceMs);

        if (timeDifferenceMs < twoHoursInMs) {
            return res.status(400).json({
                message: "Sick leave can only be applied at least 2 hours before the slot starts."
            });
        }
    dateEntry.isNurseLeave = true;
   if (dateEntry.backupNurse) {
            dateEntry.primaryNurse = dateEntry.backupNurse;
            dateEntry.primaryNurseName = dateEntry.backupNurseName;

            dateEntry.backupNurse = null;
            dateEntry.backupNurseName = null;
        } else {
            return res.status(400).json({
                message: "No backup nurse available to assign for this slot."
            });
        }
        await slot.save();

        res.status(200).json({ message: "Sick leave applied successfully." });

    } catch (error) {
        console.error("Error applying sick leave:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
