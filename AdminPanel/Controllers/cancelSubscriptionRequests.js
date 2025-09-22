const subscriptionDeleteRequests = require("../../Models/subscriptionDeleteRequests"); 
const UserSubscription = require("../../Models/UserSubscriptionModel")
exports.getCancelSubscriptionRequests = async (req, res) => {
  try {
    const requests = await subscriptionDeleteRequests.find({})
    .populate({
      path: 'subscriptionId',
      select:'packageName selectedTimeSlot startDate endDate'
    })
    .populate({
      path: 'userId',
      select: 'profile.fullName phoneNumber email' 
    }).sort({ createdAt: -1 });
    

  res.render('cancelSubscriptionRequests', {
      requests,
      success: req.flash('success'),
      error: req.flash('error')
    });

  } catch (error) {
    console.error("Error fetching cancellation requests:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};


exports.approveRequest = async (req, res) => {
  try {
    const request = await subscriptionDeleteRequests.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }
     await UserSubscription.findByIdAndDelete(request.subscriptionId);
     await subscriptionDeleteRequests.findByIdAndDelete(request._id);
 // Update request status
    request.status = "approved";
    request.approvedAt = new Date();
    await request.save();

    res.json({ success: true, message: "Request approved" });
  } catch (err) {
    console.error("Error approving request:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.rejectRequest = async (req, res) => {
  try {
    const request = await subscriptionDeleteRequests.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }
    // console.log("Rejecting request:", request);

    request.status = "rejected";
    request.rejectedAt = new Date();
    await request.save();

    res.json({ success: true, message: "Request rejected" });
  } catch (err) {
    console.error("Error rejecting request:", err);
    res.status(500).json({ message: "Server error" });
  }
};