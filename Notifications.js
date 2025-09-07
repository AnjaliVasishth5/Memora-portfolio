import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { getUID } from './UserSession';
import { db } from './firebase';
import { doc, updateDoc } from 'firebase/firestore';
import Toast from 'react-native-toast-message';

// 🔔 Configure how notifications behave when received
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync(optionalUID = null) {
  try {
    if (!Device.isDevice) {
      Toast.show({
        type: 'info',
        text1: 'Push notifications only work on a physical device.',
      });
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      Toast.show({
        type: 'info',
        text1: 'Push notification permission was denied',
        text2: 'You can enable it from Settings later.',
      });
      return null;
    }

    // ✅ This is the correct method for Play Store / FCM production builds
  const tokenData = await Notifications.getExpoPushTokenAsync({
  projectId: 'e024ff41-5e51-4d38-bd69-445ef1b27577', // 🔑 Required for EAS + Android
});
const pushToken = tokenData.data;


    console.log('📲 FCM push token:', pushToken);

    const uid = optionalUID || (await getUID());
    if (!uid) {
      console.warn('⚠️ No UID found — cannot save pushToken');
      Toast.show({
        type: 'info',
        text1: 'Could not link notifications to your account',
        text2: 'Try logging out and back in.',
      });
      return null;
    }

    await updateDoc(doc(db, 'users', uid), {
      pushToken,
    });

    return pushToken;
  } catch (err) {
    console.error('🔥 Error registering for push notifications:', err);
    Toast.show({
      type: 'error',
      text1: 'Notification Setup Failed',
      text2: err.message || 'Try again later.',
    });
    return null;
  }
}
