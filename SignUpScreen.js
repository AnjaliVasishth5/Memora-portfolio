import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import { signupUser } from './firebaseAuthREST';
import { db } from './firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useNavigation } from '@react-navigation/native';
import { setUID } from './UserSession';
import { AntDesign } from '@expo/vector-icons';
import Modal from 'react-native-modal';
import { registerForPushNotificationsAsync } from './Notifications';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';


export default function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
const [role, setRole] = useState('both'); // default to Story Seeker
  const [isTooltipVisible, setTooltipVisible] = useState(false);

  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState('en');
  const [languages, setLanguages] = useState([{ label: 'English', value: 'en' }]);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const navigation = useNavigation();
const [showPassword, setShowPassword] = useState(false);
const [loading, setLoading] = useState(false);


  const handleSignup = async () => {
 const errors = [];

const nameWords = fullName.trim().split(/\s+/).filter(Boolean);
if (nameWords.length === 0) {
  errors.push('Full Name is required.');
} else if (nameWords.length > 2) {
  errors.push('Please enter only first and last name (two words max).');
}

if (!email.trim()) errors.push('Email is required.');
else if (!/\S+@\S+\.\S+/.test(email)) errors.push('Invalid email format.');
if (!password.trim()) errors.push('Password is required.');
else if (password.length < 6) errors.push('Password must be at least 6 characters.');
if (!language) errors.push('Preferred Language is required.');

if (errors.length > 0) {
  Alert.alert('Validation Error', errors.join('\n'));
  return;
}


      setLoading(true); // ⏳ start loading

    try {
      const userData = await signupUser(email, password);
      const uid = userData.localId;
      await setUID(uid);
      await SecureStore.setItemAsync('EMAIL', email);
      await SecureStore.setItemAsync('PASSWORD', password);
      
const selectedRole = role.trim().toLowerCase(); // Clean it
console.log('Cleaned role for Firestore:', selectedRole);

const normalizedFullName = nameWords.slice(0, 2).join(' ');

      await setDoc(doc(db, 'users', uid), {
  fullName: normalizedFullName,
  email,
  language,
  roles: {
    isSeeker: selectedRole === 'requester' || selectedRole === 'both',
    isTeller: selectedRole === 'creator' || selectedRole === 'both',
  },
  inviteCode:
    selectedRole === 'creator' || selectedRole === 'both'
      ? Math.random().toString(36).substring(2, 8).toUpperCase()
      : null,
  createdAt: new Date(),
});



          await registerForPushNotificationsAsync(uid); // ✅ Register + store push token
          setLoading(false); // ✅ done loading


  Alert.alert('Success', 'Signup complete!', [
  {
    text: 'Continue',
  onPress: () => {
 if (selectedRole === 'both') {
  Alert.alert(
    'Welcome to Memora!',
    'You’ve signed up as both a Story Seeker and a Story Teller.\n\nAs a Story Seeker, you can connect with a Story Teller using their invite code and send them prompt questions.\n\nAs a Story Teller, you’ll receive those prompts and respond with short video stories.\n\nUse the tabs below to easily switch between both roles!',
    [{ text: 'Got it', onPress: () => navigation.replace('CombinedTabs') }]
  );
}
 else if (selectedRole === 'creator') {
    Alert.alert(
      'Welcome Story Teller!',
      'You’ll receive prompt questions from Story Seekers. Tap on a prompt to record a short video memory in response. You’ll also see reactions once your story is viewed!',
      [{ text: 'Got it', onPress: () => navigation.replace('CreatorTabs') }]
    );
  } else {
    Alert.alert(
      'Welcome Story Seeker!',
      'To get started, ask a Story Teller for their invite code. Then you can connect with them, choose prompt questions, and send them on a schedule you choose.',
      [{ text: 'Got it', onPress: () => navigation.replace('RequesterTabs') }]
    );
  }
},

  },
]);
    } catch (error) {
          setLoading(false); // ❌ done loading on error too

      console.error('Signup error:', error);
      const firebaseMessage = error?.response?.data?.error?.message;
      let message = 'Signup failed. Please try again.';

      if (firebaseMessage === 'EMAIL_EXISTS') {
        message = 'Email is already registered.';
      } else if (firebaseMessage === 'INVALID_EMAIL') {
        message = 'The email address is not valid.';
      } else if (firebaseMessage?.includes('WEAK_PASSWORD')) {
        message = 'Password must be at least 6 characters.';
      } else if (firebaseMessage === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
        message = 'Too many attempts. Please try again later.';
      }

      Alert.alert('Signup Error', message);
    }
  };

