import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import CombinedHome from './CombinedHome';
import CombinedConnections from './CombinedConnections';
import CombinedPrompts from './CombinedPrompts';
import CombinedMedia from './CombinedMedia';
import CombinedSettings from './CombinedSettings';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { Text } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { MaterialIcons } from '@expo/vector-icons';
import { FontStyles } from './FontStyles';

const Tab = createBottomTabNavigator();

export default function CombinedTabs() {
  const { fontSize } = useFontSize();
  const { theme } = useTheme();

  const iconSize = 26;

  const getColor = (focused) => (focused ? theme.primary : theme.textFaint);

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
        name="CombinedHome"
        component={CombinedHome}
        options={{
          tabBarIcon: animatedIcon('home'),
          tabBarLabel: tabLabel('Home'),
        }}
      />
      <Tab.Screen
        name="CombinedConnections"
        component={CombinedConnections}
        options={{
          tabBarIcon: animatedIcon('group'),
          tabBarLabel: tabLabel('Connect'),
        }}
      />
      <Tab.Screen
        name="CombinedPrompts"
        component={CombinedPrompts}
        options={{
          tabBarIcon: animatedIcon('question-answer'),
          tabBarLabel: tabLabel('Prompts'),
        }}
      />
      <Tab.Screen
        name="CombinedMedia"
        component={CombinedMedia}
        options={{
          tabBarIcon: animatedIcon('video-library'),
          tabBarLabel: tabLabel('Media'),
        }}
      />
      <Tab.Screen
        name="CombinedSettings"
        component={CombinedSettings}
        options={{
          tabBarIcon: animatedIcon('settings'),
          tabBarLabel: tabLabel('Settings'),
        }}
      />
    </Tab.Navigator>
  );
}
