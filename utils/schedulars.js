const cron = require("node-cron");
const moment = require("moment-timezone");
const SlotAssignment = require("../Models/SlotAssignmentModel");
const { sendPushNotification } = require("../middlewares/notification");
const NotificationModel = require("../Models/notificationModel");

async function scheduleSlotNotifications() {
    console.log("✅ Slot notification scheduler initialized...");

    // Run every minute (server time, we adjust to IST or target timezone)
    cron.schedule("*/1 * * * *", async () => {
        const TIMEZONE = "Asia/Kolkata"; // 👈 Change if needed

        const now = moment().tz(TIMEZONE);
        const oneHourLater = moment().tz(TIMEZONE).add(1, "hour");

        // console.log("⏰ Running slot notification cron job at:", now.format());

        try {
            // console.log("📌 Time Window:", {
            //     now: now.format("YYYY-MM-DD HH:mm:ss"),
            //     oneHourLater: oneHourLater.format("YYYY-MM-DD HH:mm:ss"),
            // });

            // Fetch slot assignments
            const slots = await SlotAssignment.find({
                "dates.date": {
                    $gte: now.startOf("day").toDate(),
                    $lte: oneHourLater.endOf("day").toDate(),
                },
            })
                .populate("userId")
                .populate("dates.primaryNurse");

            // console.log(`🔍 Found ${slots.length} slot assignments to check.`);

            for (const slotAssignment of slots) {
                const user = slotAssignment.userId;
                // console.log(
                //     `\n📂 Checking subscription: ${slotAssignment.subscriptionId} | ` +
                //     `👤 User: ${user?.profile?.fullName || "N/A"} | ` +
                //     `📱 Phone: ${user?.phoneNumber || "N/A"}`
                // );

                for (const dateEntry of slotAssignment.dates) {
                    if (!dateEntry.date || !dateEntry.timeSlot) continue;

                    // Extract start time from slot
                    const [startTime] = dateEntry.timeSlot.split("-");

                    // Combine date + time in Asia/Kolkata timezone
                    const slotDateTime = moment.tz(
                        `${moment(dateEntry.date).format("YYYY-MM-DD")} ${startTime.trim()}`,
                        "YYYY-MM-DD hh:mmA",   // use hh for 12hr + A (AM/PM)
                        "Asia/Kolkata"
                    );
                    const nowLocal = moment.tz("Asia/Kolkata");

                    const startsInMinutes = slotDateTime.diff(nowLocal, "minutes");

                    // console.log(
                    //     `📅 Date: ${moment(dateEntry.date).format("YYYY-MM-DD")} | ⏰ TimeSlot: ${dateEntry.timeSlot
                    //     } | 🕒 SlotDateTime: ${slotDateTime.format("YYYY-MM-DD HH:mm")} | 🗓️ Starts in ${startsInMinutes} minutes`
                    // );


                    // console.log(`🗓️ Starts in ${startsInMinutes} minutes (local TZ: ${TIMEZONE})`);

                    // ✅ Notify if slot starts within the next 60 mins
                    if (startsInMinutes <= 60 && startsInMinutes >= 0) {
                        console.log("🔔 Slot starts within the next hour. Preparing to notify...");
                        const nurse = dateEntry.primaryNurse;

                        const title = "Upcoming Slot Reminder";
                        const body = `Reminder: Your slot at ${dateEntry.timeSlot} starts soon.`;

                        // ✅ Notify User
                        if (user?.fcmToken && user?.fcmTokenType) {
                            console.log(`📨 Sending notification to USER: ${user.profile?.fullName} (${user._id})`);
                            const response = await sendPushNotification(
                                user._id,
                                user.fcmToken,
                                user.fcmTokenType,
                                title,
                                body,
                                { type: "slotReminder", role: "user", subscriptionId: slotAssignment.subscriptionId }
                            );

                            console.log("📊 User Notification Response:", response);

                            await NotificationModel.create({
                                title,
                                body,
                                recipients: [
                                    { userId: user._id, fcmToken: user.fcmToken, fcmTokenType: user.fcmTokenType },
                                ],
                                status: response.success ? "sent" : "failed",
                                type: "slotReminder",
                            });
                        } else {
                            console.log("⚠️ No FCM token for USER:", user?.profile?.fullName || user?._id);
                        }

                        if (nurse?.fcmToken && nurse?.fcmTokenType) {
                            const nurseBody = `Reminder: You have a slot with ${slotAssignment.userName} at ${dateEntry.timeSlot} soon.`;

                            console.log(`📨 Sending notification to NURSE: ${nurse.profile?.fullName} (${nurse._id})`);
                            const response = await sendPushNotification(
                                nurse._id,
                                nurse.fcmToken,
                                nurse.fcmTokenType,
                                title,
                                nurseBody,
                                { type: "slotReminder", role: "nurse", subscriptionId: slotAssignment.subscriptionId }
                            );

                            console.log("📊 Nurse Notification Response:", response);

                            await NotificationModel.create({
                                title,
                                body: nurseBody,
                                recipients: [
                                    { userId: nurse._id, fcmToken: nurse.fcmToken, fcmTokenType: nurse.fcmTokenType },
                                ],
                                status: response.success ? "sent" : "failed",
                                type: "slotReminder",
                            });
                        } else {
                            console.log("⚠️ No FCM token for NURSE:", nurse?.profile?.fullName || nurse?._id);
                        }
                    }
                }
            }       
        } catch (err) {
            console.error("❌ Error in slot notification scheduler:", err);
        }
    },
{
    timezone: "Asia/Kolkata" 
});
}

module.exports = scheduleSlotNotifications;
