const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");
const apn = require("apn");
const notifications = require("../Models/notificationModel");

const serviceAccount = require("../pushNotification/care-cradle-firebase-adminsdk-fbsvc-39abfe671f.json");
const UserModel = require("../Models/UserModel");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const apnProvider = new apn.Provider({
  token: {
    key: fs.readFileSync(
      path.join(__dirname, "../pushNotification/AuthKey_BYC57T92S3.p8")
    ),
    keyId: "BYC57T92S3",
    teamId: "SWKK33P7Q2",
  },
  production: true,
});

exports.sendPushNotification = async (
  userId,
  fcmToken,
  fcmTokenType,
  title,
  body,
  data = {}
) => {
  try {
    if (!fcmToken || !fcmTokenType) {
      return { success: false, message: "Missing token" };
    }

    console.log("Sending notification to:", userId);
    console.log("Token Type:", fcmTokenType);

    const type = fcmTokenType.toLowerCase();

    if (type === "android") {
      const message = {
        notification: { title, body },
        data: Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, String(v)])
        ),
        token: fcmToken,
      };

      try {
        const response = await admin.messaging().send(message);
        console.log("✅ Android Notification sent:", response);
        return { success: true, responseId: response };
      } catch (error) {
        // 👇 Check if the token is invalid or unregistered
        if (error.code === "messaging/registration-token-not-registered") {
          console.warn("⚠️ Invalid or expired FCM token detected:", fcmToken);

          // Remove or clear the token from your DB (choose correct model)
          await UserModel.updateOne({ _id: userId }, { $unset: { fcmToken: "" } });
          console.log("🧹 Token removed from database for user:", userId);
        } else {
          console.error("❌ Error sending Android notification:", error);
        }

        return { success: false, message: error.message };
      }

    } else if (type === "ios") {
      const note = new apn.Notification();
      note.alert = { title, body };
      note.payload = data;
      note.topic = "com.aits.carecradle";

      const result = await apnProvider.send(note, fcmToken);
      console.log("✅ iOS Notification sent:", result);

      return { success: true, responseId: JSON.stringify(result) };
    } else {
      console.log("❌ Unidentified token type:", type);
      return { success: false, message: "Invalid token type" };
    }
  } catch (error) {
    console.error("❌ Error sending notification:", error);
    return { success: false, message: error.message };
  }
};
