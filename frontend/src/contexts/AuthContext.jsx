import { createContext, useContext, useEffect, useState } from 'react';
import { wishoraApi } from '../services/api';

const AuthContext = createContext();

async function syncGuestWorkToAccount() {
  try {
    const rawLinks = JSON.parse(localStorage.getItem('wishora_recent_links') || '[]');
    if (Array.isArray(rawLinks) && rawLinks.length > 0) {
      const slugs = rawLinks.map((x) => x?.slug).filter(Boolean);
      if (slugs.length > 0) {
        await wishoraApi.claimGuestLinks(slugs);
        localStorage.removeItem('wishora_recent_links');
      }
    }
  } catch {
    // Non-fatal: keep guest links intact if network sync fails
  }

  try {
    const rawReminders = JSON.parse(localStorage.getItem('wishora_local_reminders') || '[]');
    if (Array.isArray(rawReminders) && rawReminders.length > 0) {
      for (const rem of rawReminders) {
        if (rem?.personName && rem?.occasionName && rem?.celebrationDate) {
          await wishoraApi.createReminder({
            personName: rem.personName,
            relationship: rem.relationship || 'Friend',
            occasionName: rem.occasionName,
            celebrationDate: rem.celebrationDate,
            remindDaysBefore: Number(rem.remindDaysBefore) || 3,
            notes: rem.notes || '',
          });
        }
      }
      localStorage.removeItem('wishora_local_reminders');
    }
  } catch {
    // Non-fatal
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('wishora_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('wishora_token')));

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('wishora:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('wishora:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('wishora_token');
    if (!token) {
      setLoading(false);
      return;
    }
    wishoraApi
      .me()
      .then((u) => {
        setUser(u);
        localStorage.setItem('wishora_user', JSON.stringify(u));
      })
      .catch(() => {
        localStorage.removeItem('wishora_token');
        localStorage.removeItem('wishora_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const saveSession = async (authResponse) => {
    localStorage.setItem('wishora_token', authResponse.token);
    localStorage.setItem('wishora_user', JSON.stringify(authResponse.user));
    setUser(authResponse.user);
    await syncGuestWorkToAccount();
    return authResponse;
  };

  const login = async (email, password) => {
    const res = await wishoraApi.login({ email, password });
    return saveSession(res);
  };

  const register = async (name, email, password) => {
    const res = await wishoraApi.register({ name, email, password });
    return saveSession(res);
  };

  const loginWithGoogle = async (payload) => {
    const res = await wishoraApi.googleLogin(payload);
    return saveSession(res);
  };

  const loginWithFirebase = async (idToken) => {
    const res = await wishoraApi.firebaseLogin({ idToken });
    return saveSession(res);
  };

  const forgotPassword = async (email) => {
    return wishoraApi.forgotPassword({ email });
  };

  const resetPassword = async (payload) => {
    const res = await wishoraApi.resetPassword(payload);
    return saveSession(res);
  };

  const updateProfile = async (payload) => {
    const updated = await wishoraApi.updateProfile(payload);
    setUser(updated);
    localStorage.setItem('wishora_user', JSON.stringify(updated));
    return updated;
  };

  const changePassword = async (payload) => {
    return wishoraApi.changePassword(payload);
  };

  const refreshProfile = async () => {
    const u = await wishoraApi.me();
    setUser(u);
    localStorage.setItem('wishora_user', JSON.stringify(u));
    return u;
  };

  const logout = () => {
    localStorage.removeItem('wishora_token');
    localStorage.removeItem('wishora_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        loginWithFirebase,
        forgotPassword,
        resetPassword,
        logout,
        refreshProfile,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
