import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Toast from 'react-native-toast-message';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { useNavigation, useRoute, CommonActions } from '@react-navigation/native';
import { getUID, getIDToken } from './UserSession';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { FontStyles } from './FontStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDoc, doc } from 'firebase/firestore';
import { db } from './firebase'; // make sure this is already imported
import { setDoc, Timestamp } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { Alert } from 'react-native'; // make sure it's at the top if not already
import * as Network from 'expo-network';

const FIREBASE_PROJECT_ID = 'video-memory-app-fc80c';
const FIREBASE_STORAGE_BUCKET = 'video-memory-app-fc80c.firebasestorage.app';

export default function RecordResponse() {
  
  const [videoUri, setVideoUri] = useState(null);
  const [permission, requestPermission] = ImagePicker.useCameraPermissions();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const navigation = useNavigation();
  const route = useRoute();
  const { theme } = useTheme();
  const { fontSize } = useFontSize();

  const {
    promptID,
    questionText,
    category,
    creatorUID,
    requesterUID,
    requesterName,
    creatorName,
  } = route.params;

  useEffect(() => {
    if (permission?.status === 'denied' && !permission.canAskAgain) {
      Toast.show({
        type: 'error',
        text1: 'Permission Needed',
        text2: 'Camera access is required to record videos.',
      });
    } else if (permission?.status !== 'granted') {
      requestPermission();
    }
  }, [permission]);

  const simulateProgress = () => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 10 + 5;
      if (progress >= 95) {
        clearInterval(interval);
        setUploadProgress(95);
      } else {
        setUploadProgress(progress);
      }
    }, 300);
    return interval;
  };

  const launchCamera = async () => {
    if (!permission?.granted) {
      const { status } = await requestPermission();
      if (status !== 'granted') {
        Toast.show({ type: 'error', text1: 'Camera permission required' });
        return;
      }
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: false,
        quality: 0.5,
        cameraType: ImagePicker.CameraType.front,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const uri = result.assets[0].uri;

        const { duration } = await VideoThumbnails.getThumbnailAsync(uri, { time: 0 });
        const durationInSeconds = duration / 1000;

        if (durationInSeconds > 120) {
          Toast.show({ type: 'error', text1: 'Video Too Long', text2: 'Please keep it under 2 minutes.' });
          return;
        }

        setVideoUri(uri);
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Camera Error', text2: 'Could not launch camera.' });
    }
  };

  const uploadAndFinish = async () => {
      if (isUploading) return; // ⛔ Prevent double tap
    if (!videoUri) {
      Toast.show({ type: 'error', text1: 'No video recorded yet.' });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    const fakeProgressTimer = simulateProgress();
      // Optional reassurance toast after 45s if upload stalls at 95%
    setTimeout(() => {
      if (uploadProgress === 95) {
        Alert.alert(
          'Still Uploading',
          'This may take a little longer due to video size or connection. Please keep the app open.'
        );
      }
    }, 45000); // show after 45 seconds

    const netInfo = await Network.getNetworkStateAsync();
    if (!netInfo.isConnected || !netInfo.isInternetReachable) {
      clearInterval(fakeProgressTimer);
      setIsUploading(false);
      Alert.alert(
        'No Internet Connection',
        'Please connect to Wi-Fi or cellular data before uploading.'
      );
      return;
    }

    try {
      const uid = await getUID();
      const idToken = await getIDToken();

      if (!uid || !idToken || !creatorUID) {
        Toast.show({ type: 'error', text1: 'Authentication Error', text2: 'Try logging in again.' });
        setIsUploading(false);
        return;
      }

      const fileInfo = await FileSystem.getInfoAsync(videoUri);
      const maxFileSizeMB = 200;
      if (!fileInfo.exists || fileInfo.size === 0 || fileInfo.size > maxFileSizeMB * 1024 * 1024) {
        Toast.show({ type: 'error', text1: 'File Error', text2: 'Missing or too large.' });
        setIsUploading(false);
        return;
      }

      const contentType = fileInfo.uri.endsWith('.mov') ? 'video/quicktime' : 'video/mp4';
      const fileExtension = contentType.split('/')[1] || 'mp4';
      const fileName = `${promptID}_${Date.now()}.${fileExtension}`;
      const storagePath = `videos/${creatorUID}/${fileName}`;

      const uploadURL = `https://firebasestorage.googleapis.com/v0/b/${FIREBASE_STORAGE_BUCKET}/o?uploadType=media&name=${encodeURIComponent(storagePath)}`;

const uploadWithTimeout = (uri, url, options, timeout = 90000) => {
  return Promise.race([
    FileSystem.uploadAsync(url, uri, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Upload timed out')), timeout)
    ),
  ]);
};

let uploadSucceeded = false;
let lastError = null;

for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const res = await uploadWithTimeout(videoUri, uploadURL, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileInfo.size.toString(),
        Authorization: `Bearer ${idToken}`,
      },
    });

    if (!res || !res.status || res.status !== 200) {
      throw new Error('Upload failed or did not return a success status');
    }

    uploadSucceeded = true;
    break; // exit retry loop if successful
  } catch (error) {
    lastError = error;
    console.warn(`❌ Upload attempt ${attempt} failed:`, error.message);
    if (attempt < 3) {
      const delay = 1000 * Math.pow(2, attempt - 1); // 1s → 2s
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

if (!uploadSucceeded) {
  clearInterval(fakeProgressTimer);
  setIsUploading(false);
    Alert.alert(
      'Upload Failed',
      lastError?.message || 'Please check your connection and try again later.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Retry',
          onPress: () => uploadAndFinish(), // retry the whole flow
        },
      ]
    );

  return;
}


      setUploadProgress(100);

      const downloadURL = `https://firebasestorage.googleapis.com/v0/b/${FIREBASE_STORAGE_BUCKET}/o/${encodeURIComponent(storagePath)}?alt=media`;
      const firestoreURL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/prompts/${promptID}`;
try {
  const res = await fetch(firestoreURL, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      fields: {
        responseVideoURL: { stringValue: downloadURL },
        status: { stringValue: 'answered' },
        answeredAt: { integerValue: Date.now() },
        answered: { booleanValue: true },
        creatorUID: { stringValue: creatorUID },
        requesterUID: { stringValue: requesterUID || '' },
        requesterName: { stringValue: requesterName || '' },
        creatorName: { stringValue: creatorName || '' },
        questionText: { stringValue: questionText || '' },
        category: { stringValue: category || 'general' },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Firestore update failed with status ${res.status}`);
  }
} catch (err) {
  clearInterval(fakeProgressTimer);
  setIsUploading(false);
  Alert.alert(
    'Sync Error',
    'Video uploaded but could not be saved in the system. Please try again or contact support.',
    [
      {
        text: 'Retry',
        onPress: () => uploadAndFinish(),
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]
  );
  return;
}

      await setDoc(doc(db, 'responses', promptID), {
        promptID,
        videoURL: downloadURL,
        creatorUID,
        requesterUID,
        requesterName,
        creatorName,
        questionText,
        category,
        timestamp: Timestamp.now(), // 🔥 Needed for most recent story
      });
      clearInterval(fakeProgressTimer);

      Toast.show({ type: 'success', text1: 'Video uploaded successfully.' });
      const userDoc = await getDoc(doc(db, 'users', uid));
      const data = userDoc.exists() ? userDoc.data() : {};
      const roles = data.roles || {};

      if (roles.isSeeker && roles.isTeller) {
        navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'CombinedTabs' }] }));
      } else if (roles.isSeeker) {
        navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'RequesterTabs' }] }));
      } else if (roles.isTeller) {
        navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'CreatorTabs' }] }));
      } else {
        navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Welcome' }] }));
      }
    } catch (err) {
      clearInterval(fakeProgressTimer);
      Toast.show({ type: 'error', text1: 'Upload Error', text2: err.message || 'Unknown error' });
    } finally {
      setIsUploading(false);
    }
  };

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
     <TouchableOpacity
  onPress={() => navigation.goBack()}
  style={{
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 1,
  }}
