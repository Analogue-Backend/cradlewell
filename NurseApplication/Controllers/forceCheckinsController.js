const SlotAssignment = require("../../Models/SlotAssignmentModel"); // Assuming model name

exports.forceCheckin = async (req, res) => {
  try {
    const { subscriptionId, dateId, latitude, longitude, reason } = req.body;
    const selfie = req.files?.selfie;

    if (!subscriptionId || !dateId || !latitude || !longitude || !selfie) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const slot = await SlotAssignment.findById(subscriptionId);
    if (!slot) {
      return res.status(404).json({ message: "Slot not found." });
    }

    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found." });
    }

    if (dateEntry.isCheckoutCompleted) {
      return res.status(409).json({ message: "Already checked out." });
    }

    // Upload selfie
    const selfieUrl = await exports.handleFileUpload(selfie, "selfies");
    if (!selfieUrl) {
      return res.status(500).json({ message: "Selfie upload failed." });
    }

    const now = new Date();
    const formattedTime = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    // Update subdocument
    dateEntry.isCheckoutCompleted = true;
    dateEntry.isForceCheckout = true;
    dateEntry.forceCheckoutTime = formattedTime;
    dateEntry.checkOutTime = formattedTime;
    dateEntry.selfieUrlAtCheckout = selfieUrl;
    dateEntry.checkoutLocation = {
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
    };

    await slot.save();

    return res.status(200).json({
      message: "Force checkout successful.",
      checkOutTime: formattedTime,
      selfieUrl,
    });

  } catch (error) {
    console.error("Force Checkout Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
