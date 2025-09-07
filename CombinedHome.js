import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  collection,
  doc,
  getDoc,
  getDocs,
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
import { Modal, Pressable, TouchableWithoutFeedback } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function CombinedHome() {
  const [uid, setUID] = useState(null);
  const [inviteCode, setInviteCode] = useState('');
  const [prompts, setPrompts] = useState([]);
  const [loadingPrompts, setLoadingPrompts] = useState(true);
  const [recentConnections, setRecentConnections] = useState([]);
  const [mostRecentVideo, setMostRecentVideo] = useState(null);
  const [infoModalVisible, setInfoModalVisible] = useState(false);
const [modalVisible, setModalVisible] = useState(false);
const [selectedConnection, setSelectedConnection] = useState(null);
const [canSendPrompt, setCanSendPrompt] = useState(false);
const [connectionRoleChecked, setConnectionRoleChecked] = useState(false);

  const navigation = useNavigation();
  const { fontSize } = useFontSize();
  const { theme } = useTheme();

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };

const openConnectionModal = async (connection) => {
  try {
    const otherUserDoc = await getDoc(doc(db, 'users', connection.id)); // id is otherUID now
    const inviteCode = otherUserDoc.exists() ? otherUserDoc.data().inviteCode || 'N/A' : 'Unknown';
    const email = otherUserDoc.exists() ? otherUserDoc.data().email || 'Unavailable' : 'Unknown';

    setSelectedConnection({ ...connection, inviteCode, email });

    setModalVisible(true);
    setConnectionRoleChecked(false);

    const roles = otherUserDoc.data()?.roles || {};
    setCanSendPrompt(roles.isTeller === true);
    setConnectionRoleChecked(true);
  } catch (e) {
    console.error('Error opening connection modal:', e);
    Toast.show({ type: 'error', text1: 'Failed to load connection info.' });
  }
};



  useEffect(() => {
    const fetchUIDAndInviteCode = async () => {
      const resolvedUID = await getUID();
      setUID(resolvedUID);
      const userDoc = await getDoc(doc(db, 'users', resolvedUID));
      setInviteCode(userDoc.exists() ? userDoc.data().inviteCode || 'N/A' : 'Not found');
    };
    fetchUIDAndInviteCode();
  }, []);

  useEffect(() => {
    if (!uid) return;
    const connQuery = query(
      collection(db, 'users', uid, 'connections'),
      where('status', '==', 'accepted'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

const unsub = onSnapshot(connQuery, async (snapshot) => {
  const rawConnections = snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((c) => c.id !== uid);

  // Build records with otherUID + displayName
  const expanded = await Promise.all(
    rawConnections.map(async (c) => {
      const otherUID = c.creatorUID === uid ? c.requesterUID : c.creatorUID;
      const userDoc = await getDoc(doc(db, 'users', otherUID));
      const displayName = userDoc.exists()
        ? userDoc.data().fullName || c.contactName || 'Unknown'
        : c.contactName || 'Unknown';

      return {
        ...c,
        id: otherUID,                    // ✅ use otherUID as unique key
        otherUID,
        displayName,
        _createdAt: c.createdAt?.toMillis?.() ?? 0, // safe sortable number
      };
    })
  );

  // Dedupe by otherUID, keep the newest createdAt
  const latestByUser = new Map();
  for (const item of expanded) {
    const prev = latestByUser.get(item.otherUID);
    if (!prev || item._createdAt > prev._createdAt) {
      latestByUser.set(item.otherUID, item);
    }
  }

  // Sort newest → oldest and take 3
  const uniqueSorted = [...latestByUser.values()]
    .sort((a, b) => b._createdAt - a._createdAt)
    .slice(0, 3);

  setRecentConnections(uniqueSorted);
});


    return () => unsub();
  }, [uid]);

useEffect(() => {
  if (!uid) return;

  const fetchMostRecentVideo = async () => {
    try {
        
      // First: Get the most recent video the user RECEIVED
      const receivedQuery = query(
        collection(db, 'prompts'),
        where('requesterUID', '==', uid),
        where('status', '==', 'answered'),
        orderBy('answeredAt', 'desc'),
        limit(1)
      );

      const receivedSnap = await getDocs(receivedQuery);

      if (!receivedSnap.empty) {
        const receivedDoc = receivedSnap.docs[0];
        setMostRecentVideo({ id: receivedDoc.id, ...receivedDoc.data() });
        console.log('👀 Most recent video data:', mostRecentVideo);
        return; // ✅ Success, we're done
      }

      // Fallback: Try most recent SENT
      const sentQuery = query(
        collection(db, 'prompts'),
        where('creatorUID', '==', uid),
        where('answered', '==', true),
        orderBy('answeredAt', 'desc'),
        limit(1)
      );

      const sentSnap = await getDocs(sentQuery);

      if (!sentSnap.empty) {
        const sentDoc = sentSnap.docs[0];
        setMostRecentVideo({ id: sentDoc.id, ...sentDoc.data() });
      console.log('👀 Most recent video data:', mostRecentVideo);

    } else {
        setMostRecentVideo(null); // No video at all
      console.log('👀 Most recent video data:', mostRecentVideo);

    }
    } catch (err) {
      console.error('🔥 Failed to fetch most recent video:', err);
      setMostRecentVideo(null);
    }
  };

  fetchMostRecentVideo();
}, [uid]);




useEffect(() => {
  if (!uid) return;

const q = query(
  collection(db, 'prompts'),
  where('creatorUID', '==', uid),
  where('requesterUID', '!=', uid), // ⬅️ exclude ones I sent
  where('answered', '==', false),
  where('sent', '==', true),
  orderBy('requesterUID') // required for Firestore inequality
);


  const unsub = onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setPrompts(list);
      setLoadingPrompts(false);
    },
    (err) => {
      console.error('Prompt listener error:', err);
      setLoadingPrompts(false);
    }
  );

  return () => unsub();
}, [uid]);
const shareInviteCode = async (code) => {
  try {
    const result = await Share.share({
      message: `Join me on Memora! Use this invite code to connect with me and start sharing stories: ${code}`,
    });

    // Optional: Handle result.action if you want to track if they shared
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


  const renderPromptItem = ({ item }) => (
    <View style={[styles.promptCard, { backgroundColor: theme.surface, borderColor: theme.border, marginBottom: 16 }]}>
      <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.primary }]}>
        {item.questionText}
      </Text>
      <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 6 }]}>
        From: {item.requesterName || 'Unknown'}
      </Text>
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background, padding: 20 }}>
      <FlatList
        data={[{ key: 'header' }, { key: 'prompts' }, { key: 'connections' }, { key: 'recentVideo' }]}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => {
          switch (item.key) {
            case 'header':
              return (
               <View style={{ marginBottom: 24 }}>
<View style={{ marginBottom: 2 }}>
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.primary }]}>
      Your Invite Code
    </Text>
    <TouchableOpacity onPress={() => setInfoModalVisible(true)}>
      <Ionicons
        name="information-circle-outline"
        size={20}
        color={theme.primary}
        style={{ marginTop: 3 }}
      />
    </TouchableOpacity>
  </View>

