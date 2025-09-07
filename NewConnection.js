import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  collection,
  query,
  where,
  getDocs,
  setDoc,
  doc,
  getDoc,
} from 'firebase/firestore';
import Toast from 'react-native-toast-message';
import { db } from './firebase';
import { getUID } from './UserSession';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Alert } from 'react-native';
export default function NewConnection() {
  const navigation = useNavigation();
  const [contactName, setContactName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const { fontSize } = useFontSize();
  const { theme } = useTheme();

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };

const handleAddConnection = async () => {
  const cleanContactName = contactName.trim();
  // Check for 1–2 words only
const wordCount = cleanContactName.split(/\s+/).filter(Boolean).length;
if (wordCount > 2) {
  Alert.alert(
    'Too Many Words',
    'Please enter only 1–2 words for the contact name. For example: "Dad" or "Uncle Raj".',
    [{ text: 'OK' }]
  );
  return;
}

  const cleanInviteCode = inviteCode.trim().toUpperCase();

  if (!cleanContactName || !cleanInviteCode) {
    Toast.show({ type: 'error', text1: 'Please fill in both fields.' });
    return;
  }

  setLoading(true);

  try {
    const uid = await getUID();
    if (!uid) throw new Error('User ID not found');

    const userDoc = await getDoc(doc(db, 'users', uid));
    if (!userDoc.exists()) throw new Error('User document not found');

    const userData = userDoc.data();
    const requesterName = userData.fullName || 'Unknown';

    const q = query(collection(db, 'users'), where('inviteCode', '==', cleanInviteCode));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      Toast.show({ type: 'error', text1: 'Invalid invite code. Please double-check it.' });
      setLoading(false);
      return;
    }

    const creatorDoc = snapshot.docs[0];
    const creatorUID = creatorDoc.id;

    // ✅ Your side
    await setDoc(doc(db, 'users', uid, 'connections', creatorUID), {
      contactName: cleanContactName,
      inviteCode: cleanInviteCode,
      creatorUID,
      requesterUID: uid,
      requesterName,
      status: 'accepted',
      createdAt: new Date(),
    });

    // ✅ Their side: use your full name as the contactName they see
    await setDoc(doc(db, 'users', creatorUID, 'connections', uid), {
      contactName: requesterName, // <--- key fix: this makes your name show up on *their* side
      inviteCode: cleanInviteCode,
      creatorUID,
      requesterUID: uid,
      requesterName,
      status: 'accepted',
      createdAt: new Date(),
    });

    Toast.show({ type: 'success', text1: '✅ Connection added!' });

    // 🔁 Role-based navigation
    const roles = userData.roles || {};
    if (roles.isSeeker && roles.isTeller) {
      navigation.reset({ index: 0, routes: [{ name: 'CombinedTabs' }] });
    } else if (roles.isSeeker) {
      navigation.reset({ index: 0, routes: [{ name: 'RequesterTabs' }] });
    } else if (roles.isTeller) {
      navigation.reset({ index: 0, routes: [{ name: 'CreatorTabs' }] });
    } else {
      navigation.goBack(); // Fallback
    }
  } catch (error) {
    console.error('Error adding connection:', error);
    Toast.show({ type: 'error', text1: 'Something went wrong. Try again.' });
  } finally {
    setLoading(false);
  }
};



return (
  <>
    <SafeAreaView
      style={{ marginTop: -5, backgroundColor: theme.background }}
      edges={['top']}
    />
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

    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { fontSize: getFontSize() + 6, color: theme.primary }]}>
        Add a New Connection
      </Text>

      <TextInput
        placeholder="Contact Name (e.g. Dad, Nani)"
        value={contactName}
        onChangeText={(text) => setContactName(text.replace(/\s+/g, ' '))}
        autoCapitalize="words"
        style={[
          styles.input,
          {
            fontSize: getFontSize(),
            borderColor: theme.border,
            color: theme.textDark,
            fontFamily: 'Quicksand_400Regular',
          },
        ]}
        placeholderTextColor={theme.textFaint}
      />

      <TextInput
        placeholder="Invite Code"
        value={inviteCode}
        onChangeText={setInviteCode}
        autoCapitalize="characters"
        style={[
          styles.input,
          {
            fontSize: getFontSize(),
            borderColor: theme.border,
            color: theme.textDark,
            fontFamily: 'Quicksand_400Regular',
          },
        ]}
        placeholderTextColor={theme.textFaint}
      />

      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary }]}
        onPress={handleAddConnection}
        disabled={loading}
      >
        <Text
          style={[
            styles.buttonText,
            { fontSize: getFontSize(), color: theme.accent, fontFamily: 'Quicksand_700Bold' },
          ]}
        >
          {loading ? 'Adding...' : 'Add Connection'}
        </Text>
      </TouchableOpacity>
    </View>
  </>
);

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 20,
    fontFamily: 'Quicksand_700Bold',
  },
  input: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
    marginBottom: 16,
  },
  button: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    fontWeight: 'bold',
  },
});
