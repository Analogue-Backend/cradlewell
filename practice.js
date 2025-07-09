const User = require("../../Models/UserModel");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const CarePackage = require("../../Models/CarePackageModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");

const razorpay = new Razorpay({
  key_id: 'rzp_test_HsQvSfQkRqaNWN',
  key_secret: 'DmJEesW997kI4EuRR0Rtdh30',
});

exports.subscribeToPackage = async (req, res) => {
  try {
    const userId = req.userId;
    const { carePackageId, selectedTimeSlot, babyId, isTrial } = req.body;

    if (!carePackageId || !selectedTimeSlot || !babyId) {
      return res.status(400).json({ message: "Missing required data" });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const carePackage = await CarePackage.findById(carePackageId);
    if (!carePackage) return res.status(404).json({ message: "Care Package not found" });

    // Create subscription record
    const newSubscription = new UserSubscription({
      userId,
      carePackageId,
      selectedTimeSlot,
      babyId,
      isTrial,
      paymentStatus: isTrial ? "paid" : "pending",
    });

    await newSubscription.save();

    // If trial, no payment
    if (isTrial) {
      return res.status(200).json({
        message: "Trial subscription successful",
        subscription: newSubscription,
      });
    }

    // Else, generate payment order
    const amountInPaise = carePackage.price * 100;
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    return res.status(200).json({
      message: "Payment required",
      subscriptionId: newSubscription._id,
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    });
  } catch (error) {
    return res.status(500).json({ message: "Subscription failed", error: error.message });
  }
};


exports.verifySubscriptionPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, subscriptionId } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", razorpay.key_secret)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }

    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) return res.status(404).json({ message: "Subscription not found" });

    subscription.paymentStatus = "paid";
    subscription.subscribedAt = new Date();

    // Optional: calculate expiry based on duration
    // e.g., 30 days from now:
    const durationInDays = 30;
    subscription.expiresAt = new Date(Date.now() + durationInDays * 24 * 60 * 60 * 1000);

    await subscription.save();

    res.status(200).json({ message: "Payment verified", subscription });
  } catch (error) {
    res.status(500).json({ message: "Payment verification failed", error: error.message });
  }
};
