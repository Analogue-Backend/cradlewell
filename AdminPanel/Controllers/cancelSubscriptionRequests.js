const subscriptionDeleteRequests = require("../../Models/subscriptionDeleteRequests");

exports.getCancelSubscriptionRequests = async (req, res) => {
  try {
    const requests = await subscriptionDeleteRequests.find({ status: "pending" })
      .populate({
        path: 'subscriptionId',
        select: 'name selectedTimeSlot startDate endDate'
      })
      .populate({
        path: 'userId',
        select: 'profile.fullName ' 
      });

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