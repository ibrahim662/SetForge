import React, { useCallback } from 'react';
import { Tabs } from 'expo-router';
import { View, Text, Pressable, Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTheme } from '@/shared/design/theme';
import { getStartupBackgroundColorSync } from '@/shared/design/startupTheme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ─── Spring configs ──────────────────────────────────────────────────
const SPRING_PRESS = { damping: 20, stiffness: 400, mass: 0.8 };
const SPRING_RELEASE = { damping: 15, stiffness: 300 };

// ─── Icon components (outline + filled, color-aware) ─────────────────
function HomeOutline({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V9.5z"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}
function HomeFilled({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V9.5z"
        fill={color} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function DumbbellOutline({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 6.5h11M6.5 17.5h11M3 9.5h3v5H3v-5zM18 9.5h3v5h-3v-5zM6.5 6.5v11M17.5 6.5v11"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}
function DumbbellFilled({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 6.5h11M6.5 17.5h11M3 9.5h3v5H3v-5zM18 9.5h3v5h-3v-5zM6.5 6.5v11M17.5 6.5v11"
        stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function ChartOutline({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M18 20V10M12 20V4M6 20v-6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
function ChartFilled({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M18 20V10M12 20V4M6 20v-6" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function BookOutline({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 016.5 22H20V2H6.5A2.5 2.5 0 004 4.5v15z"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}
function BookFilled({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 016.5 22H20V2H6.5A2.5 2.5 0 004 4.5v15z"
        fill="rgba(0,0,0,0.05)" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function GearOutline({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M12 15a3 3 0 100-6 3 3 0 000 6z" stroke={color} strokeWidth={1.8} />
      <Path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        stroke={color} strokeWidth={1.8}
      />
    </Svg>
  );
}
function GearFilled({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M12 15a3 3 0 100-6 3 3 0 000 6z" fill={color} stroke={color} strokeWidth={1.8} />
      <Path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        fill="rgba(0,0,0,0.1)" stroke={color} strokeWidth={1.8}
      />
    </Svg>
  );
}

// ─── Tab item definitions ────────────────────────────────────────────
const TAB_ITEMS = [
  { key: 'index', OutlineIcon: HomeOutline, FilledIcon: HomeFilled },
  { key: 'workout', OutlineIcon: DumbbellOutline, FilledIcon: DumbbellFilled },
  { key: 'progress', OutlineIcon: ChartOutline, FilledIcon: ChartFilled },
  { key: 'library', OutlineIcon: BookOutline, FilledIcon: BookFilled },
  { key: 'settings', OutlineIcon: GearOutline, FilledIcon: GearFilled },
] as const;

// ─── Single tab button ───────────────────────────────────────────────
interface TabButtonProps {
  label: string;
  isFocused: boolean;
  activeColor: string;
  inactiveColor: string;
  glowColor: string;
  OutlineIcon: React.FC<{ color: string }>;
  FilledIcon: React.FC<{ color: string }>;
  onPress: () => void;
  onLongPress: () => void;
}

const TabButton = React.memo(function TabButton({
  label,
  isFocused,
  activeColor,
  inactiveColor,
  glowColor,
  OutlineIcon,
  FilledIcon,
  onPress,
  onLongPress,
}: TabButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.85, SPRING_PRESS);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, SPRING_RELEASE);
  }, [scale]);

  return (
    <AnimatedPressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.tabButton, animatedStyle]}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
    >
      {isFocused && <View style={[styles.glowDot, { backgroundColor: glowColor }]} />}
      <View style={styles.iconWrap}>
        {isFocused
          ? <FilledIcon color={activeColor} />
          : <OutlineIcon color={inactiveColor} />}
      </View>
      <Text
        style={[styles.label, { color: isFocused ? activeColor : inactiveColor }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
});

// ─── Custom tab bar ──────────────────────────────────────────────────
function ForgeTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { resolved, tokens } = useTheme();
  const activeColor = tokens['accent'];
  const inactiveColor = tokens['text-tertiary'];
  const glowColor = tokens['accent-muted'];
  const barBg = resolved === 'light' ? tokens['bg-secondary'] : '#0F0F0F';
  const barOverlayColor = resolved === 'light' ? 'rgba(235,235,230,0.85)' : 'rgba(15,15,15,0.65)';
  const barBorderColor = resolved === 'light' ? tokens['border-default'] : 'rgba(255,255,255,0.06)';

  const TAB_LABELS = [
    t('tabs.home'),
    t('tabs.workout'),
    t('tabs.progress'),
    t('tabs.library'),
    t('tabs.settings'),
  ];

  const barContent = (
    <View style={[styles.barInner, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const tabItem = TAB_ITEMS[index];
        if (!tabItem) return null;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <TabButton
            key={route.key}
            label={TAB_LABELS[index] ?? options.title ?? route.name}
            isFocused={isFocused}
            activeColor={activeColor}
            inactiveColor={inactiveColor}
            glowColor={glowColor}
            OutlineIcon={tabItem.OutlineIcon}
            FilledIcon={tabItem.FilledIcon}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        );
      })}
    </View>
  );

  // iOS: frosted glass. Android: solid surface.
  if (Platform.OS === 'ios') {
    return (
      <View style={[styles.barOuter, { borderTopColor: barBorderColor }]}>
        <BlurView intensity={40} tint={resolved === 'light' ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: barOverlayColor }]} />
        {barContent}
      </View>
    );
  }

  return (
    <View style={[styles.barOuter, { backgroundColor: barBg, borderTopColor: barBorderColor }]}>
      {barContent}
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  barOuter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  barInner: {
    flexDirection: 'row',
    paddingTop: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  iconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowDot: {
    position: 'absolute',
    top: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  label: {
    fontFamily: 'DM_Sans_500Medium',
    fontSize: 10,
    marginTop: 2,
    letterSpacing: 0.2,
  },
});

// ─── Layout ──────────────────────────────────────────────────────────
export default function TabLayout() {
  const startupBg = getStartupBackgroundColorSync();

  return (
    <Tabs
      tabBar={(props) => <ForgeTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        animation: 'fade',
        sceneStyle: { backgroundColor: startupBg },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="workout" />
      <Tabs.Screen name="progress" />
      <Tabs.Screen name="library" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