return (
  <>
    <SafeAreaView
      style={{ marginTop: -5, backgroundColor: '#eaf6f8' }}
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
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[styles.container, { backgroundColor: '#eaf6f8'}]}>
          <Text style={styles.title}>Create Your Account</Text>

          <TextInput
            placeholder="Full Name (First and Last)"
            placeholderTextColor="#999"
            value={fullName}
            onChangeText={setFullName}
            style={styles.input}
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
          />

          <TextInput
            ref={emailRef}
            placeholder="Email"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />

        <View style={{ position: 'relative' }}>
  <TextInput
    ref={passwordRef}
    placeholder="Password"
    placeholderTextColor="#999"
    value={password}
    onChangeText={setPassword}
    style={[styles.input, { paddingRight: 44 }]}
    secureTextEntry={!showPassword}
    returnKeyType="done"
  />
  <TouchableOpacity
    onPress={() => setShowPassword(!showPassword)}
    style={{
      position: 'absolute',
      right: 12,
      top: 16,
    }}
  >
    <AntDesign
      name={showPassword ? 'eye' : 'eyeo'}
      size={20}
      color="#666"
    />
  </TouchableOpacity>
</View>


          <Text style={styles.label}>Preferred Language</Text>
          <View style={{ zIndex: 1000 }}>
            <DropDownPicker
              listMode="SCROLLVIEW"
              zIndex={1000}
              zIndexInverse={3000}
              open={open}
              value={language}
              items={languages}
              setOpen={setOpen}
              setValue={setLanguage}
              setItems={setLanguages}
              placeholder="English"
              style={styles.dropdown}
              dropDownContainerStyle={{ borderColor: '#ccc' }}
              placeholderStyle={{ color: '#999' }}
              textStyle={{ color: '#000', fontFamily: 'Quicksand-Regular' }}
            />
          </View>

          <View style={styles.infoContainer}>
            <Text style={styles.label}>Select your role</Text>
            <TouchableOpacity onPress={() => setTooltipVisible(true)}>
              <AntDesign name="infocirlceo" size={18} color="gray" style={{ marginLeft: 6, marginTop: -6.5 }} />
            </TouchableOpacity>
          </View>

          <Modal isVisible={isTooltipVisible} onBackdropPress={() => setTooltipVisible(false)}>
            <View style={styles.modalContent}>
          <Text style={styles.modalText}>
        <Text style={{ fontWeight: 'bold' }}>Story Seeker</Text>: Sends questions and receives video responses.{"\n\n"}
        <Text style={{ fontWeight: 'bold' }}>Story Teller</Text>: Responds to questions with videos.{"\n\n"}
        <Text style={{ fontWeight: 'bold' }}>Both</Text>: Combines both roles - you can send and answer questions from the same account.
    </Text>

              <TouchableOpacity onPress={() => setTooltipVisible(false)} style={styles.modalButton}>
                <Text style={styles.modalButtonText}>Got it</Text>
              </TouchableOpacity>
            </View>
          </Modal>

<Text style={styles.label}>Sign Up As</Text>
<View style={styles.toggleContainer}>
<TouchableOpacity
  style={[styles.toggleButton, role === 'both' && styles.activeToggle]}
  onPress={() => setRole('both')}
>
  <Text style={[styles.toggleText, role === 'both' && styles.activeToggleText]}>
    Both
  </Text>
</TouchableOpacity>
<TouchableOpacity
  style={[styles.toggleButton, role === 'requester' && styles.activeToggle]}
  onPress={() => setRole('requester')}
>
  <Text style={[styles.toggleText, role === 'requester' && styles.activeToggleText]}>
    Story Seeker
  </Text>
</TouchableOpacity>

<TouchableOpacity
  style={[styles.toggleButton, role === 'creator' && styles.activeToggle]}
  onPress={() => setRole('creator')}
>
  <Text style={[styles.toggleText, role === 'creator' && styles.activeToggleText]}>
    Story Teller
  </Text>
</TouchableOpacity>



</View>

          <TouchableOpacity
            style={[styles.button, loading && { opacity: 0.7 }]}
            onPress={handleSignup}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Signing Up...' : 'Sign Up'}
            </Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </>
);


}
// NOTE: Your styles object would still be defined below as before.

const styles = StyleSheet.create({
  container: {
    padding: 24,
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#eaf6f8',
  },
  title: {
    fontSize: 26,
    fontFamily: 'Quicksand-Bold',
    marginBottom: 24,
    textAlign: 'center',
    color: '#000',
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 14,
    borderRadius: 10,
    marginBottom: 16,
    fontSize: 16,
    fontFamily: 'Quicksand-Regular',
    color: '#000',
  },
  label: {
    marginBottom: 8,
    fontSize: 16,
    fontFamily: 'Quicksand-SemiBold',
    color: '#333',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 5,
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalText: {
    fontSize: 16,
    fontFamily: 'Quicksand-Regular',
    marginBottom: 20,
    textAlign: 'left',
  },
  modalButton: {
    backgroundColor: '#0f4c5c',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Quicksand-SemiBold',
  },
  dropdown: {
    borderRadius: 10,
    borderColor: '#ccc',
    marginBottom: 20,
  },
  toggleContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    justifyContent: 'space-between',
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#0f4c5c',
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 4,
    backgroundColor: '#fff',
  },
  activeToggle: {
    backgroundColor: '#0f4c5c',
  },
  toggleText: {
    fontFamily: 'Quicksand-Medium',
    fontSize: 16,
    color: '#0f4c5c',
  },
  activeToggleText: {
    color: '#fff',
  },
  button: {
    backgroundColor: '#0f4c5c',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontFamily: 'Quicksand-SemiBold',
  },
});
