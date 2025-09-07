import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Pressable,
  Dimensions,
} from 'react-native';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';
import Toast from 'react-native-toast-message';
import * as Clipboard from 'expo-clipboard';

import { db } from './firebase';
import { getUID } from './UserSession';
import { useNavigation } from '@react-navigation/native';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { FontStyles } from './FontStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Share } from 'react-native';

export default function CreatorHome() {
  const [uid, setUIDState] = useState(null);
  const [inviteCode, setInviteCode] = useState('');
  const [prompts, setPrompts] = useState([]);
  const [loadingPrompts, setLoadingPrompts] = useState(true);
  const [recentConnections, setRecentConnections] = useState([]);
  const [mostRecentVideo, setMostRecentVideo] = useState(null);
  const navigation = useNavigation();
  const { fontSize } = useFontSize();
  const { theme } = useTheme();
  const [selectedName, setSelectedName] = useState(null);
  
  const [selectedConnection, setSelectedConnection] = useState(null);

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };
  const openConnectionModal = async (connection) => {
  try {
    const otherUserRef = doc(db, 'users', connection.requesterUID);
    const otherUserDoc = await getDoc(otherUserRef);

    const inviteCode = otherUserDoc.exists() ? otherUserDoc.data().inviteCode || 'N/A' : 'Unknown';
    const email = otherUserDoc.exists() ? otherUserDoc.data().email || 'Unavailable' : 'Unknown';

    setSelectedConnection({
      ...connection,
      inviteCode,
      email,
    });
  } catch (error) {
    console.error('Failed to fetch user info:', error);
    Toast.show({
      type: 'error',
      text1: 'Could not load user info.',
    });
  }
};


const shareInviteCode = async (code) => {
  try {
    const result = await Share.share({
      message: `Join me on Memora! Use this invite code to connect with me and start sharing stories: ${code}`,
    });

    if (result.action === Share.sharedAction) {
      if (result.activityType) {
        console.log('Shared via', result.activityType);
      } else {
        console.log('Shared successfully');
      }
    } else if (result.action === Share.dismissedAction) {
      console.log('Share dismissed');
    }
  } catch (error) {
    console.error('Error sharing invite code:', error);
    Toast.show({
      type: 'error',
      text1: 'Could not share invite code.',
    });
  }
};


  useEffect(() => {
    const fetchUID = async () => {
      const currentUID = await getUID();
      if (currentUID) setUIDState(currentUID);
    };
    fetchUID();
  }, []);

  useEffect(() => {
    const init = async () => {
      const resolvedUID = await getUID();
      if (!resolvedUID) return;
      setUIDState(resolvedUID);

      try {
        const userDoc = await getDoc(doc(db, 'users', resolvedUID));
        if (userDoc.exists()) {
          setInviteCode(userDoc.data().inviteCode || 'N/A');
        } else {
          setInviteCode('Not found');
        }
      } catch (error) {
        console.error('Error fetching invite code:', error);
        setInviteCode('Error');
      }

      const connQuery = query(
        collection(db, 'users', resolvedUID, 'connections'),
        where('status', '==', 'accepted'),
        orderBy('createdAt', 'desc'),
        limit(3)
      );

      onSnapshot(connQuery, (snapshot) => {
        const fetched = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setRecentConnections(fetched);
      });
    };
    init();
  }, []);

  useEffect(() => {
    const fetchRecentVideo = async () => {
      const resolvedUID = await getUID();
      if (!resolvedUID) return;

      const q = query(
        collection(db, 'prompts'),
        where('creatorUID', '==', resolvedUID),
        where('status', '==', 'answered'),
        orderBy('answeredAt', 'desc'),
        limit(1)
      );

      onSnapshot(q, (snapshot) => {
        const fetched = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setMostRecentVideo(fetched.length > 0 ? fetched[0] : null);
      });
    };
    fetchRecentVideo();
  }, []);

  useEffect(() => {
    let unsubscribe;
    const fetchAndListen = async () => {
      const resolvedUID = await getUID();
      if (!resolvedUID) return;

      const q = query(
        collection(db, 'prompts'),
        where('creatorUID', '==', resolvedUID),
        where('answered', '==', false),
        where('sent', '==', true),
        orderBy('sentAt', 'desc')
      );

      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const promptList = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          setPrompts(promptList);
          setLoadingPrompts(false);
        },
        (error) => {
          console.error('Error listening to prompts:', error);
          setLoadingPrompts(false);
        }
      );
    };
    fetchAndListen();
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const renderPromptItem = ({ item }) => (
    <View style={[styles.promptCard, { backgroundColor: theme.surface, borderColor: theme.border, marginBottom: 16 }]}>
      <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.primary }]}>
        {item.questionText}
      </Text>
      <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 6 }]}>From: {item.requesterName || 'Unknown'}</Text>
      <TouchableOpacity
        style={[styles.respondButton, { backgroundColor: theme.primary, marginTop: 12 }]}
        onPress={() =>
          navigation.navigate('RecordResponse', {
            promptID: item.id,
            questionText: item.questionText,
            category: item.category,
            creatorUID: item.creatorUID,
            requesterUID: item.requesterUID,
            requesterName: item.requesterName,
            creatorName: item.creatorName,
          })
        }
      >
        <Text style={[FontStyles.semiBold, { color: theme.accent }]}>Record Response</Text>
      </TouchableOpacity>
    </View>
  );
  

