import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import { db } from './firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';
import { getUID } from './UserSession';
import { useNavigation } from '@react-navigation/native';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { FontStyles } from './FontStyles';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { Alert } from 'react-native';

export default function RequesterMedia() {
  const [uid, setUID] = useState(null);
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterValue, setFilterValue] = useState('all');
  const [filterOptions, setFilterOptions] = useState([]);
  const navigation = useNavigation();
  const { fontSize } = useFontSize();
  const { theme } = useTheme();
const [hasMediaPermission, requestPermission] = MediaLibrary.usePermissions();

useEffect(() => {
  if (!hasMediaPermission) {
    requestPermission();
  }
}, []);

const fetchContactName = async (creatorUID) => {
  try {
    console.log('🔍 Fetching contact for:', creatorUID); // ✅

    const connectionRef = doc(db, 'users', uid, 'connections', creatorUID);
    const connectionSnap = await getDoc(connectionRef);

    if (connectionSnap.exists()) {
      const name = connectionSnap.data().contactName || null;
      console.log('✅ Found contact name:', name); // ✅
      return name;
    } else {
      console.log('❌ No connection found for:', creatorUID); // ✅
    }
  } catch (err) {
    console.warn('⚠️ Error fetching contact name:', err);
  }
  return null;
};


  useEffect(() => {
    const fetchUID = async () => {
      const id = await getUID();
      setUID(id);
    };
    fetchUID();
  }, []);

  useEffect(() => {
    if (!uid) return;

    const fetchConnections = async () => {
      const subColRef = collection(db, 'users', uid, 'connections');
      const snapshot = await getDocs(subColRef);
      const connections = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          label: data.contactName,
          value: data.creatorUID,
        };
      });
      const allOption = [{ label: 'All', value: 'all' }];
      setFilterOptions(allOption.concat(connections));
    };

    fetchConnections();
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    const q = query(
      collection(db, 'prompts'),
      where('requesterUID', '==', uid),
      where('status', '==', 'answered')
    );

    const unsub = onSnapshot(q, (snapshot) => {
    const fetchMediaWithContactNames = async () => {
  const list = await Promise.all(
    snapshot.docs.map(async (docSnap) => {
      const data = docSnap.data();
      const contactName = await fetchContactName(data.creatorUID);
      return {
        id: docSnap.id,
        ...data,
        contactName, // ✅ add this
      };
    })
  );
  setMedia(list);
  setLoading(false);
};

fetchMediaWithContactNames();
    });

    return () => unsub();
  }, [uid]);

  const markViewed = async (promptID) => {
    try {
      await updateDoc(doc(db, 'prompts', promptID), { viewed: true });
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Failed to mark as viewed.' });
    }
  };

  const handleReaction = async (promptID, emoji) => {
    try {
      await updateDoc(doc(db, 'prompts', promptID), { reaction: emoji });
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Failed to save reaction.' });
    }
  };

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };

  const filteredMedia = media.filter((item) => {
    if (filterValue === 'all') return true;
    return item.creatorUID === filterValue;
  });

  const unviewed = filteredMedia.filter((item) => !item.viewed);
  const viewed = filteredMedia.filter((item) => item.viewed);
const downloadVideo = async (videoURL, fileName = 'memora_video.mp4') => {
  try {
    // Ask the user first in plain words
    const message = 'Memora needs permission to save this video to your camera roll. Is that okay?';
    const confirmed = await new Promise((resolve) => {
      Alert.alert(
        'Permission Needed',
        message,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Allow', onPress: () => resolve(true) },
        ],
        { cancelable: true }
      );
    });

    if (!confirmed) return;

    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Permission denied' });
      return;
    }

    const fileUri = FileSystem.documentDirectory + fileName;
    const downloaded = await FileSystem.downloadAsync(videoURL, fileUri);

    const asset = await MediaLibrary.createAssetAsync(downloaded.uri);
    await MediaLibrary.createAlbumAsync('Memora', asset, false);

    Toast.show({ type: 'success', text1: 'Saved to camera roll!' });
  } catch (err) {
    console.error('Download failed:', err);
    Toast.show({ type: 'error', text1: 'Download failed', text2: err.message });
  }
};


