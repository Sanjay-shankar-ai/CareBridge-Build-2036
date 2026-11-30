import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../lib/api';
import { MOCK_USERS } from '../mock/seedData';

const AuthContext = createContext(null);
const MOCK_AUTH_KEY = 'carebridge_mock_auth_user_v1';

function readMockUser() {
  try {
    const raw = localStorage.getItem(MOCK_AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeMockUser(u) {
  try {
    if (u) localStorage.setItem(MOCK_AUTH_KEY, JSON.stringify(u));
    else localStorage.removeItem(MOCK_AUTH_KEY);
  } catch {
    // ignore
  }
}

function buildMockUserForLogin({ phone, role }) {
  const cleanPhone = String(phone || '').trim();
  const isDoctor = role === 'doctor' || cleanPhone === '9845022222';
  if (isDoctor) {
    return {
      ...MOCK_USERS.doctor,
      phone: cleanPhone || MOCK_USERS.doctor.phone,
    };
  }
  return {
    ...MOCK_USERS.patient,
    phone: cleanPhone || MOCK_USERS.patient.phone,
    caregiver_phone: MOCK_USERS.patient.caregiver.phone,
    caregiver_name: MOCK_USERS.patient.caregiver.name,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [caregiverMode, setCaregiverMode] = useState(false);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    const cachedMock = readMockUser();
    if (!token) {
      if (cachedMock) {
        setUser(cachedMock);
        setLoading(false);
        return cachedMock;
      }
      setUser(null);
      setLoading(false);
      return null;
    }
    if (token.startsWith('mock_token_') && cachedMock) {
      setUser(cachedMock);
      setLoading(false);
      return cachedMock;
    }
    try {
      const me = await apiFetch('/auth/me');
      setUser(me);
      setLoading(false);
      return me;
    } catch {
      if (cachedMock) {
        setUser(cachedMock);
        setLoading(false);
        return cachedMock;
      }
      setStoredToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async ({ phone, password, role }) => {
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ phone, password, role }),
      });
      // For the frontend-only demo flow, ensure Lakshmi Devi routes cleanly if consented
      setStoredToken(data.access_token);
      writeMockUser(data.user);
      setUser(data.user);
      setCaregiverMode(false);
      return data.user;
    } catch {
      // Seamless frontend-only mock auth fallback when backend is not running
      const mockUser = buildMockUserForLogin({ phone, role });
      setStoredToken(`mock_token_${mockUser.role}`);
      writeMockUser(mockUser);
      setUser(mockUser);
      setCaregiverMode(false);
      return mockUser;
    }
  };

  const registerPatient = async (payload) => {
    try {
      const data = await apiFetch('/auth/register/patient', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStoredToken(data.access_token);
      writeMockUser(data.user);
      setUser(data.user);
      setCaregiverMode(false);
      return data.user;
    } catch {
      const mockUser = {
        ...MOCK_USERS.patient,
        id: `pat_${Date.now()}`,
        name: payload.name || MOCK_USERS.patient.name,
        phone: payload.phone || MOCK_USERS.patient.phone,
        preferred_language: payload.preferred_language || 'en',
        caregiver_name: payload.caregiver_name || null,
        caregiver_phone: payload.caregiver_phone || null,
        consent_accepted_at: null,
      };
      setStoredToken('mock_token_patient');
      writeMockUser(mockUser);
      setUser(mockUser);
      setCaregiverMode(false);
      return mockUser;
    }
  };

  const registerDoctor = async (payload) => {
    try {
      const data = await apiFetch('/auth/register/doctor', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStoredToken(data.access_token);
      writeMockUser(data.user);
      setUser(data.user);
      setCaregiverMode(false);
      return data.user;
    } catch {
      const mockUser = {
        ...MOCK_USERS.doctor,
        id: `doc_${Date.now()}`,
        name: payload.name || MOCK_USERS.doctor.name,
        phone: payload.phone || MOCK_USERS.doctor.phone,
        specialty: payload.specialty || 'General Medicine',
        consent_accepted_at: new Date().toISOString(),
      };
      setStoredToken('mock_token_doctor');
      writeMockUser(mockUser);
      setUser(mockUser);
      setCaregiverMode(false);
      return mockUser;
    }
  };

  const acceptConsent = async (caregiverConsent = false) => {
    try {
      const data = await apiFetch('/auth/consent', {
        method: 'POST',
        body: JSON.stringify({ accepted: true, caregiver_consent: caregiverConsent }),
      });
      writeMockUser(data.user);
      setUser(data.user);
      return data.user;
    } catch {
      const updated = {
        ...(user || MOCK_USERS.patient),
        consent_accepted_at: new Date().toISOString(),
        caregiver_consent_granted: caregiverConsent,
      };
      writeMockUser(updated);
      setUser(updated);
      return updated;
    }
  };

  const logout = () => {
    setStoredToken(null);
    writeMockUser(null);
    setUser(null);
    setCaregiverMode(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        caregiverMode,
        setCaregiverMode,
        login,
        registerPatient,
        registerDoctor,
        acceptConsent,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
