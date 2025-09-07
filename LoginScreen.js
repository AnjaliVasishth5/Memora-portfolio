import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import { loginUser } from './firebaseAuthREST';
import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useNavigation } from '@react-navigation/native';
import { setUID, setIDToken } from './UserSession';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { FontStyles } from './FontStyles';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerForPushNotificationsAsync } from './Notifications';
import * as SecureStore from 'expo-secure-store';
import { Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';


export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigation = useNavigation();
  const { fontSize } = useFontSize();
  const { theme } = useTheme();
  const passwordRef = React.useRef(null);
  const { setFontSize } = useFontSize();
const { setThemeKey } = useTheme();
const [loading, setLoading] = useState(false);
const [showPassword, setShowPassword] = useState(false);


  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };
    useEffect(() => {
  const loadStoredCredentials = async () => {
    try {
      const savedEmail = await SecureStore.getItemAsync('EMAIL');
      const savedPassword = await SecureStore.getItemAsync('PASSWORD');
      if (savedEmail) setEmail(savedEmail);
      if (savedPassword) setPassword(savedPassword);
    } catch (err) {
      console.warn('Failed to load saved credentials:', err);
    }
  };

  loadStoredCredentials();
}, []);

 const handleLogin = async () => {
  if (loading) return;

  if (!email || !password) {
    Alert.alert('Missing Fields', 'Please enter both email and password.');
    return;
  }

  try {
    setLoading(true);

    const userData = await loginUser(email, password);
    const uid = userData.localId;
    await setUID(uid);
    await setIDToken(userData.idToken);

    const userDoc = await getDoc(doc(db, 'users', uid));
    if (!userDoc.exists()) throw new Error('User data not found.');
    const userInfo = userDoc.data();
    if (userInfo.fontSize) setFontSize(userInfo.fontSize);
    if (userInfo.themeKey) setThemeKey(userInfo.themeKey);

   const roles = userInfo.roles || {};

if (roles.isSeeker && roles.isTeller) {
  navigation.reset({ index: 0, routes: [{ name: 'CombinedTabs' }] });
} else if (roles.isSeeker) {
  navigation.reset({ index: 0, routes: [{ name: 'RequesterTabs' }] });
} else if (roles.isTeller) {
  navigation.reset({ index: 0, routes: [{ name: 'CreatorTabs' }] });
} else {
  navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
}



  } catch (error) {
    console.error('Login error:', error);

    let firebaseMessage = error.response?.data?.error?.message || error.message;
    let message = 'Login failed. Please try again.';

    if (
      firebaseMessage === 'EMAIL_NOT_FOUND' ||
      firebaseMessage === 'INVALID_PASSWORD' ||
      firebaseMessage === 'INVALID_LOGIN_CREDENTIALS'
    ) {
      message = 'Email or password is incorrect.';
    } else if (firebaseMessage === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
      message = 'Too many failed attempts. Please try again later.';
    }

    Alert.alert('Login Failed', message);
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
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text
            style={[
              FontStyles.semiBold,
              styles.title,
              { fontSize: getFontSize() + 12, color: theme.primary },
            ]}
          >
            Log In
          </Text>

          <TextInput
            placeholder="Email"
            placeholderTextColor={theme.placeholder}
            value={email}
            onChangeText={setEmail}
            style={[
              FontStyles.regular,
              styles.input,
              {
                fontSize: getFontSize(),
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            blurOnSubmit={false}
          />
<View style={{ position: 'relative' }}>
  <TextInput
    ref={passwordRef}
    placeholder="Password"
    placeholderTextColor={theme.placeholder}
    value={password}
    onChangeText={setPassword}
    style={[
      FontStyles.regular,
      styles.input,
      {
        fontSize: getFontSize(),
        color: theme.text,
        borderColor: theme.border,
        paddingRight: 40, // space for eye icon
      },
    ]}
    secureTextEntry={!showPassword}
    returnKeyType="done"
  />
<TouchableOpacity
  onPress={() => setShowPassword(!showPassword)}
  style={{ position: 'absolute', right: 10, top: 14 }}
>
  <Ionicons
    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
    size={22}
    color={theme.link}
  />
</TouchableOpacity>

</View>


          <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
            <Text
              style={[
                FontStyles.regular,
                {
                  color: theme.link,
                  textAlign: 'center',
                  marginVertical: 20,
                },
              ]}
            >
              Forgot Password?
            </Text>
          </TouchableOpacity>

     <TouchableOpacity
  style={[styles.button, { backgroundColor: theme.primary }]}
  onPress={handleLogin}
  disabled={loading}
>
  <Text
    style={[
      FontStyles.medium,
      styles.buttonText,
      { fontSize: getFontSize(), color: theme.accent },
    ]}
  >
    {loading ? 'Logging in...' : 'Log In'}
  </Text>
</TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  </>
);

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'top',
    paddingHorizontal: 24,
    paddingTop: 220,
  },
  title: {
    textAlign: 'center',
    marginBottom: 28,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  button: {
    padding: 16,
    borderRadius: 8,
    marginTop: 10,
  },
  buttonText: {
    textAlign: 'center',
  },
});

