// src/context/AuthContext.jsx — FIXED version
import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.warn('Profile load error:', error.message);
        setProfile(null);
      } else {
        setProfile(data);
      }
    } catch (err) {
      console.warn('Profile fetch failed:', err.message);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Get current session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        loadProfile(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user);
          // Small delay so session token is applied before DB call
          setTimeout(() => loadProfile(session.user.id), 100);
        } else {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // ── SIGNUP ───────────────────────────────────────────────────
  const signup = async (name, rollNumber, password) => {
    // Check roll number is unique
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('roll_number', rollNumber)
      .maybeSingle();

    if (existing) {
      throw new Error(`Roll number ${rollNumber} is already registered. Please login.`);
    }

    const email = `${rollNumber}@studyos.app`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, roll_number: rollNumber } },
    });
    if (error) throw error;

    // Create user profile row
    const { error: profileError } = await supabase
      .from('users')
      .insert({ id: data.user.id, name, roll_number: rollNumber });

    if (profileError && !profileError.message.includes('duplicate')) {
      console.warn('Profile creation warning:', profileError.message);
    }

    return data;
  };

  // ── LOGIN ────────────────────────────────────────────────────
  const login = async (rollNumber, password) => {
    const email = `${rollNumber}@studyos.app`;
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      if (error.message?.includes('Invalid login credentials')) {
        throw new Error('Incorrect Roll Number or Password. Please try again.');
      }
      if (error.message?.includes('Email not confirmed')) {
        throw new Error('Account not verified. Please contact support.');
      }
      throw error;
    }
    return data;
  };

  // ── LOGOUT ───────────────────────────────────────────────────
  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      signup, login, logout, loadProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};