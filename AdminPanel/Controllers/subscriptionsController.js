const CarePackageSubscription = require("../../Models/UserSubscriptionModel");

exports.getAllSubscriptions = async (req, res) => {
  try {
    const subscriptions = await CarePackageSubscription.find()
      .populate("userId", "profile.fullName phoneNumber")
      .populate("babyId", "name")
      .populate("carePackageId", "name price");

    const now = new Date();

    // Filter out subscriptions whose user is deleted (userId will be null)
    const validSubs = subscriptions.filter(sub => sub.userId);

    const enhancedSubs = validSubs.map((sub) => {
      const endDate = new Date(sub.startDate);
      endDate.setDate(endDate.getDate() + sub.duration);

      const timeDiff = endDate - sub.startDate ;
      const daysLeft = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      const hoursLeft = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

      return {
        ...sub.toObject(),
        daysLeft: daysLeft > 0 ? daysLeft : 0,
        hoursLeft: hoursLeft > 0 ? hoursLeft : 0,
        amountInRupees: sub.amountPaid ? sub.amountPaid / 100 : null,
      };
    });

    res.render("allSubscriptions", {
      subscriptions: enhancedSubs,
    });
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    res.status(500).send("Internal Server Error");
  }
};
