const cron = require("node-cron");
const moment = require("moment-timezone");
const SlotAssignment = require("../Models/SlotAssignmentModel");
const Subscription = require("../Models/UserSubscriptionModel");
const UserModel = require("../Models/UserModel");
const NotificationModel = require("../Models/notificationModel");
const videoConsultations = require("../Models/videoConsultations");
const { sendPushNotification } = require("../middlewares/notification");

async function scheduleSlotNotifications() {
  console.log("✅ Slot notification scheduler initialized..."); cron.schedule(
    "*/5 * * * *", // every 5 mins
    async () => {
      const TIMEZONE = "Asia/Kolkata";
      const now = moment().tz(TIMEZONE);
      const oneHourLater = moment().tz(TIMEZONE).add(1, "hour");

      try {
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
            // Skip invalid or already notified entries
            if (!dateEntry.date || !dateEntry.timeSlot || dateEntry.notificationSent) continue;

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

              // ✅ Send push to user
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
                  subscriptionId: slotAssignment.subscriptionId,
                  notified: true,
                });
              }

              // ✅ Send push to nurse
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
                    { userId: nurse._id, fcmToken: nurse.fcmToken, fcmTokenType: nurse.fcmTokenType,read:false },
                  ],
                  status: response.success ? "sent" : "failed",
                  type: "slotReminder",
                  subscriptionId: slotAssignment.subscriptionId,
                  notified: true,
                });
              }

              dateEntry.notificationSent = true;
            }
          }
          
          await slotAssignment.save();
        }
      } catch (err) {
        console.error("❌ Error in slot notification scheduler:", err);
      }
    },
    { timezone: "Asia/Kolkata" }
  );
}


function resetDailyNotifications() {
  cron.schedule(
    "0 0 * * *", 
    async () => {
      const TIMEZONE = "Asia/Kolkata";
      const today = moment().tz(TIMEZONE).startOf("day").toDate();

      try {
        console.log("Resetting notificationSent flags for future slots...");

        await SlotAssignment.updateMany(
          { "dates.date": { $gte: today } },
          { $set: { "dates.$[].notificationSent": false } }
        );

        console.log(" notificationSent flags reset successfully!");
      } catch (err) {
        console.error(" Error resetting notificationSent flags:", err);
      }
    },
    { timezone: "Asia/Kolkata" }
  );
}

function scheduleSubscriptionEndNotifications() {
  console.log("✅ Subscription end scheduler initialized...");

  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        const TIMEZONE = "Asia/Kolkata";
        const todayStart = moment().tz(TIMEZONE).startOf("day").toDate();
        const todayEnd = moment().tz(TIMEZONE).endOf("day").toDate();

        const subscriptionsEndingToday = await Subscription.find({
          endDate: { $gte: todayStart, $lte: todayEnd },
          notified: { $ne: true },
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


function scheduleVideoConsultationReminders() {
  console.log("✅ Video consultation reminder scheduler initialized...");

  cron.schedule(
    "0 6 * * *",
    async () => {
      try {
        const TIMEZONE = "Asia/Kolkata";
        const todayStart = moment().tz(TIMEZONE).startOf("day").toDate();
        const todayEnd = moment().tz(TIMEZONE).endOf("day").toDate();

        const consultations = await videoConsultations
          .find({
            date: { $gte: todayStart, $lte: todayEnd },
            status: "approved",
            notified: { $ne: true }, 
          })
          .populate("userId", "fcmToken fcmTokenType userName email")
          .populate({
            path: "doctorId",
            select: "doctorName specialization",
            populate: {
              path: "specialization",
              model: "Specialization",
              select: "specializationName",
            },
          });

        for (const consult of consultations) {
          const user = consult.userId;
          const doctor = consult.doctorId;
          if (!user?.fcmToken || !user?.fcmTokenType) continue;

          const title = "Today's Video Consultation Reminder";
          const body = `You have a video consultation with Dr. ${doctor?.doctorName} today at ${consult.time}.`;

          const response = await sendPushNotification(
            user._id,
            user.fcmToken,
            user.fcmTokenType,
            title,
            body,
            { type: "videoConsultationReminder", consultationId: consult._id, role: "user" }
          );

          await NotificationModel.create({
            title,
            body,
            recipients: [
              { userId: user._id, fcmToken: user.fcmToken, fcmTokenType: user.fcmTokenType },
            ],
            status: response.success ? "sent" : "failed",
            type: "videoConsultationReminder",
            consultationId: consult._id,
          });

          // ✅ Mark consultation as notified
          consult.notified = true;
          await consult.save();
        }

        console.log(`📅 Sent ${consultations.length} new video consultation reminders`);
      } catch (err) {
        console.error("❌ Error in video consultation reminder scheduler:", err);
      }
    },
    { timezone: "Asia/Kolkata" }
  );
}


module.exports = {
  scheduleSlotNotifications,
  scheduleSubscriptionEndNotifications,
  scheduleVideoConsultationReminders,
  resetDailyNotifications,
};
