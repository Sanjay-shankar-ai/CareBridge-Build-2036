import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';

const ConsentPage = lazy(() => import('./pages/ConsentPage'));
const PatientApp = lazy(() => import('./pages/PatientApp'));
const DoctorDashboard = lazy(() => import('./pages/DoctorDashboard'));

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F1E4] text-[#56554A]">
      <p className="font-editorial text-xl">Opening CareBridge…</p>
    </div>
  );
}

function ProtectedRoute({ children, requireRole, requireConsent = true }) {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/" replace />;
  if (requireConsent && !user.consent_accepted_at) {
    return <Navigate to="/consent" replace />;
  }
  if (requireRole && user.role !== requireRole) {
    return <Navigate to={user.role === 'doctor' ? '/doctor' : '/patient'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/consent"
          element={
            <ProtectedRoute requireConsent={false}>
              <ConsentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient"
          element={
            <ProtectedRoute requireRole="patient">
              <PatientApp />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor"
          element={
            <ProtectedRoute requireRole="doctor">
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
