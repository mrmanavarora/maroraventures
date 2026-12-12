import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { Platform, StyleSheet, type ColorValue } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedColor, useTheme } from '../../theme/ThemeProvider';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

function TabBarBackground() {
  const bg = useAnimatedColor('tabBar');
  return <Animated.View style={[StyleSheet.absoluteFill, bg]} />;
}

export default function TabsLayout() {
  const theme = useTheme();
  const { colors } = theme;

  const icon =
    (name: IconName, focusedName?: IconName) =>
    ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => (
      <MaterialCommunityIcons name={focused && focusedName ? focusedName : name} color={color as string} size={size} />
    );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarBackground: () => <TabBarBackground />,
        tabBarLabelStyle: { fontWeight: '600' },
        tabBarAllowFontScaling: true,
        tabBarStyle: {
          borderTopColor: colors.border,
          ...Platform.select({
            ios: { shadowColor: colors.shadow, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: -2 } },
            android: { elevation: 8 },
          }),
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Debts',
          tabBarIcon: icon('credit-card-outline', 'credit-card'),
          tabBarAccessibilityLabel: 'Debts tab',
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{ title: 'Plan', tabBarIcon: icon('calendar-month-outline', 'calendar-month'), tabBarAccessibilityLabel: 'Plan tab' }}
      />
      <Tabs.Screen
        name="compare"
        options={{ title: 'Compare', tabBarIcon: icon('scale-balance'), tabBarAccessibilityLabel: 'Compare tab' }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarIcon: icon(theme.mode === 'avalanche' ? 'flag-outline' : 'snowman', theme.mode === 'avalanche' ? 'flag' : 'snowman'),
          tabBarAccessibilityLabel: 'Progress tab',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Settings', tabBarIcon: icon('cog-outline', 'cog'), tabBarAccessibilityLabel: 'Settings tab' }}
      />
    </Tabs>
  );
}