</View>


        <TouchableOpacity
  style={[styles.codeBox, { backgroundColor: theme.primary, marginTop: 8 }]}
  onPress={() => shareInviteCode(inviteCode)}
>
  <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.accent }]}>
    {inviteCode}
  </Text>
</TouchableOpacity>

                </View>
              );
            case 'prompts':
              return (
                <View style={{ marginBottom: 24 }}>
                  <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.primary, marginBottom: 12 }]}>
                    Pending Video Requests
                  </Text>
                  {loadingPrompts ? (
                    <ActivityIndicator size="small" color={theme.primary} style={{ marginTop: 12 }} />
                  ) : prompts.length === 0 ? (
                    <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint }]}>
                      No pending prompts at the moment.
                    </Text>
                  ) : (
                    <FlatList
                      data={prompts}
                      renderItem={renderPromptItem}
                      keyExtractor={(item) => item.id}
                      scrollEnabled={false}
                    />
                  )}
                </View>
              );
            case 'connections':
              return (
                <View style={{ marginBottom: 24 }}>
                  <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.primary }]}>Recent Connections</Text>
                  {recentConnections.length === 0 ? (
                    <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 12 }]}>
                      No recent connections.
                    </Text>
                  ) : (
                    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 12 }}>
                      {recentConnections.map((item) => {
                        const initials = item.displayName
                          ? item.displayName.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase()
                          : '?';
                        return (
                        <TouchableOpacity key={item.id} onPress={() => openConnectionModal(item)}>
                            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: theme.primary, justifyContent: 'center', alignItems: 'center' }}>
                              <Text style={[FontStyles.semiBold, { color: theme.accent, fontSize: getFontSize() + 2 }]}>{initials}</Text>
                            </View>
                            <Text style={[FontStyles.regular, { fontSize: getFontSize() - 1, color: theme.textFaint, marginTop: 6, textAlign: 'center', maxWidth: 70 }]} numberOfLines={1}>
                              {item.displayName}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            case 'recentVideo':
              return (
                <View style={{ marginBottom: 24 }}>
                  <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.primary }]}>Most Recent Story</Text>
                  {mostRecentVideo ? (
                    <View style={[styles.promptCard, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
                      <Text style={[FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.primary }]}>
                        {mostRecentVideo.questionText}
                      </Text>
                      <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 6 }]}>
                        To: {mostRecentVideo.requesterName || 'Unknown'}
                      </Text>
                      <TouchableOpacity
                        style={[styles.respondButton, { backgroundColor: theme.primary, marginTop: 12 }]}
                        onPress={() =>
                          navigation.navigate('ViewVideo', {
                            videoURL: mostRecentVideo.videoURL || mostRecentVideo.responseVideoURL,
                            promptID: mostRecentVideo.id,
                          })
                        }
                      >
                        <Text style={[FontStyles.semiBold, { color: theme.accent }]}>View Story</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginTop: 12 }]}>
                      No recent stories yet.
                    </Text>
                  )}
                </View>
              );
            default:
              return null;
          }
        }}
      />
