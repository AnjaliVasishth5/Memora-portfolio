import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import {
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { db } from './firebase';
import { getUID } from './UserSession';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from './ThemeContext';
import { useFontSize } from './FontSizeContext';
import { FontStyles } from './FontStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import Toast from 'react-native-toast-message'; // optional but highly recommended
import { Alert } from 'react-native';

export default function CreatorMedia() {
  const [media, setMedia] = useState([]);
  const [filteredMedia, setFilteredMedia] = useState([]);
  const [requesterOptions, setRequesterOptions] = useState([]);
  const [selectedRequester, setSelectedRequester] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uid, setUID] = useState(null);
  const navigation = useNavigation();
  const screenHeight = Dimensions.get('window').height;
  const { theme } = useTheme();
  const { fontSize } = useFontSize();

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };
const [hasMediaPermission, requestPermission] = MediaLibrary.usePermissions();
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


useEffect(() => {
  if (!hasMediaPermission) {
    requestPermission();
  }
}, []);

  useEffect(() => {
    const fetchUID = async () => {
      const currentUID = await getUID();
      setUID(currentUID);
    };
    fetchUID();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;

      const fetchData = async () => {
        setLoading(true);
        try {
          const promptSnap = await getDocs(
            query(
              collection(db, 'prompts'),
              where('creatorUID', '==', uid),
              where('status', '==', 'answered')
            )
          );
          const promptList = promptSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          setMedia(promptList);
          setFilteredMedia(promptList);

          const connSnap = await getDocs(collection(db, 'users', uid, 'connections'));
          const requesterNames = connSnap.docs.map(doc => doc.data().requesterName);
          const uniqueNames = Array.from(
            new Set(requesterNames.filter(name => typeof name === 'string' && name.trim()))
          );
          const dropdownItems = uniqueNames.map(name => ({ label: name, value: name }));
          setRequesterOptions(dropdownItems);
        } catch (error) {
          console.error('❌ Error fetching creator media or connections:', error);
        } finally {
          setLoading(false);
        }
      };

      fetchData();
    }, [uid])
  );

  useEffect(() => {
    if (!selectedRequester) {
      setFilteredMedia(media);
    } else {
      setFilteredMedia(media.filter((item) => item.requesterName === selectedRequester));
    }
  }, [selectedRequester, media]);

const renderItem = ({ item }) => (
  <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    <Text style={[FontStyles.semiBold, { color: theme.primary, fontSize: getFontSize() + 2 }]}>
      {item.questionText}
    </Text>
    <Text style={[FontStyles.regular, { color: theme.textFaint, fontSize: getFontSize() - 1, marginTop: 6 }]}>
      From: {item.requesterName || 'Unknown'}
    </Text>

    <TouchableOpacity
      style={[styles.button, { backgroundColor: theme.primary }]}
      onPress={() =>
        navigation.navigate('ViewVideo', {
          videoURL: item.responseVideoURL,
          promptID: item.id,
        })
      }
    >
      <Text style={[FontStyles.semiBold, { color: theme.accent }]}>View Story</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.button, { backgroundColor: theme.primary, marginTop: 8 }]}
      onPress={() => downloadVideo(item.responseVideoURL, `memora_${item.id}.mp4`)}
    >
      <Text style={[FontStyles.semiBold, { color: theme.accent }]}>Download Video</Text>
    </TouchableOpacity>

    {item.reaction && (
      <Text style={[FontStyles.regular, styles.reaction, { color: theme.textFaint }]}>
        Story Seeker Reacted: {item.reaction}
      </Text>
    )}
  </View>
);



return (
  <>
    <SafeAreaView
      edges={['top']}
      style={{ marginTop: -5, backgroundColor: theme.background }}
    />
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text
        style={[
          FontStyles.semiBold,
          styles.title,
          { color: theme.primary, fontSize: getFontSize() + 4 },
        ]}
      >
        Your Stories
      </Text>

      <View style={{ zIndex: 1000 }}>
        <DropDownPicker
          open={dropdownOpen}
          value={selectedRequester}
          items={[{ label: 'All', value: null }, ...requesterOptions]}
          setOpen={setDropdownOpen}
          setValue={setSelectedRequester}
          setItems={setRequesterOptions}
          placeholder="Filter by Story Seeker"
          style={{ marginBottom: 12, borderColor: theme.border }}
          dropDownContainerStyle={{ marginBottom: 12, borderColor: theme.border }}
          textStyle={{ color: theme.textDark, fontFamily: 'Quicksand_400Regular' }}
          placeholderStyle={{ color: theme.textFaint, fontFamily: 'Quicksand_400Regular' }}
          listItemLabelStyle={{ color: theme.textDark, fontFamily: 'Quicksand_400Regular' }}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} />
      ) : filteredMedia.length === 0 ? (
        <Text
          style={[
            FontStyles.regular,
            styles.empty,
            { color: theme.textFaint, fontSize: getFontSize() },
          ]}
        >
          No responses to show.
        </Text>
      ) : (
        <FlatList
          data={filteredMedia}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 20, zIndex: 0 }}
        />
      )}
    </View>
  </>
);

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    marginBottom: 16,
  },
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
    marginTop: 12,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
  reaction: {
    marginTop: 10,
    fontStyle: 'italic',
  },
});
