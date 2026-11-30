import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
];

const SPECIALTY_OPTIONS = [
  'General Medicine',
  'Cardiology',
  'Endocrinology',
  'Pulmonology',
  'Pediatrics',
  'Women’s Health',
];

export default function AuthCard({ id = 'auth-card', compact = false }) {
  const navigate = useNavigate();
  const { login, registerPatient, registerDoctor } = useAuth();

  const [role, setRole] = useState('patient'); // patient | doctor
  const [mode, setMode] = useState('login'); // login | register
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Shared login
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Patient register
  const [name, setName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [caregiverPhone, setCaregiverPhone] = useState('');
  const [caregiverName, setCaregiverName] = useState('');

  // Doctor register
  const [specialty, setSpecialty] = useState('General Medicine');
  const [doctorLanguages, setDoctorLanguages] = useState(['en', 'hi']);
  const [clinicLocation, setClinicLocation] = useState('');
  const [fee, setFee] = useState('500');
  const [registrationNumber, setRegistrationNumber] = useState('');

  const toggleDoctorLanguage = (code) => {
    setDoctorLanguages((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const fillDemo = (demoRole) => {
    setError('');
    setRole(demoRole);
    setMode('login');
    if (demoRole === 'patient') {
      setPhone('9845011111');
      setPassword('patient123');
    } else {
      setPhone('9845022222');
      setPassword('doctor123');
    }
  };

  const routeAfterAuth = (authenticatedUser) => {
    if (!authenticatedUser.consent_accepted_at) {
      navigate('/consent');
    } else if (authenticatedUser.role === 'doctor') {
      navigate('/doctor');
    } else {
      navigate('/patient');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let authedUser;
      if (mode === 'login') {
        authedUser = await login({ phone: phone.trim(), password, role });
      } else if (role === 'patient') {
        authedUser = await registerPatient({
          name: name.trim(),
          phone: phone.trim(),
          password,
          preferred_language: preferredLanguage,
          caregiver_phone: caregiverPhone.trim() || null,
          caregiver_name: caregiverName.trim() || null,
        });
      } else {
        authedUser = await registerDoctor({
          name: name.trim(),
          phone: phone.trim(),
          password,
          specialty,
          languages: doctorLanguages,
          clinic_location: clinicLocation.trim(),
          consultation_fee: Number(fee) || 500,
          registration_number: registrationNumber.trim(),
        });
      }
      routeAfterAuth(authedUser);
    } catch (err) {
      setError(err.message || 'Could not sign in. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id={id}
      className={`rounded-[26px] border border-[#D8CEB8] bg-[#EFE8D6] shadow-[0_22px_50px_-24px_rgba(36,36,30,0.18)] ${
        compact ? 'p-6 sm:p-7' : 'p-6 sm:p-8'
      }`}
    >
      {/* Role Tabs: Patient vs Doctor */}
      <div
        role="tablist"
        aria-label="Choose your role"
        className="grid grid-cols-2 rounded-2xl border border-[#D8CEB8] bg-[#F6F1E4] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={role === 'patient'}
          onClick={() => {
            setRole('patient');
            setError('');
          }}
          className={`min-h-[48px] rounded-xl px-4 text-sm font-semibold transition-colors ${
            role === 'patient'
              ? 'bg-[#4A5A2A] text-[#F6F1E4]'
              : 'text-[#56554A] hover:text-[#24241E]'
          }`}
        >
          Patient &amp; Family
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === 'doctor'}
          onClick={() => {
            setRole('doctor');
            setError('');
          }}
          className={`min-h-[48px] rounded-xl px-4 text-sm font-semibold transition-colors ${
            role === 'doctor'
              ? 'bg-[#4A5A2A] text-[#F6F1E4]'
              : 'text-[#56554A] hover:text-[#24241E]'
          }`}
        >
          Doctor &amp; Clinic
        </button>
      </div>

      {/* Mode Switch */}
      <div className="mt-5 flex items-center justify-between gap-2 border-b border-[#D8CEB8] pb-3">
        <div>
          <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
            {mode === 'login'
              ? role === 'patient'
                ? 'Welcome back'
                : 'Doctor sign in'
              : role === 'patient'
              ? 'Start your care record'
              : 'Join as a clinic doctor'}
          </h3>
          <p className="mt-0.5 text-sm text-[#56554A]">
            {role === 'patient'
              ? 'Speak in English, Hindi, Tamil, or Telugu.'
              : 'One-page briefs, test orders, and follow-up tracking.'}
          </p>
        </div>
        <div className="flex shrink-0 rounded-full border border-[#D8CEB8] bg-[#F6F1E4] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[36px] rounded-full px-3.5 transition-colors ${
              mode === 'login' ? 'bg-[#24241E] text-[#F6F1E4]' : 'text-[#56554A]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[36px] rounded-full px-3.5 transition-colors ${
              mode === 'register' ? 'bg-[#24241E] text-[#F6F1E4]' : 'text-[#56554A]'
            }`}
          >
            Register
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {mode === 'register' && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
              {role === 'doctor' ? 'Doctor full name' : 'Your full name'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={role === 'doctor' ? 'Dr. Meera Subramanian' : 'Lakshmi Devi'}
              className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] placeholder:text-[#868374] focus:border-[#4A5A2A]"
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
              Phone number
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9845011111"
              className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] placeholder:text-[#868374] focus:border-[#4A5A2A]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
              {mode === 'login' ? 'Password / PIN' : 'Create password / PIN'}
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] placeholder:text-[#868374] focus:border-[#4A5A2A]"
            />
          </div>
        </div>

        {/* Patient registration fields */}
        {mode === 'register' && role === 'patient' && (
          <>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
                Preferred spoken language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] focus:border-[#4A5A2A]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
                  Caregiver phone <span className="font-normal text-[#56554A]">(optional)</span>
                </label>
                <input
                  type="tel"
                  value={caregiverPhone}
                  onChange={(e) => setCaregiverPhone(e.target.value)}
                  placeholder="9845099999"
                  className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] placeholder:text-[#868374] focus:border-[#4A5A2A]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
                  Caregiver name <span className="font-normal text-[#56554A]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={caregiverName}
                  onChange={(e) => setCaregiverName(e.target.value)}
                  placeholder="Arjun (son)"
                  className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] placeholder:text-[#868374] focus:border-[#4A5A2A]"
                />
              </div>
            </div>
          </>
        )}

        {/* Doctor registration fields */}
        {mode === 'register' && role === 'doctor' && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
                  Specialty
                </label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] focus:border-[#4A5A2A]"
                >
                  {SPECIALTY_OPTIONS.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
                  Consultation fee (₹)
                </label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  required
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] focus:border-[#4A5A2A]"
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-medium text-[#24241E]">
                Languages spoken with patients
              </span>
              <div className="flex flex-wrap gap-2">
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = doctorLanguages.includes(opt.code);
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => toggleDoctorLanguage(opt.code)}
                      className={`min-h-[42px] rounded-full border px-3.5 text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                          : 'border-[#C9BFA9] bg-[#F6F1E4] text-[#56554A] hover:border-[#4A5A2A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
                  Clinic location
                </label>
                <input
                  type="text"
                  required
                  value={clinicLocation}
                  onChange={(e) => setClinicLocation(e.target.value)}
                  placeholder="Indiranagar, Bengaluru"
                  className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] placeholder:text-[#868374] focus:border-[#4A5A2A]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#24241E]">
                  Registration number
                </label>
                <input
                  type="text"
                  required
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="KMC-84921"
                  className="min-h-[48px] w-full rounded-xl border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-base text-[#24241E] placeholder:text-[#868374] focus:border-[#4A5A2A]"
                />
              </div>
            </div>
          </>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#B85D3B]/40 bg-[#F5E5DC] px-4 py-3 text-sm text-[#9E3B28]"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[52px] w-full rounded-full bg-[#4A5A2A] px-6 text-base font-semibold text-[#F6F1E4] transition-colors hover:bg-[#37451D] disabled:opacity-60"
        >
          {submitting
            ? 'Opening your space...'
            : mode === 'login'
            ? role === 'patient'
              ? 'Enter Patient Voice App'
              : 'Enter Doctor Dashboard'
            : role === 'patient'
            ? 'Create Patient Account'
            : 'Register Clinic Account'}
        </button>
      </form>

      {/* Quick seeded demo credentials */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#D8CEB8] pt-4 text-xs text-[#56554A]">
        <span>Try the seeded clinic demo:</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fillDemo('patient')}
            className="min-h-[36px] rounded-full border border-[#C9BFA9] bg-[#F6F1E4] px-3 py-1 font-medium text-[#24241E] hover:border-[#4A5A2A]"
          >
            Patient (Lakshmi)
          </button>
          <button
            type="button"
            onClick={() => fillDemo('doctor')}
            className="min-h-[36px] rounded-full border border-[#C9BFA9] bg-[#F6F1E4] px-3 py-1 font-medium text-[#24241E] hover:border-[#4A5A2A]"
          >
            Doctor (Dr. Ananya)
          </button>
        </div>
      </div>
    </div>
  );
}
