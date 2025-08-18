const SlotChangeRequest = require("../../Models/SlotChangeRequest");

exports.getSlotChangeRequests = async (req, res) => {
  try {
    const requests = await SlotChangeRequest.find()
  .populate({
    path: 'subscriptionId',
    select: 'selectedTimeSlot carePackageId',
    populate: {
      path: 'carePackageId',
      select: 'name'
    }
  })
  .populate({
    path: 'userId',
    select: 'profile.fullName phoneNumber email'
  });


    res.render("slotChangeRequests", {
      requests,
      success: req.flash("success"),
      error: req.flash("error")
    });
  } catch (err) {
    console.error("Fetch Requests Error:", err);
    res.status(500).send("Server Error");
  }
};


exports.approveSlotChange = async (req, res) => {
  try {
    const requestId = req.params.id;
    const { primaryNurse, backupNurse } = req.body;

    const request = await SlotChangeRequest.findById(requestId)
      .populate('subscriptionId');

    if (!request) {
      req.flash("error", "Request not found.");
      return res.redirect("/admin/slotChangeRequests");
    }
    console.log("Approve Slot Change Request:", request);

    const subscription = request.subscriptionId;
    const today = new Date();

    // 1️⃣ Remove future assignments
    await SlotAssignment.updateOne(
      { subscriptionId: subscription._id },
      { $pull: { dates: { date: { $gte: today } } } }
    );

    // 2️⃣ Assign new nurses for future dates
    const startDate = today;
    const endDate = subscription.endDate;
    const primaryNurseData = await Nurse.findById(primaryNurse);
    const backupNurseData = backupNurse ? await Nurse.findById(backupNurse) : null;

    const dateList = getDateArray(startDate, endDate).map(date => ({
      date,
      timeSlot: request.newTimeSlot,
      primaryNurse,
      primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
      backupNurse: backupNurse || null,
      backupNurseName: backupNurseData?.profile?.fullName || null,
      isCheckInCompleted: false,
      isCheckoutCompleted: false,
      checkInOtp: generateOtp(),
      checkOutOtp: null
    }));

    await SlotAssignment.updateOne(
      { subscriptionId: subscription._id },
      { $push: { dates: { $each: dateList } } }
    );

    // 3️⃣ Update subscription slot
    subscription.selectedTimeSlot = request.newTimeSlot;
    await subscription.save();

    // 4️⃣ Remove request
    await SlotChangeRequest.findByIdAndDelete(requestId);

    req.flash("success", "Slot change approved and nurses reassigned!");
    // res.redirect("/admin/slotChangeRequests");
    return res.redirect(`/admin/subscription/${subscription._id}`);
  } catch (err) {
    console.error("Approve error:", err);
    req.flash("error", "Something went wrong.");
    res.redirect("/admin/slotChangeRequests");
  }
};


exports.rejectSlotChange = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await SlotChangeRequest.findById(requestId);

    if (!request || request.status !== "pending") {
      req.flash("error", "Invalid or already processed request");
      return res.redirect("/admin/slotChangeRequests");
    }

    request.status = "rejected";
    await request.save();

    req.flash("success", "Slot change request rejected");
    res.redirect("/admin/slotChangeRequests");
  } catch (err) {
    console.error("Reject Slot Change Error:", err);
    req.flash("error", "Something went wrong");
    res.redirect("/admin/slotChangeRequests");
  }
};

