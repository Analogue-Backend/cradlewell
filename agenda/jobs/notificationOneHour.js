const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const NurseModel = require("../../Models/NurseModel");
const UserModel = require("../../Models/UserModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");


module.exports = (agenda) => {
    agenda.define("one hour before", async (job) => {
        try {
            const { nurseId, subscriptionId, userId } = job.attrs.data;

            const primaryNurseData = await NurseModel.findById(nurseId);
            if (!primaryNurseData) {
                await job.remove();
                return;
            }

            const user = await UserModel.findById(userId);
            const subscription = await UserSubscription.findById(subscriptionId)
                .populate("userId")
                .populate("carePackageId");

            if (!subscription) {
                await job.remove();
                return;
            }

            const carePackage = subscription.carePackageId;

            const title = "Nurse Assignment Update";
            const body = `You have been assigned to a new user (${user?.profile?.fullName || "N/A"}) for package (${carePackage?.name || "N/A"}).`;

            let response = {};
            response = await sendPushNotification(
                user._id,
                user.fcmToken,
                user.fcmTokenType,
                title = "Nurse Assignment Update",
                body = `A nurse (${primaryNurseData?.profile?.fullName || "N/A"}) has been assigned to your care package (${carePackage?.name}).`,
                { type: "nurseAssignment", role: "user", subscriptionId }
            );
            await notificationModel.create({
                title: "Nurse Assignment Update",
                body: `A nurse (${primaryNurseData?.profile?.fullName || "N/A"}) has been assigned to your care package (${carePackage?.name}).`,
                recipients: [
                    {
                        userId: user._id,
                        fcmToken: user.fcmToken,
                        fcmTokenType: user.fcmTokenType,
                        responseId: response.responseId || null,
                        read: false,
                    },
                ],
                status: response.success ? "sent" : "failed",
                type: "nurseAssignment",
            });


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
        } catch (error) {
            console.error("Error in 'one hour before' job:", error);
        }
    });

};
