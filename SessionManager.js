import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setUID, setIDToken } from './UserSession';
import { useNavigation } from '@react-navigation/native';
import { registerForPushNotificationsAsync } from './Notifications';
import { getDoc, doc } from 'firebase/firestore';
import { db } from './firebase';
import { useTheme } from './ThemeContext';
import { useFontSize } from './FontSizeContext';

export default function SessionManager() {
  const [checking, setChecking] = useState(true);
  const navigation = useNavigation();
  const { setThemeKey } = useTheme();
  const { setFontSize } = useFontSize();

  useEffect(() => {
    const checkLogin = async () => {
      try {
        const uid = await AsyncStorage.getItem('UID');
        const token = await AsyncStorage.getItem('ID_TOKEN');

        if (uid && token) {
          setUID(uid);
          setIDToken(token);
          await registerForPushNotificationsAsync(uid);

          let roles = {};
          try {
            const userDoc = await getDoc(doc(db, 'users', uid));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              roles = userData.roles || {};

              // Optional settings
              if (userData.fontSize && setFontSize) setFontSize(userData.fontSize);
              if (userData.themeKey && setThemeKey) setThemeKey(userData.themeKey);
            }
          } catch (error) {
            console.warn('⚠️ Could not load user settings on session restore:', error);
          }

          // Navigate based on roles
          if (roles.isSeeker && roles.isTeller) {
            navigation.reset({ index: 0, routes: [{ name: 'CombinedTabs', params: { uid } }] });
          } else if (roles.isTeller) {
            navigation.reset({ index: 0, routes: [{ name: 'CreatorTabs', params: { uid } }] });
          } else if (roles.isSeeker) {
            navigation.reset({ index: 0, routes: [{ name: 'RequesterTabs', params: { uid } }] });
          } else {
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          }
        } else {
          navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
        }
      } catch (e) {
        console.warn('Session check failed', e);
        navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
      } finally {
        setChecking(false);
      }
    };

    checkLogin();
  }, []);

  if (checking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
        <Text>Checking session...</Text>
      </View>
    );
  }

  return null;
}
