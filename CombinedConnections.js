import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  getDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { getUID } from './UserSession';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { FontStyles } from './FontStyles';
import { LinearGradient } from 'expo-linear-gradient';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from 'react-native';
import { updateDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { AvatarColorsByTheme } from './Colors';
import { useThemeKey } from './ThemeContext';

export default function CombinedConnections() {
  const navigation = useNavigation();
  const [connections, setConnections] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [resolvedUID, setResolvedUID] = useState(null);
  const [canSendPrompt, setCanSendPrompt] = useState(false);
  const [connectionRoleChecked, setConnectionRoleChecked] = useState(false);

  const { fontSize } = useFontSize();
const { theme, themeKey } = useTheme();

  const getFontSize = () =>
    fontSize === 'small' ? 14 : fontSize === 'large' ? 20 : 16;

  useEffect(() => {
    const fetchConnections = async () => {
      const uid = await getUID();
      setResolvedUID(uid);
      if (!uid) return;

      const q = query(
        collection(db, 'users', uid, 'connections'),
        where('status', '==', 'accepted')
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const fetched = snapshot.docs
            .map((doc) => ({ id: doc.id, ...doc.data() }))
            .filter((conn) => conn.id !== uid); // ✅ Exclude self
          setConnections(fetched);
        },
        (error) => {
          console.error('Error loading connections:', error);
          Toast.show({ type: 'error', text1: 'Failed to load connections.' });
        }
      );

      return () => unsubscribe();
    };

    fetchConnections();
  }, []);

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const checkIfCanSendPrompt = async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const roles = userDoc.data()?.roles || {};
        setCanSendPrompt(roles.isTeller === true);
      } else {
        setCanSendPrompt(false);
      }
    } catch (error) {
      console.error('Error checking user role:', error);
      setCanSendPrompt(false);
    } finally {
      setConnectionRoleChecked(true);
    }
  };
const handleEditContactName = (connection) => {
  Alert.prompt(
    'Edit Contact Name',
    `Current name: ${connection.contactName}`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: async (newName) => {
          if (!newName?.trim()) return;
          try {
            const uid = await getUID();
            const ref = doc(db, 'users', uid, 'connections', connection.id);
            await updateDoc(ref, { contactName: newName.trim() });
            Toast.show({ type: 'success', text1: 'Name updated!' });
          } catch (err) {
            console.error('Update failed:', err);
            Toast.show({ type: 'error', text1: 'Failed to update name.' });
          }
        },
      },
    ],
    'plain-text',
    connection.contactName
  );
};

const openModal = async (connection) => {
  setModalVisible(true);
  setConnectionRoleChecked(false);

  try {
    const uid = await getUID();

    // Determine the other user's UID
    const otherUID =
      connection.creatorUID === uid ? connection.requesterUID : connection.creatorUID;

    // Fetch their full user doc
    const otherUserDoc = await getDoc(doc(db, 'users', otherUID));
    const otherInviteCode = otherUserDoc.exists() ? otherUserDoc.data().inviteCode || 'N/A' : 'Unknown';

    // Build the full selected connection object with invite code from Firestore
    setSelectedConnection({
      ...connection,
      id: otherUID,
      inviteCode: otherUserDoc.data().inviteCode || 'N/A',
      email: otherUserDoc.data().email || 'Unavailable',

    });

    await checkIfCanSendPrompt(otherUID);
  } catch (err) {
    console.error('Failed to load connection details:', err);
    Toast.show({ type: 'error', text1: 'Failed to load user info.' });
  }
};


