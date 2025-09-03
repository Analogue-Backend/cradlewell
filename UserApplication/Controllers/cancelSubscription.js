const CarePackageModel = require("../../Models/CarePackageModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");
const SubscriptionDeleteRequest = require("../../Models/subscriptionDeleteRequests");

exports.requestCancelSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.body;
    const userId = req.userId;

    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }

    const existingRequest = await SubscriptionDeleteRequest.findOne({
      subscriptionId,
      status: "pending"
    });
    console.log(existingRequest);
    if (existingRequest) {
      return res.status(400).json({ success: false, message: "Cancellation request already pending" });
    }
    console.log(subscriptionId,userId);
    await SubscriptionDeleteRequest.create({
      subscriptionId,
      userId,
    });


    return res.status(200).json({
      success: true,
      message: "Cancellation request submitted",
    });
  } catch (error) {
    console.error("Cancel request error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// exports.upgradeSubscription = async (req, res) => {
//   try {
//     const userId = req.userId;
//     const { oldSubscriptionId, carePackageId, newDuration, babyId, selectedTimeSlot, startDate } = req.body;

//     if (!carePackageId || !babyId || !selectedTimeSlot || !startDate || !newDuration) {
//       return res.status(400).json({ message: "Missing required fields" });
//     }

//     if (![15, 30].includes(Number(newDuration))) {
//       return res.status(400).json({ message: "Invalid duration. Must be 15 or 30 days" });
//     }

//     // Cancel old subscription
//     const oldSub = await UserSubscription.findOne({ _id: oldSubscriptionId, userId });
//     if (!oldSub) return res.status(404).json({ message: "Old subscription not found" });

//     oldSub.paymentStatus = "cancelled";
//     oldSub.cancelledAt = new Date();
//     await oldSub.save();

//     // Get care package details
//     const carePackage = await CarePackageModel.findById(carePackageId);
//     if (!carePackage) return res.status(404).json({ message: "Care Package not found" });

//     const parsedStartDate = new Date(startDate);
//     let endDate = new Date(parsedStartDate);
//     endDate.setDate(parsedStartDate.getDate() + Number(newDuration) - 1);

//     // Full price for upgrade (always new subscription)
//     const price = Number(newDuration) === 15 ? Math.floor(carePackage.price / 2) : carePackage.price;
//     const amountInPaise = price * 100;

//     const newSubscription = new UserSubscription({
//       userId,
//       carePackageId,
//       babyId,
//       selectedTimeSlot,
//       packageName: carePackage.name,
//       startDate: parsedStartDate,
//       endDate,
//       duration: Number(newDuration),
//       paymentStatus: "pending",
//       amountPaid: amountInPaise,
//     });
//     await newSubscription.save();

//     // Create Razorpay order
//     if (amountInPaise > 5000000) {
//       return res.status(400).json({ message: "Amount exceeds Razorpay limit of ₹5,00,000" });
//     }

//     const razorpayOrder = await razorpay.orders.create({
//       amount: amountInPaise,
//       currency: "INR",
//       receipt: `upgrade_${Date.now()}`,
//     });

//     newSubscription.razorpayOrderId = razorpayOrder.id;
//     await newSubscription.save();

//     return res.status(200).json({
//       message: "Upgrade initiated, payment required",
//       newSubscriptionId: newSubscription._id,
//       key_id: process.env.RAZORPAY_KEY_ID,
//       orderId: razorpayOrder.id,
//       amount: razorpayOrder.amount,
//       currency: razorpayOrder.currency,
//     });
//   } catch (error) {
//     console.error("Upgrade Error:", error);
//     return res.status(500).json({ message: "Upgrade failed", error: error.message });
//   }
// };



const moment = require("moment"); 

exports.getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.userId; 

    const subscription = await UserSubscription.findOne({ userId })
      .sort({ createdAt: -1 });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: "No active subscription found"
      });
    }

    // Check if subscription has endDate or expiresAt
    const endDate = subscription.endDate;

    if (!endDate) {
      return res.status(400).json({
        success: false,
        message: "Subscription has no expiry date"
      });
    }

    const today = moment();
    const expiryDate = moment(endDate);
   
    const diffDays = expiryDate.diff(today, "days");
     let statusMessage = "";
    if (diffDays < 0) {
      statusMessage = `Your subscription has expired`;
    } else if (diffDays === 0) {
      statusMessage = "Your subscription expires today";
    } else {
      statusMessage = `Your subscription will expire in ${diffDays} days`;
    }

    res.status(200).json({
      success: true,
      subscription: {
        statusMessage
      }
    });
  } catch (error) {
    console.error("Error fetching subscription status:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

