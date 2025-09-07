import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import Toast from 'react-native-toast-message';
import * as Font from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Line } from 'react-native-svg';
import { Dimensions } from 'react-native';
import Animated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');
const APP_NAME = 'Memora';
const TAGLINE = 'Meaningful Connections';

export default function WelcomeScreen() {
  const navigation = useNavigation();
  const { fontSize } = useFontSize();
  const { theme } = useTheme();

  const [fontsLoaded, setFontsLoaded] = React.useState(false);


  useEffect(() => {
    const loadFonts = async () => {
      await Font.loadAsync({
        Quicksand_500Medium: require('./assets/fonts/Quicksand-Medium.ttf'),
        Quicksand_700Bold: require('./assets/fonts/Quicksand-Bold.ttf'),
      });
      setFontsLoaded(true);
    };
    loadFonts();
  }, []);

  if (!fontsLoaded) return null;

  return (
  <>
    <SafeAreaView
      style={{ marginTop: -5, backgroundColor: '#fff'}}
      edges={['top']}
    />

    <LinearGradient
      colors={['#e0f2f1', '#a7d2cd', '#125f5c']}
      style={[styles.container]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 10,
          backgroundColor: '#0f4c5c',
        }}
      />

      <Image
        source={require('./assets/adaptive-logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      <View style={{ flexDirection: 'row' }}>
        {APP_NAME.split('').map((letter, index) => (
          <Animated.Text
            key={index}
            entering={FadeInUp.delay(index * 50)}
            style={[
              styles.appName,
              {
                color: theme.textDark,
                fontSize: fontSize === 'small' ? 24 : fontSize === 'large' ? 34 : 28,
                fontFamily: 'Quicksand_700Bold',
              },
            ]}
          >
            {letter}
          </Animated.Text>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {TAGLINE.split('').map((letter, index) => (
          <Animated.Text
            key={index}
            entering={FadeInUp.delay(index * 30)}
            style={[
              styles.tagline,
              {
                color: theme.textDim,
                fontSize: fontSize === 'small' ? 14 : fontSize === 'large' ? 18 : 16,
                fontFamily: 'Quicksand_500Medium',
                fontStyle: 'italic',
              },
            ]}
          >
            {letter}
          </Animated.Text>
        ))}
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.shadow,
            {
              backgroundColor: '#0f4c5c',
              borderColor: '#f9f9f9',
              borderWidth: 2,
            },
          ]}
          onPress={() => navigation.navigate('Login')}
        >
          <Text
            style={[
              styles.buttonText,
              { color: '#f9f9f9', fontFamily: 'Quicksand_700Bold' },
            ]}
          >
            Log In
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.shadow,
            {
              backgroundColor: '#0f4c5c',
              borderColor: '#f9f9f9',
              borderWidth: 2,
            },
          ]}
          onPress={() => navigation.navigate('SignUp')}
        >
          <Text
            style={[
              styles.buttonText,
              { color: '#f9f9f9', fontFamily: 'Quicksand_700Bold' },
            ]}
          >
            Sign Up
          </Text>
        </TouchableOpacity>
      </View>

      <Toast position="bottom" visibilityTime={3000} />
    </LinearGradient>
  </>
);

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    width: 240,
    height: 240,
    marginBottom: 0,
  },
  appName: {
    textAlign: 'center',
  },
  tagline: {
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 40,
  },
  buttonContainer: {
    width: '100%',
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
  },
});
