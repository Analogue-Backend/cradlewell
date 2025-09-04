const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");
const apn = require("apn");
const notifications = require("../Models/notificationModel");

const serviceAccount = require("../pushNotification/care-cradle-firebase-adminsdk-fbsvc-2ce0193588.json");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// const apnProvider = new apn.Provider({
//   token: {
//     key: fs.readFileSync(path.join(__dirname, "../pushNotifications/AuthKey_ADD9G493GD_EXPO.p8")),
//     keyId: "ADD9G493GD",
//     teamId: "67XH487NTB",
//   },
//   production: true,
// });

exports.sendPushNotification = async (userId, fcmToken, fcmTokenType, title, body, data, babyName) => {
  try {
    if (!fcmToken || !fcmTokenType) {
      console.log("Missing token or token type", { fcmToken, fcmTokenType });
      return;
    }

    const type = fcmTokenType.toLowerCase();

    if (type === "android") {
      const message = {
        notification: { title, body },
        data,
        token: fcmToken, // fixed here
      };
      const response = await admin.messaging().send(message);
      console.log("Android Notification sent:", response);
    } else if (type === "ios") {
      const note = new apn.Notification();
      note.alert = { title, body };
      note.payload = data;
      note.topic = "com.carecradle.app";
      await apnProvider.send(note, fcmToken);
      console.log("iOS Notification sent");
    } else {
      console.log("Unidentified token type:", type);
      return;
    }

    // Store notification
    await notifications.create({
      userId,
      fcmToken,
      fcmTokenType,
      title,
      body,
      data,
      babyName,
    });
  } catch (error) {
    console.log("Error sending notification:", error);
  }
};

