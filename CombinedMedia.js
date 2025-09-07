

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  StyleSheet,
} from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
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

export default function CombinedMedia() {
  const [uid, setUID] = useState(null);
  const [receivedMedia, setReceivedMedia] = useState([]);
  const [sentMedia, setSentMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatorFilter, setCreatorFilter] = useState(null);
  const [creatorOptions, setCreatorOptions] = useState([]);
  const [requesterFilter, setRequesterFilter] = useState(null);
  const [requesterOptions, setRequesterOptions] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownOpen2, setDropdownOpen2] = useState(false);
  const navigation = useNavigation();
  const { fontSize } = useFontSize();
  const { theme } = useTheme();
const [hasMediaPermission, requestPermission] = MediaLibrary.usePermissions();

useEffect(() => {
  if (!hasMediaPermission) {
    requestPermission();
  }
}, []);

  const getFontSize = () => (fontSize === 'small' ? 14 : fontSize === 'large' ? 20 : 16);

  useEffect(() => {
    const fetchUID = async () => {
      const id = await getUID();
      setUID(id);
    };
    fetchUID();
  }, []);

  const fetchContactName = async (creatorUID) => {
    try {
      const ref = doc(db, 'users', uid, 'connections', creatorUID);
      const snap = await getDoc(ref);
      return snap.exists() ? snap.data().contactName || null : null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (!uid) return;

    const fetchAllData = async () => {
      setLoading(true);

      const creatorQ = query(
        collection(db, 'prompts'),
        where('requesterUID', '==', uid),
        where('status', '==', 'answered')
      );

      const unsub = onSnapshot(creatorQ, async (snapshot) => {
        const received = await Promise.all(
          snapshot.docs.map(async (docSnap) => {
            const data = docSnap.data();
            const contactName = await fetchContactName(data.creatorUID);
            return { id: docSnap.id, ...data, contactName };
          })
        );
        setReceivedMedia(received);

        const uidToName = {};
        received.forEach((item) => {
          if (item.creatorUID && item.contactName) {
            uidToName[item.creatorUID] = item.contactName;
          }
        });
        const creatorItems = Object.entries(uidToName).map(([uid, name]) => ({
          label: name,
          value: uid,
        }));
        setCreatorOptions([{ label: 'All', value: 'all' }, ...creatorItems]);

        setLoading(false);
      });

      const sentSnap = await getDocs(
        query(
          collection(db, 'prompts'),
          where('creatorUID', '==', uid),
          where('status', '==', 'answered')
        )
      );
     const sent = await Promise.all(
  sentSnap.docs.map(async (docSnap) => {
    const data = docSnap.data();
    let contactName = null;

    try {
      const ref = doc(db, 'users', uid, 'connections', data.requesterUID);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        contactName = snap.data().contactName || null;
      }
    } catch {
      // ignore error, leave contactName as null
    }

   return {
  id: docSnap.id,
  ...data,
  contactName,
  requesterUID: data.requesterUID, // <-- this fixes the filter
};

  })
);
setSentMedia(sent);
console.log('SENT MEDIA:', sent);

      const connSnap = await getDocs(collection(db, 'users', uid, 'connections'));
      const requesterItems = connSnap.docs
        .filter(doc => doc.data().requesterUID && doc.data().contactName)
        .map(doc => ({
          label: doc.data().contactName,
          value: doc.id,
        }));

      const uniqueMap = new Map();
      requesterItems.forEach(({ label, value }) => {
        if (!uniqueMap.has(value)) uniqueMap.set(value, label);
      });
      setRequesterOptions([...uniqueMap.entries()].map(([value, label]) => ({ label, value })));
    console.log('REQUESTER OPTIONS:', [...uniqueMap.entries()].map(([value, label]) => ({ label, value })));

    };

    fetchAllData();
  }, [uid]);

  const markViewed = async (promptID) => {
    try {
      await updateDoc(doc(db, 'prompts', promptID), { viewed: true });
      setReceivedMedia((prev) =>
        prev.map((item) => (item.id === promptID ? { ...item, viewed: true } : item))
      );
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to mark as viewed.' });
    }
  };

  const handleReaction = async (promptID, emoji) => {
    try {
      await updateDoc(doc(db, 'prompts', promptID), { reaction: emoji });
      setReceivedMedia((prev) =>
        prev.map((item) => (item.id === promptID ? { ...item, reaction: emoji } : item))
      );
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to save reaction.' });
    }
  };

  const filteredReceived = receivedMedia.filter((item) =>
    !creatorFilter || creatorFilter === 'all' ? true : item.creatorUID === creatorFilter
  );

  const filteredSent = !requesterFilter || requesterFilter === 'all'
    ? sentMedia
    : sentMedia.filter((item) => item.requesterUID === requesterFilter);

  const unviewed = filteredReceived.filter((item) => !item.viewed);
  const viewed = filteredReceived.filter((item) => item.viewed);

  const sections = [
    { title: 'Received Stories', data: [...unviewed, ...viewed] },
    { title: 'Created Stories', data: filteredSent },
  ];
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


