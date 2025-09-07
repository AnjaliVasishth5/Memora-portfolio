import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  collection,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import { getUID } from './UserSession';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import Toast from 'react-native-toast-message';
import { FontStyles } from './FontStyles';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doc, getDoc } from 'firebase/firestore';
import { AvatarColorsByTheme } from './Colors';


export default function CreatorConnections() {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
const [selectedConnection, setSelectedConnection] = useState(null);
const [modalVisible, setModalVisible] = useState(false);
const [canSendPrompt, setCanSendPrompt] = useState(false);
const [connectionRoleChecked, setConnectionRoleChecked] = useState(false);
  const { fontSize } = useFontSize();
const { theme, themeKey } = useTheme();

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };
const openConnectionModal = async (connection) => {
  try {
    const otherUserRef = doc(db, 'users', connection.requesterUID);
    const otherUserDoc = await getDoc(otherUserRef);

    if (!otherUserDoc.exists()) {
      Toast.show({
        type: 'error',
        text1: 'User Not Found',
        text2: 'Could not find user data.',
      });
      return;
    }

    const data = otherUserDoc.data();
    setSelectedConnection({
      requesterName: connection.requesterName,
      email: data.email || 'Unavailable',
      inviteCode: data.inviteCode || '',
      roles: data.roles || {},
    });
    setModalVisible(true);
  } catch (error) {
    console.error('Failed to fetch user info:', error);
    Toast.show({
      type: 'error',
      text1: 'Could not load user info.',
    });
  }
};


useEffect(() => {
  let unsubscribe;

  const fetchConnections = async () => {
    const uid = await getUID(); // ✅ await the UID
    if (!uid) return;

    const acceptedRef = query(
      collection(db, 'users', uid, 'connections'),
      where('status', '==', 'accepted')
    );

    unsubscribe = onSnapshot(
      acceptedRef,
      (snapshot) => {
        const accepted = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setConnections(accepted);
        setLoading(false);
      },
      (error) => {
        Toast.show({
          type: 'error',
          text1: 'Connection Error',
          text2: 'Failed to fetch connections.',
        });
        setLoading(false);
      }
    );
  };

  fetchConnections();

  return () => {
    if (unsubscribe) unsubscribe();
  };
}, []);


  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

const renderConnection = ({ item }) => (
  <ConnectionItem item={item} openConnectionModal={openConnectionModal} />
);



return (
  <>
    <SafeAreaView
      edges={['top']}
      style={{ marginTop: -5, backgroundColor: theme.background }}
    />
    <View style={[styles.container, { paddingTop: 20, backgroundColor: theme.background }]}>
      <Text
        style={[
          FontStyles.semiBold,
          styles.title,
          { fontSize: getFontSize() + 4, color: theme.primary },
        ]}
      >
        My Connections
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} />
      ) : connections.length === 0 ? (
        <Text
          style={[
            FontStyles.regular,
            styles.empty,
            { fontSize: getFontSize(), color: theme.textFaint },
          ]}
        >
          You have no accepted connections yet.
        </Text>
      ) : (
        <FlatList
          data={connections}
          renderItem={renderConnection}
          keyExtractor={(item) => item.id}
          numColumns={3}
          contentContainerStyle={styles.grid}
        />
      )}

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
      <View style={[styles.modalContainer, { backgroundColor: theme.surface }]}>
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
          {selectedConnection?.requesterName}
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
          Email: {selectedConnection?.email || '—'}
        </Text>
        {selectedConnection?.roles?.isTeller ? (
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
        ) : (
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
            This person is only a Story Seeker and does not have an invite code.
          </Text>
        )}
      </View>
    </TouchableWithoutFeedback>
  </Pressable>
</Modal>



      <Toast />
    </View>
  </>
);

}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { marginBottom: 16 },
  empty: { textAlign: 'center', marginTop: 40 },
  grid: { gap: 12 },
  connectionItem: {
    flex: 1 / 3,
    alignItems: 'center',
    marginVertical: 12,
  },
gradientRing: {
  width: 68,
  height: 68,
  borderRadius: 34,
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20, // Increase this to make the ring thicker (e.g., 6, 8, 10)

},

innerRing: {
  width: 62,
  height: 62,
  borderRadius: 31,
  backgroundColor: '#fff', // or theme.background for softer look
  alignItems: 'center',
  justifyContent: 'center',
},

avatar: {
  width: 60, // avatar size inside
  height: 60,
  borderRadius: 30,
  justifyContent: 'center',
  alignItems: 'center',
  marginBottom: 0, // REMOVE marginBottom to keep it vertically centered
},

  avatarText: {
    color: '#fff',
    fontSize: 18,
  },
  contactName: {
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    padding: 24,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    width: 250,
  },
  modalText: {
    fontSize: 18,
    marginBottom: 16,
    textAlign: 'center',
  },
  closeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  closeButtonText: {
    fontSize: 16,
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
  textAlign: 'center',
  marginBottom: 12,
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
function ConnectionItem({ item, openConnectionModal }) {
  const { theme, themeKey } = useTheme();
  const { fontSize } = useFontSize();
  const [avatarColor, setAvatarColor] = useState(theme.primary);

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', item.requesterUID));
        if (userDoc.exists()) {
          const roles = userDoc.data().roles || {};
          const isSeeker = roles.isSeeker === true;
          const isTeller = roles.isTeller === true;

          let accountType = 'seeker';
          if (isSeeker && isTeller) accountType = 'both';
          else if (isTeller) accountType = 'teller';

          setAvatarColor(
            AvatarColorsByTheme[themeKey]?.[accountType] || theme.primary
          );
        }
      } catch (err) {
        console.error('Error loading roles:', err);
      }
    };

    fetchRoles();
  }, [themeKey]);

  return (
    <View style={styles.connectionItem}>
      <Pressable onPress={() => openConnectionModal(item)}>
        <LinearGradient
          colors={theme.gradient}
          style={styles.gradientRing}
        >
          <View style={[styles.innerRing, { backgroundColor: theme.background }]}>
            <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
              <Text style={[FontStyles.semiBold, styles.avatarText]}>
                {getInitials(item.requesterName)}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </Pressable>
      <Text
        style={[
          FontStyles.semiBold,
          styles.contactName,
          { fontSize: getFontSize(), color: theme.textDark },
        ]}
        numberOfLines={1}
      >
        {item.requesterName}
      </Text>
    </View>
  );
}

