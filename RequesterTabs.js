import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import RequesterHome from './RequesterHome';
import RequesterPrompts from './RequesterPrompts';
import RequesterMedia from './RequesterMedia';
import RequesterSettings from './RequesterSettings';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { useRoute } from '@react-navigation/native';
import { Text } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { MaterialIcons } from '@expo/vector-icons';
import { FontStyles } from './FontStyles';

const Tab = createBottomTabNavigator();

export default function RequesterTabs() {
  const { fontSize } = useFontSize();
  const { theme } = useTheme();
  const route = useRoute();
  const { uid } = route.params || {};

  const iconSize = 26;

  const getColor = (focused) =>
    focused ? theme.primary : theme.textFaint;

  const animatedIcon = (name) => ({ focused }) => (
    <Animatable.View animation={focused ? 'bounceIn' : undefined} duration={500}>
      <MaterialIcons name={name} size={iconSize} color={getColor(focused)} />
    </Animatable.View>
  );

  const tabLabel = (label) => ({ focused }) => (
    <Text
      style={[
        FontStyles.medium,
        {
          color: getColor(focused),
          fontSize: fontSize === 'small' ? 10 : fontSize === 'large' ? 14 : 12,
          marginTop: 2,
        },
      ]}
    >
      {label}
    </Text>
  );

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 70,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: theme.background,
          borderTopColor: theme.border,
        },
        tabBarIconStyle: {
          marginTop: -6,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        options={{
          tabBarIcon: animatedIcon('home'),
          tabBarLabel: tabLabel('Home'),
        }}
      >
        {(props) => <RequesterHome {...props} uid={uid} />}
      </Tab.Screen>
      <Tab.Screen
        name="Prompts"
        options={{
          tabBarIcon: animatedIcon('question-answer'),
          tabBarLabel: tabLabel('Prompts'),
        }}
      >
        {(props) => <RequesterPrompts {...props} uid={uid} />}
      </Tab.Screen>
      <Tab.Screen
        name="Media"
        options={{
          tabBarIcon: animatedIcon('video-library'),
          tabBarLabel: tabLabel('Media'),
        }}
      >
        {(props) => <RequesterMedia {...props} uid={uid} />}
      </Tab.Screen>
      <Tab.Screen
        name="Settings"
        options={{
          tabBarIcon: animatedIcon('settings'),
          tabBarLabel: tabLabel('Settings'),
        }}
      >
        {(props) => <RequesterSettings {...props} uid={uid} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}
