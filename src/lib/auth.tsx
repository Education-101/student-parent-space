import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api, request } from './api';
import { registerForPush, unregisterPush } from './push';
import type { Child, Space, User } from './types';

/**
 * Who is signed in, their children (a student: themself), the child the app
 * is showing, and the number of unread notifications.
 */
type Ctx = {
  ready: boolean;
  user: User | null;
  children: Child[];
  child: Child | null;
  setChildId: (id: number) => void;
  unread: number;
  refreshUnread: () => void;
  signIn: (space: Space, login: string, password: string) => Promise<string | null>;
  /** the school's one-time password was just typed: no need to ask for it again */
  knowsCurrentPassword: boolean;
  /** `current` may be empty when the app already knows it */
  changePassword: (current: string, next: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Ctx>(null as unknown as Ctx);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children: content }) => {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [kids, setKids] = useState<Child[]>([]);
  const [childId, setChildId] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);
  // kept in memory only, between signing in and choosing a new password
  const oneTimePassword = useRef<string | null>(null);

  const forget = useCallback(async () => {
    await api.setToken(null);
    setUser(null);
    setKids([]);
    setChildId(null);
    setUnread(0);
  }, []);

  const loadChildren = useCallback(async () => {
    const r = await request<Child[]>('GET', '/me/children');
    if (r.success) {
      setKids(r.data);
      setChildId((id) => (id && r.data.some((c) => c.id === id) ? id : (r.data[0]?.id ?? null)));
    }
  }, []);

  const refreshUnread = useCallback(async () => {
    const r = await request<{ unread: number }>('GET', '/me/notifications');
    if (r.success) setUnread(r.data.unread);
  }, []);

  // start: a saved sign-in still valid?
  useEffect(() => {
    api.onExpired(() => {
      forget();
    });
    (async () => {
      if (await api.load()) {
        const me = await request<User>('GET', '/auth/me');
        // (an expired sign-in answers 401, which signs out through onExpired)
        if (me.success && (me.data.role === 'STUDENT' || me.data.role === 'PARENT')) {
          setUser(me.data);
          await loadChildren();
        }
      }
      setReady(true);
    })();
  }, [forget, loadChildren]);

  // once signed in: notifications on this phone, and the unread count kept fresh
  useEffect(() => {
    if (!user || user.mustChangePassword) return;
    registerForPush();
    refreshUnread();
    const timer = setInterval(refreshUnread, 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnread();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [user, refreshUnread]);

  const signIn = useCallback(
    async (space: Space, login: string, password: string) => {
      const r = await request<{ token: string; user: User }>('POST', '/auth/login', { email: login, password, space });
      if (!r.success) return r.error;
      await api.setToken(r.data.token);
      oneTimePassword.current = r.data.user.mustChangePassword ? password : null;
      setUser(r.data.user);
      await loadChildren();
      return null;
    },
    [loadChildren],
  );

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const r = await request<null>('PUT', '/auth/password', { currentPassword: currentPassword || oneTimePassword.current || '', newPassword });
    if (!r.success) return r.error;
    oneTimePassword.current = null;
    setUser((u) => u && { ...u, mustChangePassword: false });
    return null;
  }, []);

  const signOut = useCallback(async () => {
    await unregisterPush();
    await request('POST', '/auth/logout');
    oneTimePassword.current = null;
    await forget();
  }, [forget]);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      user,
      children: kids,
      child: kids.find((c) => c.id === childId) ?? null,
      setChildId,
      unread,
      refreshUnread,
      signIn,
      knowsCurrentPassword: !!user?.mustChangePassword && oneTimePassword.current !== null,
      changePassword,
      signOut,
    }),
    [ready, user, kids, childId, unread, refreshUnread, signIn, changePassword, signOut],
  );
  return <AuthContext.Provider value={value}>{content}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
