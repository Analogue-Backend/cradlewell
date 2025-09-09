const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const NurseModel = require("../../Models/NurseModel");

module.exports = (agenda) => {
    agenda.define('one hour before', async (job) => {
        console.log("Notification hitted")
        const { nurseId, subscriptionId } = job.attrs;
        const primaryNurseData = await NurseModel.findById(nurseId);
        const response = await sendPushNotification(
            primaryNurseData?._id,
            primaryNurseData?.fcmToken,
            primaryNurseData?.fcmTokenType,
            title = "Nurse Assignment Update",
            body = `You have been assigned to a new user (${user?.profile?.fullName || "N/A"}) for package (${carePackage?.name}).`,
            { type: "nurseAssignment", role: "nurse", subscriptionId }
        );
        await notificationModel.create({
            title: "Nurse Assignment Update",
            body: `You have been assigned to a new user (${user?.profile?.fullName || "N/A"}) for package (${carePackage?.name}).`,
            recipients: [
                {
                    userId: primaryNurseData?._id,
                    fcmToken: primaryNurseData?.fcmToken,
                    fcmTokenType: primaryNurseData?.fcmTokenType,
                    responseId: response?.responseId || null,
                    read: false,
                },
            ],
            status: response.success ? "sent" : "failed",
            type: "nurseAssignment",
        });
        await job.remove();
    });
};