const listSections = [
  {
    key: 'header',
    render: () => (
      <View style={{ marginBottom: 24 }}>
        <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.primary }]}>Your Invite Code</Text>
          <TouchableOpacity
      style={[styles.codeBox, { backgroundColor: theme.primary, marginTop: 8 }]}
      onPress={() => shareInviteCode(inviteCode)}
    >
      <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.accent }]}>
        {inviteCode}
      </Text>
    </TouchableOpacity>

      </View>
    ),
  },
  {
    key: 'prompts',
    render: () => (
      <View style={{ marginBottom: 24 }}>
        <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.primary, marginBottom: 12 }]}>Pending Video Requests</Text>
        {loadingPrompts ? (
          <ActivityIndicator size="small" color={theme.primary} style={{ marginTop: 12 }} />
        ) : prompts.length === 0 ? (
          <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 12 }]}>No pending prompts at the moment.</Text>
        ) : (
          <FlatList
            data={prompts}
            renderItem={renderPromptItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        )}
      </View>
    ),
  },
  {
    key: 'connections',
    render: () => (
      <View style={{ marginBottom: 24 }}>
        <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.primary }]}>Recent Connections</Text>
        {recentConnections.length === 0 ? (
          <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 12 }]}>No recent connections.</Text>
        ) : (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 12 }}>
            {recentConnections.map((item) => {
              const initials = item.requesterName
                ? item.requesterName.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase()
                : '?';
              return (
                <TouchableOpacity
  key={item.id}
  onPress={() => openConnectionModal(item)}
  style={{ alignItems: 'center' }}
>

                  <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: theme.primary, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={[FontStyles.semiBold, { color: theme.accent, fontSize: getFontSize() + 2 }]}>{initials}</Text>
                  </View>
                  <Text style={[FontStyles.regular, { fontSize: getFontSize() - 1, color: theme.textFaint, marginTop: 6, textAlign: 'center', maxWidth: 70 }]} numberOfLines={1}>{item.requesterName}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    ),
  },
  {
    key: 'recentVideo',
    render: () => (
      <View style={{ marginBottom: 24 }}>
        <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.primary }]}>Most Recent Story</Text>
        {mostRecentVideo ? (
          <View style={[styles.promptCard, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
            <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.primary }]}>{mostRecentVideo.questionText}</Text>
            <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 6 }]}>To: {mostRecentVideo.requesterName || 'Unknown'}</Text>
            <TouchableOpacity
              style={[styles.respondButton, { backgroundColor: theme.primary, marginTop: 12 }]}
              onPress={() => navigation.navigate('ViewVideo', { videoURL: mostRecentVideo.responseVideoURL, promptID: mostRecentVideo.id })}
            >
              <Text style={[FontStyles.semiBold, { color: theme.accent }]}>View Story</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 12 }]}>No recent stories yet.</Text>
        )}
      </View>
    ),
  },
];