const renderConnection = ({ item }) => (
  <ConnectionItem item={item} openModal={openModal} />
);


  return (
    <>
      <SafeAreaView
        style={{ marginTop: -5, backgroundColor: theme.background }}
        edges={['top']}
      />
      <View style={[styles.container, { backgroundColor: theme.background }]}>
 <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
  <Text
    style={[
      styles.title,
      FontStyles.bold,
      {
        fontSize: getFontSize() + 8,
        color: theme.primary,
        marginRight: 6,
      },
    ]}
  >
    My Connections
  </Text>
  <TouchableOpacity
    onPress={() => {
      Alert.alert(
        'Tip',
        'Short-press on a connection to send prompts,',
        'Long-press on a connection to rename it.'
      );
    }}
  >
    <Ionicons
  name="information-circle-outline"
  size={20}
  color={theme.primary}
  style={{ marginTop: -10 }}
/>

  </TouchableOpacity>
</View>


        {connections.length === 0 ? (
          <View style={styles.emptyState}>
            <Text
              style={[
                styles.emptyText,
                FontStyles.regular,
                {
                  fontSize: getFontSize(),
                  color: theme.textDark,
                },
              ]}
            >
              You haven’t added any connections yet.
            </Text>
          </View>
        ) : (
          <FlatList
            data={connections}
            renderItem={renderConnection}
            keyExtractor={(item) => item.id}
            numColumns={3}
            contentContainerStyle={styles.grid}
          />
        )}

        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={() => navigation.navigate('NewConnection')}
        >
          <Text
            style={[
              styles.addButtonText,
              FontStyles.bold,
              {
                fontSize: getFontSize(),
                color: theme.accent,
              },
            ]}
          >
            New Connection
          </Text>
        </TouchableOpacity>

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
                  Invite Code: {selectedConnection?.inviteCode}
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
                Email: {selectedConnection?.email}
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
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { marginBottom: 16 },
  grid: {
  justifyContent: 'center',
  paddingBottom: 40,
},

    connectionItem: {
    flex: 1,
    alignItems: 'center',
    marginVertical: 12,
    marginHorizontal: 6, // optional spacing between columns
    maxWidth: '33.33%', // ensures 3 per row, responsive
    },

  gradientRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  innerRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
  },
  contactName: {
    textAlign: 'center',
    maxWidth: 80,
  },
  addButton: {
    marginTop: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonText: {},
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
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
function ConnectionItem({ item, openModal }) {
  const navigation = useNavigation();
  const { theme, themeKey } = useTheme();
  const { fontSize } = useFontSize();

  const [accountType, setAccountType] = useState('seeker');
  const [avatarColor, setAvatarColor] = useState(theme.primary);

  const getFontSize = () =>
    fontSize === 'small' ? 14 : fontSize === 'large' ? 20 : 16;

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

 useEffect(() => {
  const fetchRole = async () => {
    try {
      const currentUID = await getUID();
      const otherUID =
        item.creatorUID === currentUID ? item.requesterUID : item.creatorUID;

      const userDoc = await getDoc(doc(db, 'users', otherUID));
      if (userDoc.exists()) {
        const roles = userDoc.data().roles || {};
        const isSeeker = roles.isSeeker === true;
        const isTeller = roles.isTeller === true;

        let roleLabel = 'seeker';
        if (isSeeker && isTeller) roleLabel = 'both';
        else if (isTeller) roleLabel = 'teller';

        setAccountType(roleLabel);
        setAvatarColor(AvatarColorsByTheme[themeKey]?.[roleLabel] || theme.primary);
      }
    } catch (err) {
      console.error('⚠️ Error loading user roles for avatar:', err);
    }
  };

  fetchRole();
}, [themeKey]); // ✅ triggers re-run when theme changes


  return (
    <TouchableOpacity
      style={styles.connectionItem}
      onPress={() => openModal(item)}
      onLongPress={() =>
        navigation.navigate('EditContact', {
          connectionID: item.id,
          currentName: item.contactName,
        })
      }
    >
      <LinearGradient colors={theme.gradient} style={styles.gradientRing}>
        <View style={styles.innerRing}>
          <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
            <Text
              style={[
                styles.avatarText,
                FontStyles.semiBold,
                { fontSize: getFontSize() + 2 },
              ]}
            >
              {getInitials(item.contactName)}
            </Text>
          </View>
        </View>
      </LinearGradient>
      <Text
        style={[
          styles.contactName,
          FontStyles.medium,
          {
            fontSize: getFontSize(),
            color: theme.textDark,
          },
        ]}
        numberOfLines={1}
      >
        {item.contactName}
      </Text>
    </TouchableOpacity>
  );
}

