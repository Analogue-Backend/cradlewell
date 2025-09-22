const SlotAssignment = require("../../Models/SlotAssignmentModel");

exports.displayReviews =  async (req, res) => {
  try {
   const assignments = await SlotAssignment.find({
  dates: { 
    $elemMatch: { 
      rating: { $exists: true, $ne: null }, 
      reviewText: { $exists: true, $ne: null } 
    } 
  }
})
  .populate("userId", "fullName")
  .populate("dates.primaryNurse", "fullName")
  .lean().sort({ createdAt: -1 });


    // Transform reviews
    let reviews = [];
    assignments.forEach(assign => {
      assign.dates.forEach(date => {
        if (date.rating && date.reviewText) {
          reviews.push({
            userName: assign.userName || (assign.userId?.fullName ?? "Unknown"),
            nurseName: date.primaryNurseName || (date.primaryNurse?.fullName ?? "Unknown"),
            rating: date.rating,
            reviewText: date.reviewText,
            date: date.date
          });
        }
      });
    });
    // console.log("Fetched Reviews:", reviews);

    req.flash("success", "Reviews loaded successfully!");
    res.render("nurseReviews", { reviews, messages: req.flash() });

  } catch (err) {
    console.error("Error fetching nurse reviews:", err);
    req.flash("error", "Failed to load reviews.");
    res.render("reviews/nurseReviews", { reviews: [], messages: req.flash() });
  }
};

