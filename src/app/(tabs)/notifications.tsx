import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { dateTime, ltr, shortDate, t, useLayout } from '../../lib/i18n';
import type { Notice } from '../../lib/types';
import { Card, colors, Empty, ErrorBox, Loading, Row, Screen, T, Title } from '../../components/ui';

const LOOK: Record<Notice['kind'], { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }> = {
  ABSENCE: { icon: 'close-circle', color: colors.red, bg: colors.redSoft },
  LATE: { icon: 'time', color: colors.amber, bg: colors.amberSoft },
  EXCLUSION: { icon: 'exit', color: colors.orange, bg: colors.orangeSoft },
  REPORT: { icon: 'construct', color: colors.primary, bg: colors.primarySoft },
};

/** The notice's text: for a lesson, its date in the app's language. */
const bodyOf = (n: Notice) => {
  const d = n.data;
  if (!d?.date) return n.body;
  const lesson = [d.subject, shortDate(d.date), d.startTime && d.endTime ? ltr(`${d.startTime}–${d.endTime}`) : null].filter(Boolean).join(' · ');
  return d.reason ? `${d.reason}\n${lesson}` : lesson;
};

/** What the school sent: absences, late arrivals, times sent out of class. Opening the tab reads them. */
export default function NotificationsScreen() {
  const { refreshUnread } = useAuth();
  const { row } = useLayout();
  const [items, setItems] = useState<Notice[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const r = await request<{ items: Notice[] }>('GET', '/me/notifications');
    if (!r.success) return setError(r.error);
    setError(null);
    setItems(r.data.items);
    // shown as new this time, read from now on
    if (r.data.items.some((n) => !n.readAt)) {
      await request('POST', '/me/notifications/read', {});
      refreshUnread();
    }
  }, [refreshUnread]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title>{t('Notices')}</Title>
      <ErrorBox message={error} />
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty text={t('Nothing yet. The school’s notices appear here.')} />}
      {items?.map((n) => {
        const look = LOOK[n.kind] ?? LOOK.REPORT;
        return (
          <Card key={n.id} style={[{ flexDirection: row, gap: 12, alignItems: 'flex-start' }, !n.readAt ? { borderColor: look.color } : {}]}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={look.icon} size={22} color={look.color} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T bold style={{ flexShrink: 1 }}>
                  {n.title}
                </T>
                {!n.readAt && <View accessibilityLabel={t('New')} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: look.color }} />}
              </Row>
              <T size={14}>{bodyOf(n)}</T>
              <T size={12} muted>
                {dateTime(n.createdAt)}
              </T>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
