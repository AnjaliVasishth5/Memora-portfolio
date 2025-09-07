import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Modal,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { db } from './firebase';
import {
  collection,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { getUID } from './UserSession';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { FontStyles } from './FontStyles';
import Toast from 'react-native-toast-message';
import { useRoute } from '@react-navigation/native';
import { TouchableWithoutFeedback } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doc, getDoc } from 'firebase/firestore';
import { AvatarColorsByTheme } from './Colors';


export default function RequesterHome() {
  const navigation = useNavigation();
  const [connections, setConnections] = useState([]);
  const [recentConnections, setRecentConnections] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState(null);
  const { fontSize } = useFontSize();
const { theme, themeKey } = useTheme();

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };


  useEffect(() => {
    let unsubscribe;

    const fetchConnections = async () => {
      const resolvedUID = await getUID();
      if (!resolvedUID) {
        console.warn('UID is null in RequesterHome');
        return;
      }

      const q = query(
        collection(db, 'users', resolvedUID, 'connections'),
        where('status', '==', 'accepted')
      );

      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const fetched = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setConnections(fetched);
          setRecentConnections(fetched.slice(0, 3));
        },
        (error) => {
          console.error('Error listening to connections:', error);
          Toast.show({ type: 'error', text1: 'Failed to load connections.' });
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
const handleOpenModal = async (item) => {
  try {
    const userDocRef = doc(db, 'users', item.creatorUID);
    const snapshot = await getDoc(userDocRef);

    if (snapshot.exists()) {
      const data = snapshot.data();
      setSelectedConnection({
        ...item,
        email: data.email || '',
        inviteCode: data.inviteCode || '',
        roles: data.roles || {},
      });
      setModalVisible(true);
    } else {
      Toast.show({
        type: 'error',
        text1: 'User not found',
        text2: 'Could not load user data.',
      });
    }
  } catch (error) {
    console.error('Error fetching user data:', error);
    Toast.show({
      type: 'error',
      text1: 'Error loading info',
    });
  }
};

const renderConnection = ({ item }) => (
  <ConnectionItem item={item} openModal={handleOpenModal} />
);


return (
  <>
    <SafeAreaView
      style={{ marginTop: -5, backgroundColor: theme.background }}
      edges={['top']}
    />

    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Recent Connections Section */}
      {connections.length > 0 && (
        <View style={{ marginBottom: 20 }}>
          <Text
            style={[
              styles.title,
              FontStyles.bold,
              {
                fontSize: getFontSize() + 6,
                color: theme.primary,
                marginBottom: 8,
              },
            ]}
          >
            Recent Connections
          </Text>
          <FlatList
            key="recent"
            data={[...connections]
              .sort((a, b) => {
                const aTime = a.createdAt?.toDate?.() ?? new Date(a.createdAt);
                const bTime = b.createdAt?.toDate?.() ?? new Date(b.createdAt);
                return bTime - aTime;
              })
              .slice(0, 3)}
            renderItem={renderConnection}
            keyExtractor={(item) => item.id}
            numColumns={3}
            contentContainerStyle={styles.grid}
          />
        </View>
      )}

      {/* My Connections Section */}
      <Text
        style={[
          styles.title,
          FontStyles.bold,
          {
            fontSize: getFontSize() + 8,
            color: theme.primary,
            marginBottom: 8,
          },
        ]}
      >
        My Connections
      </Text>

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

      {/* Add Button */}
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

      {/* Modal */}
    <Modal
  visible={modalVisible}
  transparent
  animationType="fade"
  onRequestClose={() => setModalVisible(false)}
>
  <Pressable
    style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'center',
      alignItems: 'center',
    }}
    onPress={() => setModalVisible(false)}
  >
    <TouchableWithoutFeedback>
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
        <Text
          style={[
            FontStyles.semiBold,
            {
              fontSize: getFontSize() + 2,
              color: theme.textDark,
              marginBottom: 12,
              textAlign: 'center',
            },
          ]}
        >
          {selectedConnection?.contactName}
        </Text>

        <Text
          style={[
            FontStyles.regular,
            {
              fontSize: getFontSize(),
              color: theme.textFaint,
              textAlign: 'center',
              marginBottom: 8,
            },
          ]}
        >
          Email: {selectedConnection?.email || 'Unavailable'}
        </Text>

        {selectedConnection?.roles?.isTeller ? (
          <>
            <Text
              style={[
                FontStyles.semiBold,
                { fontSize: getFontSize(), color: theme.textDark, marginTop: 8 },
              ]}
            >
              Invite Code
            </Text>
            <Text
              style={[
                FontStyles.regular,
                {
                  fontSize: getFontSize(),
                  color: theme.textFaint,
                  marginBottom: 8,
                },
              ]}
            >
              {selectedConnection?.inviteCode}
            </Text>
          </>
        ) : (
          <Text
            style={[
              FontStyles.regular,
              {
                fontSize: getFontSize(),
                color: theme.textFaint,
                marginTop: 8,
                textAlign: 'center',
              },
            ]}
          >
            This person is only a Story Seeker and does not have an invite code.
          </Text>
        )}

        <Pressable
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            borderRadius: 6,
            backgroundColor: theme.primary,
            marginTop: 20,
          }}

        >
          <Text style={[FontStyles.semiBold, { color: theme.accent }]}>
            Send Prompt
          </Text>
        </Pressable>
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
  closeButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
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


  closeButtonText: {},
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
function ConnectionItem({ item, openModal }) {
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
    const fetchRole = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', item.creatorUID));
        if (userDoc.exists()) {
          const roles = userDoc.data().roles || {};
          const isSeeker = roles.isSeeker === true;
          const isTeller = roles.isTeller === true;

          let roleLabel = 'seeker';
          if (isSeeker && isTeller) roleLabel = 'both';
          else if (isTeller) roleLabel = 'teller';

          setAvatarColor(AvatarColorsByTheme[themeKey]?.[roleLabel] || theme.primary);
        }
      } catch (err) {
        console.error('Error fetching role:', err);
      }
    };

    fetchRole();
  }, [themeKey]);

  return (
    <TouchableOpacity style={styles.connectionItem} onPress={() => openModal(item)}>
      <LinearGradient colors={theme.gradient} style={styles.gradientRing}>
        <View style={styles.innerRing}>
          <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
            <Text style={[FontStyles.semiBold, styles.avatarText, { fontSize: getFontSize() + 2 }]}>
              {getInitials(item.contactName)}
            </Text>
          </View>
        </View>
      </LinearGradient>
      <Text
        style={[
          styles.contactName,
          FontStyles.medium,
          { fontSize: getFontSize(), color: theme.textDark },
        ]}
        numberOfLines={1}
      >
        {item.contactName}
      </Text>
    </TouchableOpacity>
  );
}
