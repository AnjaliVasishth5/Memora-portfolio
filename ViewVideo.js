import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Text,
  Platform,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Video } from 'expo-av';
import { useTheme } from './ThemeContext';
import { useFontSize } from './FontSizeContext';
import { FontStyles } from './FontStyles';
import { AntDesign } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { getUID } from './UserSession';
import { getDoc, doc } from 'firebase/firestore';
import { db } from './firebase';
import Toast from 'react-native-toast-message';

export default function ViewVideo() {
  const { videoURL, promptID } = useRoute().params;
  const navigation = useNavigation();

  const [localUri, setLocalUri] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVideoEnded, setVideoEnded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const { theme } = useTheme();
  const { fontSize } = useFontSize();
  const videoRef = useRef(null);
const [showControls, setShowControls] = useState(true);
const controlsTimeoutRef = useRef(null);

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };

  useEffect(() => {
    const cacheVideo = async () => {
      try {
        const videoDir = FileSystem.cacheDirectory + 'videos/';
        await FileSystem.makeDirectoryAsync(videoDir, { intermediates: true });

        const localPath = `${videoDir}${promptID}.mp4`;
        const fileInfo = await FileSystem.getInfoAsync(localPath);

        if (fileInfo.exists) {
          setLocalUri(localPath);
        } else {
          const { uri } = await FileSystem.downloadAsync(videoURL, localPath);
          setLocalUri(uri);
        }
      } catch (error) {
        console.error('Video caching failed:', error);
        setLocalUri(videoURL); // fallback
      } finally {
        setLoading(false);
        showControlsTemporarily(); // so they see the play button initially

      }
    };

    if (videoURL) {
      cacheVideo();
    }
  }, [videoURL]);

const handlePlaybackStatusUpdate = async (status) => {
  if (!videoRef.current) return;

  if (status.didJustFinish && !status.isLooping) {
    // Reset and replay
    await videoRef.current.setPositionAsync(0);
    await videoRef.current.playAsync();
    setVideoEnded(false);
    setIsPlaying(true);

    showControlsTemporarily(); // show play/pause briefly
  }
};


  const handleTogglePlay = async () => {
    if (!videoRef.current) return;

    const status = await videoRef.current.getStatusAsync();

    if (status.isPlaying) {
      await videoRef.current.pauseAsync();
      setIsPlaying(false);
    } else {
      if (isVideoEnded) {
        await videoRef.current.setPositionAsync(0);
        setVideoEnded(false);
      }
      await videoRef.current.playAsync();
      setIsPlaying(true);
    }
  };
  const showControlsTemporarily = () => {
  setShowControls(true);

  // Clear any existing timeout
  if (controlsTimeoutRef.current) {
    clearTimeout(controlsTimeoutRef.current);
  }

  // Hide after 3 seconds
  controlsTimeoutRef.current = setTimeout(() => {
    setShowControls(false);
  }, 3000);
};


  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const isIOS = Platform.OS === 'ios';

return (
  <>
    <SafeAreaView
      style={{ marginTop: -5, backgroundColor: theme.background }}
      edges={['top']}
    />

    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <TouchableOpacity
        style={styles.video}
        activeOpacity={1}
        onPress={showControlsTemporarily}
      >
      <Video
        ref={videoRef}
        source={{ uri: localUri || videoURL }}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
        shouldPlay
        useNativeControls={isIOS}
        onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
        onLoad={() => {
          setVideoReady(true);
          setVideoError(false);
        }}
        onError={(e) => {
          console.error('Video failed to load', e);
          setVideoError(true);
        }}
      />

      </TouchableOpacity>

      {/* Show custom controls ONLY on Android */}
      {!isIOS && showControls && videoReady && !videoError && (
        <TouchableOpacity
          style={styles.playButton}
          onPress={() => {
            handleTogglePlay();
            showControlsTemporarily();
          }}
        >
          <AntDesign
            name={isPlaying ? 'pausecircle' : 'playcircle'}
            size={64}
            color={theme.primary}
          />
        </TouchableOpacity>
      )}
<TouchableOpacity   style={[styles.backButton, { backgroundColor: theme.primary }]}
onPress={async () => {
  try {
    const uid = await getUID();
    const userDoc = await getDoc(doc(db, 'users', uid));
    const data = userDoc.exists() ? userDoc.data() : {};
    const roles = data.roles || {};

    if (roles.isSeeker && roles.isTeller) {
      navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'CombinedTabs', params: { screen: 'CombinedMedia' } }] }));
    } else if (roles.isSeeker) {
      navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'RequesterTabs', params: { screen: 'Media' } }] }));
    } else if (roles.isTeller) {
      navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'CreatorTabs', params: { screen: 'Media' } }] }));
    } else {
      navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Welcome' }] }));
    }
  } catch (err) {
    console.error('Navigation error:', err);
    Toast.show({
      type: 'error',
      text1: 'Error going back to Media',
      text2: err.message || 'Please try again.',
    });
  }
}}

>
  <Text
    style={[
      FontStyles.semiBold,
      {
        fontSize: getFontSize(),
        color: '#fff',
      },
    ]}
  >
    ← Back to Media
  </Text>
</TouchableOpacity>




    </View>
  </>
);


}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
  },
  video: {
    flex: 1,
  },
  playButton: {
    position: 'absolute',
    top: '45%',
    alignSelf: 'center',
  },
  backButton: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
  },
  backButtonText: {
    textAlign: 'center',
  },
});
