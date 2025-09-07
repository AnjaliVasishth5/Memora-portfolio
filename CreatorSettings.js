import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import Toast from 'react-native-toast-message';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { getUID } from './UserSession';
import { db } from './firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { FontStyles } from './FontStyles';
import { clearSession } from './UserSession';
import { useNavigation } from '@react-navigation/native';
import Constants from 'expo-constants';
import { deleteAccount } from './firebaseAuthREST';
import { getIDToken } from './UserSession';
import { Alert } from 'react-native';
import {
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { loginUser } from './firebaseAuthREST';
import * as SecureStore from 'expo-secure-store';
import { ActivityIndicator } from 'react-native';
import { collection, deleteDoc, getDocs, query, where } from 'firebase/firestore';


export default function CreatorSettings() {
  const { fontSize, setFontSize } = useFontSize();
  const { theme, themeKey, setThemeKey } = useTheme();
  const [isDeleting, setIsDeleting] = useState(false);

  const [fullName, setFullName] = useState('');
  const [language, setLanguage] = useState('en');
  const [languageOpen, setLanguageOpen] = useState(false);
  const [languageOptions, setLanguageOptions] = useState([
    { label: 'English', value: 'en' },
  ]);
  const navigation = useNavigation();
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
const [showAbout, setShowAbout] = useState(false);
const [showHelp, setShowHelp] = useState(false);
const [showNotificationsHelp, setShowNotificationsHelp] = useState(false);
const toggleNotificationsHelp = () => setShowNotificationsHelp(prev => !prev);

const toggleAbout = () => {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  setShowAbout(!showAbout);
};

const toggleHelp = () => {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  setShowHelp(!showHelp);
};

useEffect(() => {
  const fetchUserData = async () => {
    const uid = await getUID(); // ✅ await UID properly
    if (!uid) return;

    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setFullName(data.fullName || '');
        setLanguage(data.language || 'en');
        if (data.themeKey) setThemeKey(data.themeKey);     // ✅ Restore theme
        if (data.fontSize) setFontSize(data.fontSize);  
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  fetchUserData();
}, []);


const handleSave = async () => {
  try {
    const uid = await getUID(); // ✅ await it properly
    if (!uid) throw new Error('User ID not found');

    await updateDoc(doc(db, 'users', uid), {
      fullName,
      language,
      themeKey,
      fontSize,
    });

    Toast.show({ type: 'success', text1: 'Changes saved successfully' });
  } catch (error) {
    console.error('Error saving settings:', error);
    Toast.show({ type: 'error', text1: 'Failed to save changes' });
  }
};


  const getFontSizeValue = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };
  const handleLogout = async () => {
  await clearSession();

Toast.show({ type: 'success', text1: 'Logged out successfully' });
  navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
};

const handleDeleteAccount = async () => {
  try {
    setIsDeleting(true); // show spinner immediately

    const email = await SecureStore.getItemAsync('EMAIL');
    const password = await SecureStore.getItemAsync('PASSWORD');
    if (!email || !password) throw new Error('Missing stored credentials');

    const freshLogin = await loginUser(email, password);
    const freshIDToken = freshLogin.idToken;

    setIsDeleting(false); // hide spinner after getting token

    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeleting(true);

              const uid = await getUID();
              if (!uid) throw new Error('User ID not found');

              const usersSnapshot = await getDocs(collection(db, 'users'));

              for (const otherUserDoc of usersSnapshot.docs) {
                const otherUserUID = otherUserDoc.id;
                if (otherUserUID === uid) continue;

                const connRef = collection(db, 'users', otherUserUID, 'connections');

                const creatorConns = await getDocs(query(connRef, where('creatorUID', '==', uid)));
                for (const connDoc of creatorConns.docs) await deleteDoc(connDoc.ref);

                const requesterConns = await getDocs(query(connRef, where('requesterUID', '==', uid)));
                for (const connDoc of requesterConns.docs) await deleteDoc(connDoc.ref);
              }

              await deleteAccount(freshIDToken);
              await clearSession();

              Toast.show({ type: 'success', text1: 'Account deleted' });
              navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
            } catch (error) {
              console.error('Failed to delete account:', error);
              Toast.show({ type: 'error', text1: 'Could not delete account' });
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  } catch (err) {
    console.error('Delete account error:', err);
    Toast.show({ type: 'error', text1: 'Could not delete account' });
    setIsDeleting(false);
  }
};



return (
  <>
    <SafeAreaView
      style={{ marginTop: -5, backgroundColor: theme.background }}
      edges={['top']}
    />


    <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 24, backgroundColor: theme.background }}>
      <Text style={[FontStyles.semiBold, { color: theme.primary, fontSize: getFontSizeValue() + 6 }]}>
        Settings
      </Text>

      <Text style={[FontStyles.semiBold, styles.label, { color: theme.textDark, fontSize: getFontSizeValue() }]}>
        Language
      </Text>
      <DropDownPicker
        open={languageOpen}
        setOpen={setLanguageOpen}
        value={language}
        items={languageOptions}
        setValue={setLanguage}
        setItems={setLanguageOptions}
        placeholder="Select Language"
        style={[styles.dropdown, { borderColor: theme.border }]}
        dropDownContainerStyle={[styles.dropdownContainer, { borderColor: theme.border }]}
        textStyle={[FontStyles.regular, { color: theme.textDark }]}
        placeholderStyle={[FontStyles.regular, { color: theme.textFaint }]}
        listItemLabelStyle={[FontStyles.regular, { color: theme.textDark }]}
        listMode="SCROLLVIEW"
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        <Text style={[FontStyles.semiBold, styles.label, { color: theme.textDark, fontSize: getFontSizeValue() }]}>
          Full Name
        </Text>
        <TextInput
          value={fullName}
          onChangeText={setFullName}
          style={[
            styles.input,
            FontStyles.regular,
            {
              fontSize: getFontSizeValue(),
              borderColor: theme.border,
              color: theme.textDark,
            },
          ]}
          placeholder="Enter your name"
          placeholderTextColor={theme.textFaint}
        />

        <Text style={[FontStyles.semiBold, styles.label, { color: theme.textDark, fontSize: getFontSizeValue() }]}>
          Text Zoom
        </Text>
        <View style={styles.fontSizeOptions}>
          {['small', 'medium', 'large'].map((size) => (
            <TouchableOpacity
              key={size}
              style={[
                styles.sizeButton,
                fontSize === size && { backgroundColor: theme.surface, borderColor: theme.primary },
              ]}
              onPress={() => setFontSize(size)}
            >
              <Text
                style={[
                  FontStyles.semiBold,
                  {
                    color: theme.primary,
                    fontSize: getFontSizeValue(),
                  },
                ]}
              >
                {size.charAt(0).toUpperCase() + size.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[FontStyles.semiBold, styles.label, { color: theme.textDark, fontSize: getFontSizeValue() }]}>
          App Color Theme
        </Text>
        <View style={styles.themeOptions}>
          {[
            { label: 'Velvet Ember', key: 'mutedPlumGold' },
            { label: 'Slate Mist', key: 'slateMist' },
            { label: 'Midnight Core', key: 'midnightLinen' },
            { label: 'Deep Sea', key: 'deepSea' },
          ].map(({ label, key }) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.themeButton,
                themeKey === key && {
                  backgroundColor: theme.primary,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => setThemeKey(key)}
            >
              <Text
                style={[
                  FontStyles.medium,
                  styles.themeButtonText,
                  {
                    color: themeKey === key ? theme.accent : theme.primary,
                    fontSize: getFontSizeValue(),
                  },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={[styles.saveButton, { backgroundColor: theme.primary }]} onPress={handleSave}>
          <Text style={[FontStyles.semiBold, { color: theme.accent, fontSize: getFontSizeValue() }]}>
            Save Changes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: theme.primary, marginTop: 12 }]}
          onPress={handleLogout}
        >
          <Text style={[FontStyles.semiBold, { color: theme.accent, fontSize: getFontSizeValue() }]}>
            Log Out
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: theme.primary, marginTop: 12 }]}
          onPress={handleDeleteAccount}
        >
          <Text style={[FontStyles.semiBold, { color: theme.accent, fontSize: getFontSizeValue() }]}>
            Delete Account
          </Text>
        </TouchableOpacity>
        <Text
          style={{
            fontSize: fontSize === 'large' ? 20 : fontSize === 'small' ? 14 : 16,
            fontFamily: FontStyles.medium.fontFamily,
            color: theme.textDark,
            textAlign: 'center',
            marginTop: 20,
            marginBottom: -20,
          }}
        >
          You are a Story Teller
        </Text>

        <Text
          style={[
            FontStyles.regular,
            {
              fontSize: getFontSizeValue(),
              color: theme.textFaint,
              textAlign: 'center',
              marginTop: 30,
            },
          ]}
        >
          Version: {Constants.expoConfig?.version || '0.1'}
        </Text>
                {/* ABOUT US SECTION */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.header} onPress={toggleAbout}>
            <Text style={styles.sectionTitle}>About Us: Why We Built Memora</Text>
            <Ionicons
              name={showAbout ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="gray"
            />
          </TouchableOpacity>
          {showAbout && (
        <Text style={styles.sectionText}>
          Hi, I’m <Text style={{ fontWeight: 'bold' }}>Utkarsh Mahajan</Text>, the founder of Memora.{"\n\n"}
          I created this app because I noticed something missing in how we connect today. We have multiple ways to reach out and talk to the people we care about, but most of our conversations are surface-level. A “how are you?” here and a “miss you!” there. Few of these conversations help us really understand each other.{"\n\n"}
          I’ve felt this personally. My grandparents live in India, while I grew up in the U.S. Even with video calls and messages, it’s been hard to have conversations that truly capture who they are — their stories, values, and experiences. I realized that technology shouldn't just help us stay connected, but help us connect meaningfully across generations and distances.{"\n\n"}
          Memora was born out of that gap: a space to ask thoughtful questions, receive heartfelt authentic video stories, and preserve them for years to come. Whether it’s a simple childhood memory or a life lesson, these videos become a living archive that you can return to and learn from, and something future generations can learn from.{"\n\n"}
          It’s for anyone who wants more than just a chat thread. It’s for those who want to capture stories before they’re forgotten because even short moments can carry lasting meaning.{"\n\n"}
          Whether you're building memories with family, preserving wisdom from elders, or just learning about someone new, Memora helps you keep what matters and pass it on.
        </Text>
        
        
          )}
        </View>
        
        {/* HELP SECTION */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.header} onPress={toggleHelp}>
            <Text style={styles.sectionTitle}>Help: What Is Memora and How Do I Use It?</Text>
            <Ionicons
              name={showHelp ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="gray"
            />
          </TouchableOpacity>
          {showHelp && (
            <Text style={styles.sectionText}>
          <Text style={{ fontWeight: 'bold' }}>Memora helps you create meaningful connections through video storytelling.</Text> Rather than sending a quick "hey" or a disappearing chat, Memora lets you ask and answer thoughtful prompts through 2-minute video messages. These aren’t just videos—they’re memories, lessons, and moments worth keeping.{"\n\n"}
        
          <Text style={{ fontWeight: 'bold' }}>How It Works:</Text>{"\n\n"}
        
          <Text style={{ fontWeight: 'bold' }}>Send a Prompt</Text> – Choose from our curated library of thoughtful questions to send to someone you care about. You’ll take on the role of the <Text style={{ fontWeight: 'bold' }}>StorySeeker</Text>, selecting prompts like:{"\n"}
          • “What advice would you give your younger self during a hard time?”{"\n"}
          • “What was your wedding day like?”{"\n\n"}
        
          <Text style={{ fontWeight: 'bold' }}>Record a Response</Text> – As the <Text style={{ fontWeight: 'bold' }}>StoryTeller</Text>, you answer the prompt with a short, 2-minute video. You can respond as soon as you receive it or whenever you're ready.{"\n\n"}
        
          <Text style={{ fontWeight: 'bold' }}>Be Both</Text> – Memora gives you the option to be both a <Text style={{ fontWeight: 'bold' }}>StorySeeker</Text> and a <Text style={{ fontWeight: 'bold' }}>StoryTeller</Text>. You can send prompts to others and receive them as well—creating a shared rhythm of giving and receiving stories.{"\n\n"}
        
          You’ll be surprised how even simple questions lead to deep, funny, and heartfelt reflections. And the best part? These videos don’t disappear. They become part of a living archive you can return to—one that preserves voices, faces, and stories for years to come.
        </Text>
        
        
          )}
        </View>
        {/* NOTIFICATIONS HELP SECTION */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.header} onPress={toggleNotificationsHelp}>
            <Text style={styles.sectionTitle}>Help: Troubleshooting Notifications</Text>
            <Ionicons
              name={showNotificationsHelp ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="gray"
            />
          </TouchableOpacity>
          {showNotificationsHelp && (
            <Text style={styles.sectionText}>
              If you're not seeing notifications, make sure they're enabled in your phone settings:
        
              {"\n\n"}<Text style={{ fontWeight: 'bold' }}>On iPhone:</Text>
              {"\n"}• Go to <Text style={{ fontStyle: 'italic' }}>Settings {'>'} Notifications {'>'} Memora</Text>
              {"\n"}• Turn on <Text style={{ fontStyle: 'italic' }}>Allow Notifications</Text>
              {"\n"}• Make sure <Text style={{ fontStyle: 'italic' }}>Lock Screen</Text>, <Text style={{ fontStyle: 'italic' }}>Notification Center</Text>, and <Text style={{ fontStyle: 'italic' }}>Banners</Text> are all checked
              {"\n"}• Set <Text style={{ fontStyle: 'italic' }}>Sounds</Text> to “On”
        
              {"\n\n"}<Text style={{ fontWeight: 'bold' }}>On Android:</Text>
              {"\n"}• Go to <Text style={{ fontStyle: 'italic' }}>Settings {'>'} Apps {'>'} Memora {'>'} Notifications</Text>
              {"\n"}• Make sure notifications are allowed
              {"\n"}• Choose your preferred style (banners, sound, etc.)
        
              {"\n\n"}<Text style={{ fontStyle: 'italic' }}>
                Optional: Notifications may also be read aloud if you have “Announce Notifications” enabled.
              </Text>
            </Text>
          )}
        </View>
      </ScrollView>
{isDeleting && (
  <View style={{ alignItems: 'center', marginTop: 20 }}>
    <Text style={{ color: theme.textFaint, fontSize: getFontSizeValue() }}>
      Deleting account…
    </Text>
    <View style={{ marginTop: 10 }}>
      <ActivityIndicator size="large" color={theme.primary} />
    </View>
  </View>
)}

      <Toast />
    </View>
  </>
);

}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 40 },
  label: { marginTop: 16, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  dropdown: {
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 12,
  },
  dropdownContainer: {
    borderWidth: 1,
    borderRadius: 8,
  },
  fontSizeOptions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  sizeButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  themeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  themeButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  themeButtonText: {},
  saveButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  section: {
  marginTop: 20,
  borderTopWidth: 1,
  borderColor: '#ccc',
  paddingTop: 10,
},
header: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 5,
},
sectionTitle: {
  fontSize: 16,
  fontWeight: '600',
  flex: 1,
  marginRight: 10,
},
sectionText: {
  fontSize: 14,
  color: '#555',
  lineHeight: 20,
},

});

