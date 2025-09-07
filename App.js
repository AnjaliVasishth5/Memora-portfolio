import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FontSizeProvider } from './FontSizeContext';
import { ThemeProvider } from './ThemeContext';
import { registerForPushNotificationsAsync } from './Notifications';
import { getUID } from './UserSession';
import Toast from 'react-native-toast-message';
import { useFonts } from 'expo-font';
import { Text, View } from 'react-native';

import WelcomeScreen from './WelcomeScreen';
import SignUpScreen from './SignUpScreen';
import LoginScreen from './LoginScreen';
import RequesterHome from './RequesterHome';
import NewConnection from './NewConnection';
import ConnectionDetails from './ConnectionDetails';
import CreatorHome from './CreatorHome';
import RequesterTabs from './RequesterTabs';
import CreatorTabs from './CreatorTabs';
import RecordResponse from './RecordResponse';
import ViewVideo from './ViewVideo';
import SessionManager from './SessionManager';
import ForgotPasswordScreen from './ForgotPasswordScreen';
import CombinedTabs from './CombinedTabs';
import EditContactScreen from './EditContactScreen'


const Stack = createNativeStackNavigator();

export default function App() {
  const [fontsLoaded] = useFonts({
    'Quicksand-Regular': require('./assets/fonts/Quicksand-Regular.ttf'),
    'Quicksand-Bold': require('./assets/fonts/Quicksand-Bold.ttf'),
    'Quicksand-Medium': require('./assets/fonts/Quicksand-Medium.ttf'),
    'Quicksand-Light': require('./assets/fonts/Quicksand-Light.ttf'),
    'Quicksand-SemiBold': require('./assets/fonts/Quicksand-SemiBold.ttf'),
  });

  React.useEffect(() => {
    const refreshPushToken = async () => {
      const uid = await getUID();
      if (uid) {
        console.log('🔄 Auto-login detected — refreshing pushToken');
        await registerForPushNotificationsAsync(uid);
      } else {
        console.log('⚠️ No UID at app launch — skipping pushToken registration');
      }
    };
    refreshPushToken();
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontFamily: 'Quicksand-Regular' }}>Loading fonts...</Text>
      </View>
    );
  }

  return (
    <ThemeProvider>
      <FontSizeProvider>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="SessionManager">
            <Stack.Screen name="SessionManager" component={SessionManager} options={{ headerShown: false }} />
            <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="SignUp" component={SignUpScreen} options={{ headerShown: false }}/>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }}/>
            <Stack.Screen name="RequesterTabs" component={RequesterTabs} options={{ headerShown: false }}/>
            <Stack.Screen name="RequesterHome" component={RequesterHome} options={{ headerShown: false }}/>
            <Stack.Screen name="NewConnection" component={NewConnection} options={{ headerShown: false }}/>
            <Stack.Screen name="ConnectionDetails" component={ConnectionDetails} options={{ headerShown: false }}/>
            <Stack.Screen name="CreatorTabs" component={CreatorTabs} options={{ headerShown: false }}/>
            <Stack.Screen name="CreatorHome" component={CreatorHome} options={{ headerShown: false }}/>
            <Stack.Screen name="RecordResponse" component={RecordResponse} options={{ headerShown: false }}/>
            <Stack.Screen name="ViewVideo" component={ViewVideo} options={{ headerShown: false }}/>
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: false }} />
            <Stack.Screen name="EditContact" component={EditContactScreen} options={{ headerShown: false }} />
            <Stack.Screen name="CombinedTabs" component={CombinedTabs} options={{ headerShown: false }} />

          </Stack.Navigator>
        </NavigationContainer>
        <Toast />
      </FontSizeProvider>
    </ThemeProvider>
  );
}