return (
  <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
    <FlatList
      ListHeaderComponent={
    <View style={{ paddingHorizontal: 20, marginBottom: 0, position: 'relative', zIndex: 2000 }}>

          <Text
            style={[
              FontStyles.semiBold,
              {
                fontSize: getFontSize() + 4,
                color: theme.primary,
                marginBottom: 10,
              },
            ]}
          >
            View Stories
          </Text>

          <DropDownPicker
                open={dropdownOpen}
            value={creatorFilter}
            items={creatorOptions}
            setOpen={setDropdownOpen}
            setValue={setCreatorFilter}
            setItems={setCreatorOptions}
            placeholder="Filter by Story Teller"
            zIndex={5000}
            zIndexInverse={1000}
            style={{ marginBottom: 16 }}
            dropDownContainerStyle={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
            zIndex: 6000,
            }}
          />

          {loading && (
            <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 20 }} />
          )}
        </View>
      }
      data={sections}
      keyExtractor={(item, index) => item.title + '-' + index}
      renderItem={({ item }) => (
        <View style={styles.container}>
          {item.data.length > 0 && (
            <Text
              style={[
                FontStyles.bold,
                styles.sectionHeader,
                {
                  color: theme.primary,
                  marginTop: 0, // minimal spacing to pull closer
                },
              ]}
            >
              {item.title}
            </Text>
          )}

          {item.title === 'Created Stories' && (
            <DropDownPicker
              open={dropdownOpen2}
              value={requesterFilter}
              items={[{ label: 'All', value: 'all' }, ...requesterOptions]}
              setOpen={setDropdownOpen2}
              setValue={setRequesterFilter}
              setItems={setRequesterOptions}
              placeholder="Filter by Story Seeker"
              zIndex={1000}
              zIndexInverse={500}
              style={{ marginBottom: 16 }}
              dropDownContainerStyle={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
              }}
            />
          )}

          {item.data.map((entry) => (
            <View
              key={entry.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text
                style={[
                  FontStyles.semiBold,
                  { color: theme.primary, fontSize: getFontSize() + 2 },
                ]}
              >
                {entry.questionText}
              </Text>
              <Text
                style={[
                  FontStyles.regular,
                  { color: theme.textFaint, marginTop: 4 },
                ]}
              >
                From: {entry.contactName || entry.requesterName}
              </Text>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.primary }]}
                onPress={() => {
                  if (!entry.viewed) markViewed(entry.id);
                  navigation.navigate('ViewVideo', {
                    videoURL: entry.responseVideoURL,
                    promptID: entry.id,
                  });
                }}
              >
                <Text style={[FontStyles.medium, { color: theme.accent }]}>View Story</Text>
              </TouchableOpacity>

                <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.primary, marginTop: 6 }]}
                onPress={() => downloadVideo(entry.responseVideoURL, `memora_${entry.id}.mp4`)}
                >
                <Text style={[FontStyles.medium, { color: theme.accent }]}>Download Video</Text>
                </TouchableOpacity>

              {item.title === 'Received Stories' && !entry.reaction && (
                <View style={styles.emojiRow}>
                  {['❤️', '😊', '🙏', '🥹', '👍'].map((emoji) => (
                    <TouchableOpacity key={emoji} onPress={() => handleReaction(entry.id, emoji)}>
                      <Text style={styles.emoji}>{emoji}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {item.title === 'Created Stories' && entry.reaction && (
                <Text
                  style={[
                    FontStyles.regular,
                    styles.reaction,
                    { color: theme.textFaint },
                  ]}
                >
                  Story Seeker Reacted: {entry.reaction}
                </Text>
              )}

              {item.title === 'Received Stories' && entry.reaction && (
                <Text
                  style={[
                    FontStyles.regular,
                    styles.reaction,
                    { color: theme.textFaint },
                  ]}
                >
                  You Reacted: {entry.reaction}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
      contentContainerStyle={{ paddingBottom: 80, zIndex: 1, paddingHorizontal:0 }}
    />
  </SafeAreaView>
);


}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  card: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    zIndex: -2000,
    borderWidth: 1,
  },
  button: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  emojiRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  emoji: {
    fontSize: 22,
    marginHorizontal: 6,
  },
  sectionHeader: {
    fontSize: 20,
    marginTop: 10,
    marginBottom: 12,
  },
  reaction: {
    marginTop: 10,
    fontStyle: 'italic',
  },
});