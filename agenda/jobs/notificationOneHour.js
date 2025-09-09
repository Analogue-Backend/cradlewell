const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const NurseModel = require("../../Models/NurseModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");


module.exports = (agenda) => {
  agenda.define("one hour before", async (job) => {
  try {
    console.log("📢 Notification job triggered");

    const { nurseId, subscriptionId } = job.attrs.data;

    // Fetch nurse
    const primaryNurseData = await NurseModel.findById(nurseId);
    if (!primaryNurseData) {
      console.log(`❌ Nurse not found for ID: ${nurseId}`);
      await job.remove();
      return;
    }

    // Fetch subscription with user and care package
    const subscription = await UserSubscription.findById(subscriptionId)
      .populate("userId")
      .populate("carePackageId");

    if (!subscription) {
      console.log(`❌ Subscription not found for ID: ${subscriptionId}`);
      await job.remove();
      return;
    }

    const user = subscription.userId;
    const carePackage = subscription.carePackageId;

    const title = "Nurse Assignment Update";
    const body = `You have been assigned to a new user (${user?.profile?.fullName || "N/A"}) for package (${carePackage?.name || "N/A"}).`;

    let response = {};
    if (primaryNurseData?.fcmToken && primaryNurseData?.fcmTokenType) {
      response = await sendPushNotification(
        primaryNurseData._id,
        primaryNurseData.fcmToken,
        primaryNurseData.fcmTokenType,
        title,
        body,
        { type: "nurseAssignment", role: "nurse", subscriptionId }
      );
    }

    await notificationModel.create({
      title,
      body,
      recipients: [
        {
          userId: primaryNurseData._id,
          fcmToken: primaryNurseData.fcmToken,
          fcmTokenType: primaryNurseData.fcmTokenType,
          responseId: response?.responseId || null,
          read: false,
        },
      ],
      status: response?.success ? "sent" : "failed",
      type: "nurseAssignment",
    });

    await job.remove();
    console.log("✅ Notification job completed & removed");
  } catch (error) {
    console.error("❌ Error in 'one hour before' job:", error);
  }
});

};
