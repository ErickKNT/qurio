import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { resolveFallbackAvatarUrl, buildDicebearAvatarUrl } from '@/lib/avatar';
import { UserProfile } from '@/types';
import { persistence } from '@/lib/persistence';
import { api } from '@/lib/api';

export interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isCloudAuth: boolean;
  isDemoMode: boolean;
  isPasswordRecovery: boolean;
  guestSyncCount: number;
  providerAvatarUrl: string | null;
  clearPasswordRecovery: () => void;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signInWithOAuth: (provider: 'github' | 'google') => Promise<{ success: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
    username: string
  ) => Promise<{ success: boolean; error?: string; message?: string; isDemo?: boolean; emailConfirmed?: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string; message?: string; isDemo?: boolean }>;
  updatePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ success: boolean; error?: string } | void>;
  refreshProfile: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [guestSyncCount, setGuestSyncCount] = useState(0);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  // Obtiene o crea el perfil en la tabla user_profiles de Supabase
  const fetchProfile = useCallback(async (userId: string, userMetadata?: Record<string, any>) => {
    try {
      const { data, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (data) {
        const oauthUsername =
          userMetadata?.username ||
          userMetadata?.user_name ||
          userMetadata?.preferred_username ||
          `user_${userId.substring(0, 6)}`;
        const oauthDisplayName =
          userMetadata?.display_name || userMetadata?.full_name || userMetadata?.name || data.username;
        const fallbackAvatar = resolveFallbackAvatarUrl(data.username || oauthUsername, userMetadata);

        const loadedProfile: UserProfile = {
          id: data.id,
          username: data.username || oauthUsername,
          full_name: data.display_name || oauthDisplayName,
          avatar_url: data.avatar_url || fallbackAvatar,
          bio: data.bio || '',
          total_xp: data.xp ?? 0,
          current_level: data.level ?? 1,
          current_streak_days: data.current_streak_days ?? 0,
          max_streak_days: data.max_streak_days ?? 0,
          preferred_theme: 'dark',
          created_at: data.created_at || new Date().toISOString(),
        };
        setProfile(loadedProfile);
        persistence.updateProfile(userId, loadedProfile, false);
        return;
      }

      // Si no existe aún en user_profiles (ej. primer login sin trigger o primer login OAuth)
      if (profileError || !data) {
        const username =
          userMetadata?.username ||
          userMetadata?.user_name ||
          userMetadata?.preferred_username ||
          userMetadata?.display_name ||
          userMetadata?.full_name ||
          userMetadata?.name ||
          `dev_${userId.substring(0, 6)}`;
        const displayName =
          userMetadata?.display_name || userMetadata?.full_name || userMetadata?.name || username;
        const fallbackAvatar = resolveFallbackAvatarUrl(username, userMetadata);

        const newProfileData = {
          id: userId,
          username,
          display_name: displayName,
          avatar_url: null,
          xp: 0,
          level: 1,
          current_streak_days: 1,
          max_streak_days: 1,
        };

        const { data: created } = await supabase
          .from('user_profiles')
          .insert(newProfileData)
          .select()
          .maybeSingle();

        const finalProfile: UserProfile = {
          id: userId,
          username: created?.username || username,
          full_name: created?.display_name || displayName,
          avatar_url: created?.avatar_url || fallbackAvatar,
          bio: created?.bio || '',
          total_xp: created?.xp ?? 0,
          current_level: created?.level ?? 1,
          current_streak_days: created?.current_streak_days ?? 1,
          max_streak_days: created?.max_streak_days ?? 1,
          preferred_theme: 'dark',
          created_at: created?.created_at || new Date().toISOString(),
        };

        setProfile(finalProfile);
        persistence.updateProfile(userId, finalProfile, false);
      }
    } catch (err: any) {
      console.warn('Error al sincronizar perfil de Supabase:', err);
    }
  }, []);

  // 1. Inicialización de sesión y escucha de eventos de Supabase Auth
  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Modo local offline
      const local = persistence.getLocalProfile();
      if (local && local.username) {
        setProfile(local as UserProfile);
      }
      setLoading(false);
      return;
    }

    let isMounted = true;

    // A. Verificar token_hash en query string si proviene de plantilla OTP/custom, luego obtener sesión
    const initializeSession = async () => {
      if (typeof window !== 'undefined') {
        const searchParams = new URLSearchParams(window.location.search);
        const tokenHash = searchParams.get('token_hash');
        const linkType = searchParams.get('type');
        if (tokenHash && (linkType === 'recovery' || linkType === 'signup' || linkType === 'email' || linkType === 'email_change')) {
          const { data: verifyData, error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: linkType,
          });
          if (!isMounted) return;
          if (verifyError) {
            setError(verifyError.message);
          } else if (verifyData.session) {
            if (linkType === 'recovery') {
              setIsPasswordRecovery(true);
            }
            searchParams.delete('token_hash');
            searchParams.delete('type');
            const remainingSearch = searchParams.toString();
            const cleanUrl = `${window.location.pathname}${remainingSearch ? `?${remainingSearch}` : ''}${window.location.hash}`;
            window.history.replaceState(window.history.state, '', cleanUrl);
          }
        }
      }

      const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
      if (!isMounted) return;

      if (sessionError) {
        setError(sessionError.message);
      }
      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        fetchProfile(currentSession.user.id, currentSession.user.user_metadata);
      } else {
        setProfile(null);
      }
      setLoading(false);
    };

    initializeSession();

    // B. Listener reactivo de cambios de autenticación
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!isMounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        if (newSession?.user) {
          await fetchProfile(newSession.user.id, newSession.user.user_metadata);
        }
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (event === 'USER_UPDATED') {
          setIsPasswordRecovery(false);
        }
        if (newSession?.user) {
          await fetchProfile(newSession.user.id, newSession.user.user_metadata);
          if (event === 'SIGNED_IN') {
            persistence.syncGuestProgress(newSession.user.id, (exId, sql, hints) =>
              api.submitSolution(exId, sql, hints)
            ).then((res) => {
              if (res.syncedCount > 0) {
                fetchProfile(newSession.user.id, newSession.user.user_metadata);
                setGuestSyncCount((prev) => prev + 1);
              }
            });
          }
        }
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
        setProfile(null);
        persistence.clearUserSessionStorage();
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // Iniciar Sesión con Correo y Contraseña
  const signIn = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setError(null);
    if (!isSupabaseConfigured) {
      // Modo Local Demo
      const demoUser: UserProfile = {
        id: 'local-user',
        username: email.split('@')[0],
        full_name: email.split('@')[0],
        avatar_url: buildDicebearAvatarUrl(email.split('@')[0]),
        total_xp: 50,
        current_level: 1,
        current_streak_days: 1,
        max_streak_days: 1,
        preferred_theme: 'dark',
        created_at: new Date().toISOString(),
      };
      setProfile(demoUser);
      persistence.updateProfile(demoUser.id, demoUser);
      return { success: true };
    }

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      let friendlyMsg = signInError.message;
      const lower = signInError.message.toLowerCase();
      if (lower.includes('invalid login credentials')) {
        friendlyMsg = 'Correo o contraseña incorrectos. Verifica tus credenciales.';
      } else if (lower.includes('email not confirmed')) {
        friendlyMsg = 'Tu cuenta aún no ha sido confirmada. Revisa tu bandeja de entrada o spam para activarla antes de iniciar sesión.';
      }

      setError(friendlyMsg);
      return { success: false, error: friendlyMsg };
    }

    if (data.session && data.user) {
      setSession(data.session);
      setUser(data.user);
      await fetchProfile(data.user.id, data.user.user_metadata);
    }

    return { success: true };
  };

  // Iniciar Sesión con OAuth (GitHub / Google)
  const signInWithOAuth = async (
    provider: 'github' | 'google'
  ): Promise<{ success: boolean; error?: string }> => {
    setError(null);
    if (!isSupabaseConfigured) {
      const msg = 'El inicio de sesión con OAuth requiere configurar Supabase en apps/web/.env.';
      setError(msg);
      return { success: false, error: msg };
    }

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });

      if (oauthError) {
        const lower = oauthError.message.toLowerCase();
        const friendlyMsg =
          lower.includes('not enabled') || lower.includes('unsupported provider')
            ? `El proveedor ${provider === 'github' ? 'GitHub' : 'Google'} aún no está habilitado en Supabase Auth; puedes acceder con tu correo.`
            : oauthError.message;
        setError(friendlyMsg);
        return { success: false, error: friendlyMsg };
      }

      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'No se pudo iniciar la autenticación OAuth.';
      setError(msg);
      return { success: false, error: msg };
    }
  };

  // Crear Cuenta / Registro
  const signUp = async (
    email: string,
    password: string,
    username: string
  ): Promise<{ success: boolean; error?: string; message?: string; isDemo?: boolean; emailConfirmed?: boolean }> => {
    setError(null);
    if (!isSupabaseConfigured) {
      const demoUser: UserProfile = {
        id: 'local-user',
        username: username.trim() || email.split('@')[0],
        full_name: username.trim(),
        avatar_url: buildDicebearAvatarUrl(username.trim()),
        total_xp: 0,
        current_level: 1,
        current_streak_days: 1,
        max_streak_days: 1,
        preferred_theme: 'dark',
        created_at: new Date().toISOString(),
      };
      setProfile(demoUser);
      persistence.updateProfile(demoUser.id, demoUser);
      return {
        success: true,
        isDemo: true,
        emailConfirmed: true,
        message: 'Cuenta creada en Modo Local.',
      };
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          username: username.trim(),
          display_name: username.trim(),
        },
        emailRedirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/confirm`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      return { success: false, error: signUpError.message };
    }

    if (data.session && data.user) {
      setSession(data.session);
      setUser(data.user);
      await fetchProfile(data.user.id, { username, display_name: username });
    }

    const requiresEmailConfirmation = !data.session;

    return {
      success: true,
      isDemo: false,
      emailConfirmed: !requiresEmailConfirmation,
      message: requiresEmailConfirmation
        ? 'Hemos enviado un enlace de confirmación a tu correo.'
        : 'Cuenta creada y activada con éxito.',
    };
  };

  // Cerrar Sesión Real en Supabase y Limpieza Local
  const signOut = async () => {
    setError(null);
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (err: any) {
      console.warn('Error al cerrar sesión en Supabase:', err);
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    persistence.clearUserSessionStorage();
  };

  // Recuperar Contraseña
  const resetPassword = async (email: string): Promise<{ success: boolean; error?: string; message?: string; isDemo?: boolean }> => {
    setError(null);
    if (!isSupabaseConfigured) {
      return {
        success: true,
        isDemo: true,
        message: 'Modo demo activo: no se pudo enviar el correo real de Supabase.',
      };
    }

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/reset-password`,
      });

      if (resetError) {
        setError(resetError.message);
        return { success: false, error: resetError.message };
      }

      return {
        success: true,
        message: 'Hemos enviado un enlace seguro a tu correo para restablecer tu contraseña.',
      };
    } catch (err: any) {
      setError(err.message || 'Error al solicitar restablecimiento de contraseña.');
      return { success: false, error: err.message };
    }
  };

  // Actualizar Contraseña (después de recovery)
  const updatePassword = async (newPassword: string): Promise<{ success: boolean; error?: string }> => {
    setError(null);
    if (!isSupabaseConfigured) {
      return { success: true };
    }

    const MISSING_SESSION_MSG =
      'No se encontró una sesión de recuperación activa. El enlace pudo haber expirado o ya fue utilizado; solicita uno nuevo desde "¿Olvidaste tu contraseña?".';

    try {
      const {
        data: { session: activeSession },
      } = await supabase.auth.getSession();

      if (!activeSession) {
        setError(MISSING_SESSION_MSG);
        return { success: false, error: MISSING_SESSION_MSG };
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        const lower = updateError.message.toLowerCase();
        const friendlyMsg =
          lower.includes('auth session missing') || lower.includes('session missing')
            ? MISSING_SESSION_MSG
            : updateError.message;
        setError(friendlyMsg);
        return { success: false, error: friendlyMsg };
      }

      setIsPasswordRecovery(false);
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Error al actualizar la contraseña.';
      const lower = String(msg).toLowerCase();
      const friendlyMsg =
        lower.includes('auth session missing') || lower.includes('session missing')
          ? MISSING_SESSION_MSG
          : msg;
      setError(friendlyMsg);
      return { success: false, error: friendlyMsg };
    }
  };

  const providerAvatarUrl = useMemo(() => {
    const meta = user?.user_metadata;
    const raw =
      (typeof meta?.avatar_url === 'string' && meta.avatar_url.trim()) ||
      (typeof meta?.picture === 'string' && meta.picture.trim()) ||
      '';
    return raw || null;
  }, [user]);

  const updateProfileState = useCallback(async (updates: Partial<UserProfile>) => {
    if (!profile) return { success: false, error: 'Sesión no inicializada' };
    const result = await persistence.updateProfile(profile.id, updates, true);
    if (!result.success) {
      return result;
    }

    const resolvedAvatar =
      updates.avatar_url === null
        ? resolveFallbackAvatarUrl(profile.username, user?.user_metadata)
        : updates.avatar_url !== undefined
        ? updates.avatar_url
        : profile.avatar_url;

    const updated: UserProfile = {
      ...profile,
      ...updates,
      avatar_url: resolvedAvatar,
    };
    setProfile(updated);
    return { success: true };
  }, [profile, user]);

  const isAdmin = useMemo(
    () => Boolean(user?.app_metadata?.role === 'admin'),
    [user]
  );

  const value: AuthContextType = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      error,
      isAuthenticated: Boolean(user || (!isSupabaseConfigured && profile)),
      isAdmin,
      isCloudAuth: Boolean(user && isSupabaseConfigured),
      isDemoMode: !isSupabaseConfigured,
      isPasswordRecovery,
      guestSyncCount,
      providerAvatarUrl,
      clearPasswordRecovery,
      signIn,
      signInWithOAuth,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      updateProfile: updateProfileState,
      refreshProfile: () => {
        if (user) fetchProfile(user.id, user.user_metadata);
      },
    }),
    [session, user, profile, loading, error, isAdmin, isPasswordRecovery, guestSyncCount, providerAvatarUrl, clearPasswordRecovery, fetchProfile, updateProfileState]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    return {
      session: null,
      user: null,
      profile: null,
      loading: false,
      error: null,
      isAuthenticated: false,
      isAdmin: false,
      isCloudAuth: false,
      isDemoMode: true,
      isPasswordRecovery: false,
      guestSyncCount: 0,
      providerAvatarUrl: null,
      clearPasswordRecovery: () => {},
      signIn: async () => ({ success: false, error: 'AuthProvider no inicializado' }),
      signInWithOAuth: async () => ({ success: false, error: 'AuthProvider no inicializado' }),
      signUp: async () => ({ success: false, error: 'AuthProvider no inicializado' }),
      signOut: async () => {},
      resetPassword: async () => ({ success: false }),
      updatePassword: async () => ({ success: false }),
      updateProfile: async () => {},
      refreshProfile: () => {},
    };
  }
  return context;
}
