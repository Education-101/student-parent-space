import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { t, useLayout } from '../lib/i18n';
import type { Space } from '../lib/types';
import LanguagePicker from '../components/LanguagePicker';
import { Button, Card, colors, ErrorBox, Field, Row, T } from '../components/ui';

/** Filled in for the demo accounts, in development builds only. */
const DEMO: Record<Space, { login: string; password: string }> | null = __DEV__
  ? { student: { login: 'student@demo.school', password: 'demo-password' }, parent: { login: 'parent@demo.school', password: 'demo-password' } }
  : null;

const SPACES: { id: Space; icon: keyof typeof Ionicons.glyphMap; label: string; hint: string }[] = [
  { id: 'student', icon: 'school-outline', label: 'Student space', hint: 'Your timetable and absences' },
  { id: 'parent', icon: 'people-outline', label: 'Parent space', hint: 'Follow your children' },
];

/** First the space (student or parent), then the sign-in name and password. */
export default function Login() {
  const { user, signIn } = useAuth();
  const { row } = useLayout();
  const [space, setSpace] = useState<Space>('parent');
  const [login, setLogin] = useState(DEMO?.parent.login ?? '');
  const [password, setPassword] = useState(DEMO?.parent.password ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showServer, setShowServer] = useState(false);
  const [server, setServer] = useState(api.server());

  if (user) return <Redirect href="/" />;

  const choose = (next: Space) => {
    setSpace(next);
    setError(null);
    if (DEMO) {
      setLogin(DEMO[next].login);
      setPassword(DEMO[next].password);
    }
  };

  const submit = async () => {
    setBusy(true);
    if (server !== api.server()) await api.setServer(server);
    const problem = await signIn(space, login.trim(), password);
    setBusy(false);
    setError(problem);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
          <Row style={{ justifyContent: 'space-between' }}>
            <Row>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="book" size={22} color="#fff" />
              </View>
              <T size={20} bold>
                EduManage
              </T>
            </Row>
            <LanguagePicker compact />
          </Row>

          <View style={{ marginTop: 8 }}>
            <T size={26} bold>
              {t('Welcome')}
            </T>
            <T muted>{t('Choose your space, then sign in with the details your school gave you.')}</T>
          </View>

          <View style={{ flexDirection: row, gap: 12 }}>
            {SPACES.map((s) => {
              const on = space === s.id;
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => choose(s.id)}
                  style={{
                    flex: 1,
                    padding: 14,
                    borderRadius: 16,
                    borderWidth: 2,
                    borderColor: on ? colors.primary : colors.line,
                    backgroundColor: on ? colors.primarySoft : colors.card,
                    gap: 6,
                  }}
                >
                  <Ionicons name={s.icon} size={28} color={on ? colors.primary : colors.muted} />
                  <T bold color={on ? colors.primary : colors.text}>
                    {t(s.label)}
                  </T>
                  <T size={12} muted>
                    {t(s.hint)}
                  </T>
                </Pressable>
              );
            })}
          </View>

          <Card style={{ gap: 14 }}>
            <Field
              label={t('Sign-in name')}
              placeholder={t('Phone number or email')}
              value={login}
              onChangeText={setLogin}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
            />
            <Field label={t('Password')} value={password} onChangeText={setPassword} secureTextEntry textContentType="password" onSubmitEditing={submit} />
            <ErrorBox message={error} />
            <Button title={t('Sign in')} onPress={submit} busy={busy} disabled={!login.trim() || !password} />
          </Card>

          <Pressable onPress={() => setShowServer(!showServer)} accessibilityRole="button">
            <Text style={{ color: colors.muted, textAlign: 'center', fontSize: 13 }}>
              {t('School server')}: {api.server()} {showServer ? '▴' : '▾'}
            </Text>
          </Pressable>
          {showServer && (
            <Card>
              <Field
                label={t('School server address')}
                value={server}
                onChangeText={setServer}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder="http://192.168.1.10:4000"
              />
              <T size={12} muted>
                {t('Ask your school for it. It is saved for next time.')}
              </T>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
