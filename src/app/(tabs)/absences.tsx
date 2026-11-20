import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ltr, shortDate, t, useLayout } from '../../lib/i18n';
import type { History } from '../../lib/types';
import ChildBar from '../../components/ChildBar';
import { Card, colors, Empty, ErrorBox, Loading, Pill, Row, Screen, T } from '../../components/ui';

type Tab = 'absences' | 'exclusions';

const Stat: React.FC<{ value: number; label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> = ({ value, label, color, bg, icon }) => (
  <View style={{ flex: 1, backgroundColor: bg, borderRadius: 16, padding: 12, gap: 4 }}>
    <Ionicons name={icon} size={20} color={color} />
    <Text style={{ fontSize: 24, fontWeight: '800', color }}>{value}</Text>
    <T size={12} color={color}>
      {label}
    </T>
  </View>
);

/** Absences, late arrivals, and times sent out of class with the teacher's reason. */
export default function AbsencesScreen() {
  const { child } = useAuth();
  const { row } = useLayout();
  const [data, setData] = useState<History | null>(null);
  const [tab, setTab] = useState<Tab>('absences');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!child) return;
    const r = await request<History>('GET', `/me/students/${child.id}/attendance`);
    if (!r.success) return setError(r.error);
    setError(null);
    setData(r.data);
  }, [child]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const tabButton = (id: Tab, label: string) => (
    <Pressable
      key={id}
      accessibilityRole="tab"
      accessibilityState={{ selected: tab === id }}
      onPress={() => setTab(id)}
      style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: tab === id ? colors.card : 'transparent' }}
    >
      <Text style={{ fontWeight: tab === id ? '700' : '500', color: tab === id ? colors.text : colors.muted }}>{label}</Text>
    </Pressable>
  );

  return (
    <Screen header={<ChildBar />} refreshing={refreshing} onRefresh={refresh}>
      <ErrorBox message={error} />
      {!data && !error && <Loading />}
      {data && (
        <>
          <View style={{ flexDirection: row, gap: 10 }}>
            <Stat value={data.totals.absent} label={t('Absences')} color={colors.red} bg={colors.redSoft} icon="close-circle-outline" />
            <Stat value={data.totals.late} label={t('Late arrivals')} color={colors.amber} bg={colors.amberSoft} icon="time-outline" />
            <Stat value={data.totals.exclusions} label={t('Sent out of class')} color={colors.orange} bg={colors.orangeSoft} icon="exit-outline" />
          </View>
          <T size={13} muted>
            {t('Present at {n} lessons recorded by the teachers.', { n: data.totals.present })}
          </T>

          <View style={{ flexDirection: row, backgroundColor: colors.line, borderRadius: 12, padding: 3 }}>
            {tabButton('absences', t('Absences and late arrivals'))}
            {tabButton('exclusions', t('Sent out of class'))}
          </View>

          {tab === 'absences' ? (
            data.attendance.length === 0 ? (
              <Empty text={t('No absences. Well done!')} />
            ) : (
              data.attendance.map((m) => (
                <Card key={m.id}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T bold>{m.subject?.name ?? '—'}</T>
                    {m.status === 'ABSENT' ? (
                      <Pill label={t('Absent')} color={colors.red} bg={colors.redSoft} />
                    ) : (
                      <Pill label={t('Late')} color={colors.amber} bg={colors.amberSoft} />
                    )}
                  </Row>
                  <T size={13} muted>
                    {shortDate(m.date)} · {ltr(`${m.startTime}–${m.endTime}`)} · {m.teacher?.name ?? '—'}
                  </T>
                  {m.note ? <T size={13}>{m.note}</T> : null}
                </Card>
              ))
            )
          ) : data.exclusions.length === 0 ? (
            <Empty text={t('Never sent out of class.')} />
          ) : (
            data.exclusions.map((x) => (
              <Card key={x.id} style={{ borderColor: '#FED7AA' }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T bold>{x.subject?.name ?? '—'}</T>
                  <T size={12} muted>
                    {shortDate(x.date)} · {x.startTime}
                  </T>
                </Row>
                <T size={13} muted>
                  {t('Teacher: {name}', { name: x.teacher?.name ?? '—' })}
                </T>
                <View style={{ backgroundColor: colors.orangeSoft, borderRadius: 10, padding: 10, gap: 2 }}>
                  <T size={12} bold color={colors.orange}>
                    {t('Reason')}
                  </T>
                  <T>{x.reason}</T>
                  {x.note ? <T size={13} muted>{x.note}</T> : null}
                </View>
              </Card>
            ))
          )}
        </>
      )}
    </Screen>
  );
}
