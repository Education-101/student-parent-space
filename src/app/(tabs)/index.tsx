import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { getLanguage, t, useLayout } from '../../lib/i18n';
import type { Lesson, Week } from '../../lib/types';
import ChildBar from '../../components/ChildBar';
import { Card, colors, Empty, ErrorBox, Loading, Pill, Row, Screen, T, WeekBadge } from '../../components/ui';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const LOCALE = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN' } as const;
const label = (date: string, opts: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00`).toLocaleDateString(LOCALE[getLanguage()], opts);
const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** One lesson: time on the side, subject, teacher and room. */
const LessonCard: React.FC<{ lesson: Lesson; now: boolean }> = ({ lesson, now }) => {
  const { row } = useLayout();
  return (
    <Card style={[{ flexDirection: row, gap: 14, alignItems: 'stretch' }, now ? { borderColor: colors.primary, borderWidth: 2 } : {}]}>
      <View style={{ width: 54, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>{lesson.startTime}</Text>
        <Text style={{ color: colors.faint, fontSize: 12 }}>{lesson.endTime}</Text>
      </View>
      <View style={{ width: 3, borderRadius: 2, backgroundColor: now ? colors.primary : colors.primarySoft }} />
      <View style={{ flex: 1, gap: 3 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold size={16} style={{ flexShrink: 1 }}>
            {lesson.subject?.name ?? '—'}
          </T>
          {now ? <Pill label={t('Now')} color="#fff" bg={colors.primary} /> : lesson.week !== 'EVERY' ? <WeekBadge week={lesson.week} label={t('Week {w}', { w: lesson.week })} /> : null}
        </Row>
        <Row gap={6}>
          <Ionicons name="person-outline" size={14} color={colors.muted} />
          <T size={13} muted>
            {lesson.teacher?.name ?? '—'}
          </T>
        </Row>
        {lesson.classroom && (
          <Row gap={6}>
            <Ionicons name="location-outline" size={14} color={colors.muted} />
            <T size={13} muted>
              {lesson.classroom.code ? `${lesson.classroom.code} · ${lesson.classroom.name}` : lesson.classroom.name}
            </T>
          </Row>
        )}
      </View>
    </Card>
  );
};

/** The class's week, one day at a time; today first. */
export default function TimetableScreen() {
  const { child } = useAuth();
  const { row, rtl } = useLayout();
  const today = ymd(new Date());
  const [weekOf, setWeekOf] = useState(today);
  const [day, setDay] = useState<string | null>(null);
  const [data, setData] = useState<Week | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!child) return;
    const r = await request<Week>('GET', `/me/students/${child.id}/timetable?date=${weekOf}`);
    if (!r.success) return setError(r.error);
    setError(null);
    setData(r.data);
    // today if it's a school day of this week, else the first school day
    setDay((current) => {
      const dates = r.data.days.map((d) => addDays(r.data.monday, d));
      if (current && dates.includes(current)) return current;
      return dates.includes(today) ? today : (dates[0] ?? null);
    });
  }, [child, weekOf, today]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const dayIndex = data && day ? Math.round((new Date(`${day}T00:00:00`).getTime() - new Date(`${data.monday}T00:00:00`).getTime()) / 86400000) : -1;
  const lessons = data?.lessons.filter((l) => l.dayOfWeek === dayIndex) ?? [];
  const time = nowHHMM();
  const isNow = (l: Lesson) => day === today && l.startTime <= time && time < l.endTime;
  const shiftWeek = (n: number) => {
    setDay(null);
    setWeekOf(addDays(data?.monday ?? weekOf, 7 * n));
  };

  return (
    <Screen header={<ChildBar />} refreshing={refreshing} onRefresh={refresh}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Previous week')} onPress={() => shiftWeek(-1)} hitSlop={10}>
          <Ionicons name={rtl ? 'chevron-forward' : 'chevron-back'} size={24} color={colors.primary} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <T bold size={17} style={{ textAlign: 'center' }}>
            {data ? t('Week of {date}', { date: label(data.monday, { day: 'numeric', month: 'long' }) }) : t('Timetable')}
          </T>
          {data && (
            <View style={{ alignItems: 'center', gap: 2, marginTop: 4 }}>
              <WeekBadge week={data.week} label={t('Week {w}', { w: data.week })} />
              {data.monday <= today && today <= addDays(data.monday, 6) && (
                <T size={12} muted style={{ textAlign: 'center' }}>
                  {t('this week')}
                </T>
              )}
            </View>
          )}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Next week')} onPress={() => shiftWeek(1)} hitSlop={10}>
          <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={24} color={colors.primary} />
        </Pressable>
      </Row>

      <ErrorBox message={error} />
      {!data && !error && <Loading />}

      {data && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: row, gap: 8 }}>
            {data.days.map((d) => {
              const date = addDays(data.monday, d);
              const on = date === day;
              return (
                <Pressable
                  key={d}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setDay(date)}
                  style={{
                    width: 56,
                    paddingVertical: 8,
                    borderRadius: 14,
                    alignItems: 'center',
                    backgroundColor: on ? colors.primary : colors.card,
                    borderWidth: 1,
                    borderColor: date === today && !on ? colors.primary : on ? colors.primary : colors.line,
                  }}
                >
                  <Text style={{ color: on ? '#fff' : colors.muted, fontSize: 12 }}>{label(date, { weekday: 'short' })}</Text>
                  <Text style={{ color: on ? '#fff' : colors.text, fontWeight: '700', fontSize: 17 }}>{label(date, { day: 'numeric' })}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {day && (
            <T bold muted>
              {label(day, { weekday: 'long', day: 'numeric', month: 'long' })}
            </T>
          )}
          {!data.published ? (
            <Empty text={t('The school has not published the timetable yet. It appears here as soon as it does.')} />
          ) : !child?.class ? (
            <Empty text={t('Not in a class yet: the timetable appears once the school places the student in a class.')} />
          ) : lessons.length === 0 ? (
            <Empty text={t('No lessons this day.')} />
          ) : (
            lessons.map((l) => <LessonCard key={l.id} lesson={l} now={isNow(l)} />)
          )}
        </>
      )}
    </Screen>
  );
}
