import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { getUID } from './UserSession';
import { useTheme } from './ThemeContext';
import { useFontSize } from './FontSizeContext';
import { FontStyles } from './FontStyles';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AntDesign } from '@expo/vector-icons'; // Or whatever icon you’re using
import { Ionicons } from '@expo/vector-icons';

export default function EditContactScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { connectionID, currentName } = route.params;

  const [contactName, setContactName] = useState(currentName || '');
  const [loading, setLoading] = useState(false);

  const { theme } = useTheme();
  const { fontSize } = useFontSize();
  const getFontSize = () =>
    fontSize === 'small' ? 14 : fontSize === 'large' ? 20 : 16;

 const handleSave = async () => {
  const trimmed = contactName.trim().replace(/\s+/g, ' ');
  const words = trimmed.split(' ').filter(Boolean);

  if (words.length === 0) {
    Toast.show({ type: 'error', text1: 'Name cannot be empty' });
    return;
  }
  if (words.length > 2) {
    Toast.show({
      type: 'error',
      text1: 'Please enter only first and last name (two words max).',
    });
    return;
  }

  const normalizedName = words.join(' '); // ensures single spaces and trims

  try {
    setLoading(true);
    const uid = await getUID();
    const ref = doc(db, 'users', uid, 'connections', connectionID);
    await updateDoc(ref, { contactName: normalizedName });
    Toast.show({ type: 'success', text1: 'Name updated successfully' });
    navigation.goBack();
  } catch (err) {
    console.error('Failed to update contact name:', err);
    Toast.show({ type: 'error', text1: 'Update failed. Try again.' });
  } finally {
    setLoading(false);
  }
};


  return (
    <>
      <SafeAreaView style={{ backgroundColor: theme.background }} edges={['top']} />
        <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{ position: 'absolute', top: 50, left: 20, zIndex: 1 }}
        >
        <Ionicons name="chevron-back" size={28} color="black" />
        </TouchableOpacity>

      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={[styles.title, FontStyles.bold, { fontSize: getFontSize() + 6, color: theme.primary }]}>
          Edit Contact Name
        </Text>

        <TextInput
          style={[
            styles.input,
            {
              fontSize: getFontSize(),
              borderColor: theme.border,
              color: theme.textDark,
              fontFamily: 'Quicksand_400Regular',
            },
          ]}
          value={contactName}
          onChangeText={setContactName}
          placeholder="Enter a new name (First and Last)"
          placeholderTextColor={theme.textFaint}
        />

        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: theme.primary }]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={[styles.saveText, FontStyles.bold, { color: theme.accent, fontSize: getFontSize() }]}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
  },
  title: {
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  saveButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveText: {
    fontWeight: 'bold',
  },
});
