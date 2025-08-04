const NurseModel = require("../../Models/NurseModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel")

exports.getNurse = async (req, res) => {
    try {
        const nurse = await NurseModel.find();
        return res.render("allNurse", {
            nurse,
            sucess: req.flash("success"),
            error: req.flash("error")
        });
    } catch (error) {
        req.flash("error", "Internal server error");
        return res.redirect("admin/dashboard")
    }
};


exports.viewNurseDetails = async (req, res) => {
    try {
        const nurseId = req.params.id;
        const nurse = await NurseModel.findById(nurseId);

        const assignments = await SlotAssignment.find({
            $or: [{ primaryNurse: nurseId }, { backupNurse: nurseId }],
        })
            .populate("userId", "profile.fullName")
            .populate("babyId", "name")
            .populate({
                path: "subscriptionId",
                model: "UserSubscription",
                populate: {
                    path: "carePackageId",
                    model: "CarePackage",
                    select: "name"
                }
            });
            
           const slotsWithStartDate = assignments.map(slot => ({
      ...slot._doc,
      startDate: slot.subscriptionId?.startDate?.toISOString().split("T")[0] || "N/A",
    }));


        res.render("nurseDetails", {
            nurse,
            assignments:slotsWithStartDate,
            nurseName: nurse?.profile?.fullName || "Nurse Name",
            success: req.flash("success"),
            error: req.flash("error"),
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Error loading nurse details");
    }
};

