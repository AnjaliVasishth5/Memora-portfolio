const functions = require("firebase-functions/v2");
const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const fetch = require("node-fetch");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const FREQUENCY_MAP = {
  daily: 1 * 24 * 60 * 60 * 1000,      
  weekly: 7 * 24 * 60 * 60 * 1000,
  biweekly: 14 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000,
};


async function sendNotification(uid, title, body, attempt = 1) {
  const userDoc = await db.collection("users").doc(uid).get();
  if (!userDoc.exists) {
    console.warn(`⚠️ User document not found for UID ${uid}`);
    return;
  }

  const pushToken = userDoc.data().pushToken;
  if (!pushToken) {
    console.warn(`⚠️ No pushToken for UID ${uid}`);
    return;
  }

  try {
    if (pushToken.startsWith('ExponentPushToken')) {
      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: pushToken,
          sound: 'default',
          title,
          body,
          priority: 'high', 
        }),
      });
    } else {
   await admin.messaging().send({
  token: pushToken,
  notification: {
    title,
    body,
  },
  android: {
    priority: 'high',
    notification: {
      sound: 'default',
    },
  },
  apns: {
    payload: {
      aps: {
        sound: 'default',
        contentAvailable: true,
        alert: {
          title,
          body,
        },
      },
    },
    headers: {
      'apns-priority': '10', 
    },
  },
});

    }

    console.log(`✅ Notification sent to UID ${uid}`);
  } catch (error) {
    console.error(`❌ Attempt ${attempt} failed for UID ${uid}:`, error);

    if (attempt < 3) {
      const backoff = 1000 * Math.pow(2, attempt - 1); // 1s, 2s
      console.log(`🔁 Retrying in ${backoff}ms...`);
      await new Promise((resolve) => setTimeout(resolve, backoff));
      return sendNotification(uid, title, body, attempt + 1);
    } else {
      console.error(`🚫 All attempts failed for UID ${uid}`);
    }
  }
}


exports.onPromptAnswered = onDocumentUpdated("prompts/{promptId}", async (event) => {
  const before = event.data.before.data() || {};
  const after  = event.data.after.data()  || {};

  // already notified? bail
  if (after.notifiedRequesterAnswered) return;

  // flip to answered (covers either field changing)
  const answeredFlip =
    (before.answered !== true && after.answered === true) ||
    (before.status !== 'answered' && after.status === 'answered');

  if (!answeredFlip) return;

  // ✅ new: null-guard so we don't throw if data is incomplete
  const requesterUID = after.requesterUID;
  if (!requesterUID) {
    console.warn(`⚠️ No requesterUID on prompt ${event.params.promptId}, skipping notify`);
    return;
  }

  try {
    await sendNotification(
      requesterUID,
      "New Story Response",
      "Check out the new story response!"
    );
    // mark so we don't notify twice if both fields get set in separate writes
    await event.data.after.ref.update({ notifiedRequesterAnswered: true });
    console.log(`✅ Notified requester for prompt ${event.params.promptId}`);
  } catch (error) {
    console.error("❌ Failed to notify requester on prompt answer", error);
  }
});



exports.sendScheduledPrompts = onSchedule("every 1 minutes", async () => {
  console.log("⏰ sendScheduledPrompts triggered at", new Date().toISOString());

  const now = admin.firestore.Timestamp.now();
  const toSend = await db.collection("prompts")
    .where("sent", "==", false)
    .where("scheduledAt", "<=", now)
    .get();

  console.log(`Found ${toSend.docs.length} prompt(s) to send.`);

  const batch = db.batch();
  for (const doc of toSend.docs) {
    const prompt = doc.data();
    try {
      await sendNotification(
        prompt.creatorUID,
        "New Story Request",
        "A new story request awaits!"
      );
      batch.update(doc.ref, { sent: true, sentAt: now });
      console.log(`✅ Sent prompt ${doc.id}`);
    } catch (error) {
      console.error(`❌ Failed to send scheduled prompt for prompt ID: ${doc.id}`, error);
    }
  }

  await batch.commit();
  console.log("✅ sendScheduledPrompts completed");
});

exports.remindUnansweredPrompts = onSchedule("every day 03:00", async () => {
  const twoWeeksAgo = admin.firestore.Timestamp.fromMillis(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const stale = await db.collection("prompts").where("answered", "==", false).where("sentAt", "<=", twoWeeksAgo).get();

  const creators = new Set();
  stale.forEach((doc) => creators.add(doc.data().creatorUID));

  for (const creatorUID of creators) {
    try {
      await sendNotification(
        creatorUID,
        "Reminder",
        "It’s been 2 weeks - ready to share your story?"
      );
    } catch (error) {
      console.error(`❌ Failed to send reminder to creatorUID: ${creatorUID}`, error);
    }
  }
});

exports.checkSeriesCompletion = onSchedule("every day 04:00", async () => {
  const seriesSnapshot = await db.collection("prompts").get();
  const grouped = {};

  seriesSnapshot.docs.forEach((doc) => {
    const data = doc.data();
    if (!data.seriesId || !data.requesterUID) return;
    if (!grouped[data.seriesId]) grouped[data.seriesId] = [];
    grouped[data.seriesId].push({ ...data, id: doc.id });
  });

  for (const seriesId in grouped) {
    const prompts = grouped[seriesId];
    const allSent = prompts.every((p) => p.sent);
    const allAnswered = prompts.every((p) => p.answered);
    if (allSent && allAnswered && !prompts[0].notifiedRequesterDone) {
      const requesterUID = prompts[0].requesterUID;
      console.log(`Series ${seriesId} complete. Sending notification to requesterUID: ${requesterUID}`);

      try {
        await sendNotification(
          requesterUID,
          "Keep the Stories Flowing!",
          "Time to send more story requests!"
        );
        await db.collection("prompts").doc(prompts[0].id).update({ notifiedRequesterDone: true });
        console.log(`✅ Marked series as notified on prompt ID: ${prompts[0].id}`);
      } catch (error) {
        console.error(`❌ Failed during series completion update`, error);
      }
    }
  }
});

exports.onSeriesCreated = onDocumentCreated("promptSeries/{seriesId}", async (event) => {
  const data = event.data.data();
  if (!data || !data.seriesId || !data.frequency) return;

  const seriesSnapshot = await db.collection("prompts")
    .where("seriesId", "==", data.seriesId)
    .orderBy("sentAt")
    .get();

  const batch = db.batch();
  seriesSnapshot.docs.forEach((doc, index) => {
    const delay = FREQUENCY_MAP[data.frequency] * index;
    const scheduledTime = admin.firestore.Timestamp.fromMillis(Date.now() + delay);
    batch.update(doc.ref, { scheduledAt: scheduledTime });
    console.log(`Scheduled prompt ${doc.id} at ${scheduledTime.toDate()}`);
  });

  await batch.commit();
  console.log("Scheduled prompts updated successfully.");
});
exports.onConnectionAccepted = onDocumentCreated("users/{userId}/connections/{connectionId}", async (event) => {
  const connectionData = event.data.data();

  // Make sure the requesterUID is present
  const targetUID = connectionData.requesterUID;
  if (!targetUID) {
    console.warn('⚠️ requesterUID missing in new connection doc');
    return;
  }

  try {
    await sendNotification(
      targetUID,
      "You're Connected!",
      "Someone just connected with you on Memora!"
    );
    console.log(`✅ Connection notification sent to ${targetUID}`);
  } catch (error) {
    console.error(`❌ Failed to send connection notification`, error);
  }
});

