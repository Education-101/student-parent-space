import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../lib/auth';
import { t, useLayout } from '../../lib/i18n';
import { colors } from '../../components/ui';

type Icon = keyof typeof Ionicons.glyphMap;
const icon =
  (name: Icon) =>
  ({ color, size }: { color: ColorValue | null; size: number }) => <Ionicons name={name} size={size} color={(color ?? colors.muted) as string} />;

/** Signed in: timetable, absences, notifications, settings. */
export default function TabsLayout() {
  const { user, unread } = useAuth();
  const { rtl } = useLayout();
  if (!user) return <Redirect href="/login" />;
  if (user.mustChangePassword) return <Redirect href="/change-password" />;

  const tabs = [
    { name: 'index', title: t('Timetable'), icon: icon('calendar-outline') },
    { name: 'absences', title: t('Absences'), icon: icon('alert-circle-outline') },
    { name: 'notifications', title: t('Notices'), icon: icon('notifications-outline'), badge: unread > 0 ? unread : undefined },
    { name: 'settings', title: t('Settings'), icon: icon('settings-outline') },
  ];
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        // in Arabic the bar reads right to left: the timetable first, on the right
        tabBarStyle: { backgroundColor: colors.card, direction: rtl ? 'rtl' : 'ltr' },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title, tabBarIcon: tab.icon, tabBarBadge: tab.badge }} />
      ))}
    </Tabs>
  );
}
