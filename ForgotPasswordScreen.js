import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { sendPasswordReset } from './firebaseAuthREST';
import { useTheme } from './ThemeContext';
import { useFontSize } from './FontSizeContext';
import { FontStyles } from './FontStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const { theme } = useTheme();
  const { fontSize, getFontSize } = useFontSize();
  const navigation = useNavigation();

  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

const handleReset = async () => {
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    Alert.alert('Missing Email', 'Please enter your email address.');
    return;
  }

  if (!isValidEmail(trimmedEmail)) {
    Alert.alert('Invalid Email', 'Please enter a valid email address.');
    return;
  }

  try {
    await sendPasswordReset(trimmedEmail);
    Alert.alert(
      'Success',
      'A password reset email has been sent.\n\nCheck your spam folder if you don’t see it right away.'
    );
  } catch (err) {
    console.error('Reset error:', err);
    Alert.alert('Error', 'Could not send reset email. Please check the email address.');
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


    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text
          style={[
            FontStyles.bold,
            styles.title,
            { fontSize: getFontSize() + 4, color: theme.text },
          ]}
        >
          Reset Password
        </Text>

        {/* 📨 New reminder text */}
        <Text
          style={[
            FontStyles.regular,
            styles.note,
            { fontSize: getFontSize(), color: theme.text },
          ]}
        >
          Check your spam folder if you don’t see the reset email right away.
        </Text>

        <TextInput
          placeholder="Enter your email"
          placeholderTextColor={theme.placeholder}
          style={[
            FontStyles.regular,
            styles.input,
            {
              fontSize: getFontSize(),
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={handleReset}
        >
          <Text
            style={[
              FontStyles.bold,
              styles.buttonText,
              { fontSize: getFontSize(), color: theme.accent },
            ]}
          >
            Send Reset Email
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  </>
);

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    marginBottom: 10,
    textAlign: 'center',
  },
  note: {
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#1abc9c',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'white',
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