<Modal
  visible={infoModalVisible}
  transparent
  animationType="fade"
  onRequestClose={() => setInfoModalVisible(false)}
>
  <View style={styles.modalOverlay}>
    <Pressable style={styles.modalWrapper} onPress={() => setInfoModalVisible(false)}>
      {/* When user taps outside, this triggers modal close */}

      <TouchableWithoutFeedback>
        <View style={[styles.modalContainer, { backgroundColor: theme.surface }]}>
          <Text style={[styles.modalTitle, FontStyles.semiBold, { fontSize: getFontSize() + 2, color: theme.textDark }]}>
            Sharing Your Code
          </Text>
          
          <Text style={[styles.modalText, FontStyles.regular, { fontSize: getFontSize(), color: theme.textDark }]}>
            Use your invite code to connect with Story Seekers! 
          </Text>
            <Text style={[styles.modalText, FontStyles.regular, { fontSize: getFontSize(), color: theme.textDark }]}>
            Tap your invite code to share it via text, WhatsApp, and more!
          </Text>
        </View>

      </TouchableWithoutFeedback>

    </Pressable>
  </View>
</Modal>

<Modal
  visible={modalVisible}
  transparent
  animationType="slide"
  onRequestClose={() => setModalVisible(false)}
>
  <Pressable
    style={styles.modalOverlay}
    onPress={() => setModalVisible(false)}
  >
    <TouchableWithoutFeedback>
      <View
        style={[
          styles.modalContainer,
          { backgroundColor: theme.surface },
        ]}
      >
        <Text
          style={[
            styles.modalTitle,
            FontStyles.semiBold,
            {
              fontSize: getFontSize() + 2,
              color: theme.textDark,
            },
          ]}
        >
          {selectedConnection?.contactName}
        </Text>
     <Text
  style={[
    styles.modalText,
    FontStyles.regular,
    {
      fontSize: getFontSize(),
      color: theme.textDark,
    },
  ]}
>
  Email: {selectedConnection?.email || 'Unavailable'}
</Text>

<Text
  style={[
    styles.modalText,
    FontStyles.regular,
    {
      fontSize: getFontSize(),
      color: theme.textDark,
    },
  ]}
>
  Invite Code: {selectedConnection?.inviteCode}
</Text>


        {connectionRoleChecked ? (
          canSendPrompt ? (
            <Pressable
              style={[
                styles.sendPromptButton,
                { backgroundColor: theme.primary },
              ]}
              onPress={() => {
                setModalVisible(false);
                navigation.navigate('CombinedTabs', {
                  screen: 'CombinedPrompts',
                  params: {
                    prefillCreatorUID: selectedConnection?.id,
                    prefillCreatorName: selectedConnection?.contactName,
                  },
                });
              }}
            >
              <Text
                style={[
                  styles.sendPromptText,
                  FontStyles.bold,
                  { color: theme.accent },
                ]}
              >
                Send Prompt
              </Text>
            </Pressable>
          ) : (
            <Text
              style={[
                FontStyles.regular,
                {
                  fontSize: getFontSize(),
                  color: theme.textDark,
                  marginTop: 10,
                  textAlign: 'center',
                },
              ]}
            >
              You can’t send prompts to this person because they are only a Story Seeker.
            </Text>
          )
        ) : null}
      </View>
    </TouchableWithoutFeedback>
  </Pressable>
</Modal>


    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  codeBox: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  promptCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  respondButton: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
modalOverlay: {
  flex: 1,
  backgroundColor: 'rgba(0,0,0,0.5)',
},

modalWrapper: {
  flex: 1,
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
modalText: {
  textAlign: 'center',
  marginTop: 12,
  lineHeight: 22,
},
  modalContainer: {
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    width: '80%',
  },
  modalTitle: {
    marginBottom: 8,
    textAlign: 'center',
  },
  modalText: {
    marginBottom: 20,
    textAlign: 'center',
  },
    modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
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
