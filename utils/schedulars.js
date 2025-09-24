
const cron = require("node-cron");
const moment = require("moment-timezone");
const SlotAssignment = require("../Models/SlotAssignmentModel");
const Subscription = require("../Models/UserSubscriptionModel");
const UserModel = require("../Models/UserModel");
const NotificationModel = require("../Models/notificationModel");
const { sendPushNotification } = require("../middlewares/notification");

// ----------------------- Slot Reminder Scheduler -----------------------
async function scheduleSlotNotifications() {
  console.log("✅ Slot notification scheduler initialized...");

  // Runs every minute to check for upcoming slots
  cron.schedule(
    "*/1 * * * *",
    async () => {
      const TIMEZONE = "Asia/Kolkata";
      const now = moment().tz(TIMEZONE);
      const oneHourLater = moment().tz(TIMEZONE).add(1, "hour");

      try {
        // Fetch all slot assignments for today
        const slots = await SlotAssignment.find({
          "dates.date": {
            $gte: now.startOf("day").toDate(),
            $lte: oneHourLater.endOf("day").toDate(),
          },
        })
          .populate("userId")
          .populate("dates.primaryNurse");

        for (const slotAssignment of slots) {
          const user = slotAssignment.userId;

          for (const dateEntry of slotAssignment.dates) {
            if (!dateEntry.date || !dateEntry.timeSlot) continue;

            const [startTime] = dateEntry.timeSlot.split("-");
            const slotDateTime = moment.tz(
              `${moment(dateEntry.date).format("YYYY-MM-DD")} ${startTime.trim()}`,
              "YYYY-MM-DD hh:mmA",
              TIMEZONE
            );
            const startsInMinutes = slotDateTime.diff(moment.tz(TIMEZONE), "minutes");

            if (startsInMinutes <= 60 && startsInMinutes >= 0) {
              const nurse = dateEntry.primaryNurse;
              const title = "Upcoming Slot Reminder";
              const body = `Reminder: Your slot at ${dateEntry.timeSlot} starts soon.`;

              // Notify User
              if (user?.fcmToken && user?.fcmTokenType) {
                const response = await sendPushNotification(
                  user._id,
                  user.fcmToken,
                  user.fcmTokenType,
                  title,
                  body,
                  { type: "slotReminder", role: "user", subscriptionId: slotAssignment.subscriptionId }
                );

                await NotificationModel.create({
                  title,
                  body,
                  recipients: [
                    { userId: user._id, fcmToken: user.fcmToken, fcmTokenType: user.fcmTokenType },
                  ],
                  status: response.success ? "sent" : "failed",
                  type: "slotReminder",
                });
              }

              // Notify Nurse
              if (nurse?.fcmToken && nurse?.fcmTokenType) {
                const nurseBody = `Reminder: You have a slot with ${slotAssignment.userName} at ${dateEntry.timeSlot} soon.`;
                const response = await sendPushNotification(
                  nurse._id,
                  nurse.fcmToken,
                  nurse.fcmTokenType,
                  title,
                  nurseBody,
                  { type: "slotReminder", role: "nurse", subscriptionId: slotAssignment.subscriptionId }
                );

                await NotificationModel.create({
                  title,
                  body: nurseBody,
                  recipients: [
                    { userId: nurse._id, fcmToken: nurse.fcmToken, fcmTokenType: nurse.fcmTokenType },
                  ],
                  status: response.success ? "sent" : "failed",
                  type: "slotReminder",
                });
              }
            }
          }
        }
      } catch (err) {
        console.error("❌ Error in slot notification scheduler:", err);
      }
    },
    { timezone: "Asia/Kolkata" }
  );
}

// ----------------------- Subscription End Scheduler -----------------------
function scheduleSubscriptionEndNotifications() {
  console.log("✅ Subscription end scheduler initialized...");

  // Runs every day at 9:00 AM IST
  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        const TIMEZONE = "Asia/Kolkata";
        const todayStart = moment().tz(TIMEZONE).startOf("day").toDate();
        const todayEnd = moment().tz(TIMEZONE).endOf("day").toDate();

        const subscriptionsEndingToday = await Subscription.find({
          endDate: { $gte: todayStart, $lte: todayEnd },
          notified: { $ne: true }, // prevent duplicate notifications
        });

        for (const sub of subscriptionsEndingToday) {
          const user = await UserModel.findById(sub.userId);
          if (!user || !user.fcmToken || !user.fcmTokenType) continue;

          const title = "Your subscription has ended";
          const body = `Your ${sub.packageName} package is ending today. Please renew to continue.`;

          const response = await sendPushNotification(
            user._id,
            user.fcmToken,
            user.fcmTokenType,
            title,
            body,
            { subscriptionId: sub._id, type: "subscriptionEnd" }
          );

          await NotificationModel.create({
            title,
            body,
            recipients: [
              { userId: user._id, fcmToken: user.fcmToken, fcmTokenType: user.fcmTokenType },
            ],
            status: response.success ? "sent" : "failed",
            type: "subscriptionEnd",
            subscriptionId: sub._id,
          });

          // Mark as notified
          sub.notified = true;
          await sub.save();
        }
      } catch (err) {
        console.error("❌ Error in subscription end scheduler:", err);
      }
    },
    { timezone: "Asia/Kolkata" }
  );
}

// ----------------------- Export Both Schedulers -----------------------
module.exports = {
  scheduleSlotNotifications,
  scheduleSubscriptionEndNotifications,
};