return (
    <View style={{ flex: 1 }}>
    <SafeAreaView
      style={{ marginTop: -5, backgroundColor: theme.background }}
      edges={['top']}
    />

    {/* Modal sits outside FlatList so it doesn't get messed up with scroll rendering */}
<Modal
  visible={!!selectedConnection}
  transparent
  animationType="fade"
  onRequestClose={() => setSelectedConnection(null)}
>
  <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.4)', justifyContent: 'center', alignItems: 'center' }}>
    <View
      style={{
        padding: 24,
        borderRadius: 10,
        backgroundColor: theme.surface,
        borderWidth: 1,
        borderColor: theme.border,
        alignItems: 'center',
        width: 280,
      }}
    >
      <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, marginBottom: 12, color: theme.textDark, textAlign: 'center' }]}>
        {selectedConnection?.requesterName || 'Unknown'}
      </Text>

      <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, textAlign: 'center', marginBottom: 8 }]}>
        {selectedConnection?.email || 'No email available'}
      </Text>

      {selectedConnection?.inviteCode ? (
        <>
          <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.textDark, marginTop: 8 }]}>Invite Code</Text>
          <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginBottom: 8 }]}>
            {selectedConnection.inviteCode}
          </Text>
        </>
      ) : (
        <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 8, textAlign: 'center' }]}>
          This user is only a Story Seeker, so they don’t have an invite code.
        </Text>
      )}

      <Pressable
        onPress={() => setSelectedConnection(null)}
        style={{
          paddingVertical: 8,
          paddingHorizontal: 16,
          borderRadius: 6,
          backgroundColor: theme.primary,
          marginTop: 20,
        }}
      >
        <Text style={[FontStyles.semiBold, { color: theme.accent }]}>Close</Text>
      </Pressable>
    </View>
  </View>
</Modal>


    {/* FlatList that renders your screen */}
    <FlatList
      data={listSections}
      keyExtractor={(item) => item.key}
      renderItem={({ item }) => item.render()}
      contentContainerStyle={{
        flexGrow: 1,
        padding: 20,
        paddingBottom: 40,
        backgroundColor: theme.background,
      }}
      keyboardShouldPersistTaps="handled"
    />
      <Toast />
  </View>
  );



}


const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  sectionTitle: { marginTop: 16, marginBottom: 6 },
  codeBox: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: { textAlign: 'center', marginVertical: 12 },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  buttons: {
    flexDirection: 'row',
    gap: 16,
  },
  promptCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
  },
  respondButton: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    padding: 24,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalOverlay: {
  flex: 1,
  backgroundColor: 'rgba(0,0,0,0.5)',
  justifyContent: 'center',
  alignItems: 'center',
},
modalContainer: {
  width: '80%',
  maxWidth: 360,
  padding: 24,
  borderRadius: 12,
  alignItems: 'center',
  backgroundColor: '#fff',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.2,
  shadowRadius: 4,
  elevation: 5,
},
modalTitle: {
  marginBottom: 8,
  textAlign: 'center',
},
modalText: {
  marginBottom: 12,
  textAlign: 'center',
  lineHeight: 22,
},
sendPromptButton: {
  marginTop: 10,
  paddingVertical: 10,
  paddingHorizontal: 20,
  borderRadius: 20,
  alignItems: 'center',
},
sendPromptText: {
  fontSize: 16,
},

});