const renderItem = ({ item }) => (
  <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    <Text style={[FontStyles.semiBold, { color: theme.primary, fontSize: getFontSize() + 2, marginBottom: 6 }]}>
      {item.questionText}
    </Text>
    <Text style={[FontStyles.regular, { color: theme.textFaint, fontSize: getFontSize() - 2, marginBottom: 12 }]}>
      From: {item.contactName || 'Unknown'}
    </Text>

    <TouchableOpacity
      style={[styles.button, { backgroundColor: theme.primary }]}
      onPress={() => {
        markViewed(item.id);
        navigation.navigate('ViewVideo', {
          videoURL: item.responseVideoURL,
          promptID: item.id,
        });
      }}
    >
      <Text style={[FontStyles.medium, { color: theme.accent, fontSize: getFontSize() }]}>View Story</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.button, { backgroundColor: theme.primary, marginTop: 6 }]}
      onPress={() => downloadVideo(item.responseVideoURL, `memora_${item.id}.mp4`)}
    >
      <Text style={[FontStyles.medium, { color: theme.accent, fontSize: getFontSize() }]}>Download Video</Text>
    </TouchableOpacity>

    {item.reaction ? (
      <Text
        style={[
          FontStyles.italic,
          {
            fontSize: getFontSize() - 2,
            color: theme.textDark,
            textAlign: 'center',
            marginTop: 8,
          },
        ]}
      >
        You reacted: {item.reaction}
      </Text>
    ) : (
      <View style={styles.emojiRow}>
        {['❤️', '😊', '🙏', '🥹', '👍'].map((emoji) => (
          <TouchableOpacity
            key={emoji}
            onPress={() => handleReaction(item.id, emoji)}
            style={item.reaction === emoji ? styles.selectedEmoji : null}
          >
            <Text style={[styles.emoji, { lineHeight: 30 }]}>{emoji}</Text>
          </TouchableOpacity>
        ))}
      </View>
    )}
  </View>
);


return (
  <>
    <SafeAreaView
      style={{ marginTop: 5, backgroundColor: theme.background }}
      edges={['top']}
    />

    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <Text
        style={[
          FontStyles.semiBold,
          {
            fontSize: getFontSize() + 6,
            color: theme.primary,
            marginBottom: 16,
             marginLeft: 4,
          },
        ]}
      >
        View Stories
      </Text>

      {/* Filter Dropdown */}
      <DropDownPicker
        open={filterOpen}
        value={filterValue}
        items={filterOptions}
        setOpen={setFilterOpen}
        setValue={setFilterValue}
        setItems={setFilterOptions}
        placeholder="Filter by Creator"
        style={{ marginBottom: 16 }}
      />

      {/* Main Content */}
      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} />
      ) : filteredMedia.length === 0 ? (
        <Text
          style={[
            FontStyles.regular,
            {
              fontSize: getFontSize(),
              color: theme.textDark,
              textAlign: 'center',
              marginTop: 40,
            },
          ]}
        >
          No responses to show.
        </Text>
      ) : (
        <>
          {unviewed.length > 0 && (
            <Text
              style={[
                FontStyles.bold,
                {
                  color: theme.primary,
                  fontSize: getFontSize() + 2,
                  marginVertical: 12,
                },
              ]}
            >
              New Stories
            </Text>
          )}
          <FlatList
            data={unviewed}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 16 }}
          />

          {viewed.length > 0 && (
            <Text
              style={[
                FontStyles.bold,
                {
                  color: theme.primary,
                  fontSize: getFontSize() + 2,
                  marginVertical: 12,
                },
              ]}
            >
              Viewed
            </Text>
          )}
          <FlatList
            data={viewed}
            renderItem={renderItem}
            keyExtractor={(item) => item.id + '-viewed'}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        </>
      )}
    </View>
  </>
);


}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  card: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  button: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  emojiRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  emoji: { fontSize: 22, marginHorizontal: 6, lineHeight: 32, },
  selectedEmoji: { transform: [{ scale: 1.3 }] },
});