>
  <Ionicons name="chevron-back" size={28} color="black" />
</TouchableOpacity>

      <Text
        style={[
          styles.question,
          {
            color: theme.textDark,
            fontSize: getFontSize() + 2,
            fontFamily: FontStyles.medium.fontFamily,
          },
        ]}
      >
        {questionText || 'Record your response'}{' '}
        <Text style={{ fontWeight: 'bold', color: theme.primary }}>(max 2 minutes)</Text>
      </Text>

      {videoUri ? (
        <>
          <TouchableOpacity
            style={[styles.recordButton, { backgroundColor: theme.primary }]}
            onPress={uploadAndFinish}
            disabled={isUploading}
          >
            <Text
              style={{
                color: '#fff',
                fontSize: getFontSize(),
                fontFamily: FontStyles.semiBold.fontFamily,
              }}
            >
              {isUploading ? `Uploading... ${Math.round(uploadProgress)}%` : 'Upload Video'}
            </Text>
    {isUploading && (
      <View style={{ alignItems: 'center', marginTop: 20, width: '90%' }}>
        <ActivityIndicator size="large" color={theme.accent} style={{ marginBottom: 10 }} />

        <Text
          style={{
            color: theme.accent,
            fontSize: getFontSize() - 1,
            fontFamily: FontStyles.light.fontFamily,
            textAlign: 'center',
            marginBottom: 10,
          }}
        >
          Large videos may take longer to upload, especially on slow networks. Make sure Memora has cellular access enabled in your device settings.
        </Text>

        <View style={styles.progressBarContainer}>
          <View
            style={[
              styles.progressBar,
              { width: `${uploadProgress}%`, backgroundColor: theme.accent },
            ]}
          />
        </View>
      </View>
    )}


          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.recordButton, { backgroundColor: '#999', marginTop: 10 }]}
            onPress={() => setVideoUri(null)}
            disabled={isUploading}
          >
            <Text style={{ color: '#fff', fontFamily: FontStyles.medium.fontFamily }}>Retake</Text>
          </TouchableOpacity>
        </>
      ) : permission?.granted ? (
        <TouchableOpacity
          style={[styles.recordButton, { backgroundColor: theme.primary }]}
          onPress={launchCamera}
        >
          <Text style={{ color: '#fff', fontFamily: FontStyles.semiBold.fontFamily }}>Record Video</Text>
        </TouchableOpacity>
      ) : (
        <Text style={{ color: theme.textDark, fontFamily: FontStyles.medium.fontFamily }}>
          Waiting for camera permission...
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  question: {
    padding: 16,
    textAlign: 'center',
    width: '100%',
    marginBottom: 20,
  },
  recordButton: {
    padding: 16,
    borderRadius: 10,
    marginTop: 20,
    alignItems: 'center',
    width: '80%',
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: '#ccc',
    borderRadius: 5,
    width: '100%',
    marginTop: 10,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
  },
});