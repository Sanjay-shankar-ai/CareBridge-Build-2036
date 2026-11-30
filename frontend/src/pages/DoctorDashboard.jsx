import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getDoctorWorkspace,
  subscribeDoctorStore,
  orderLabTest,
  savePostVisitNote,
  addReportAdvice,
  acknowledgeCriticalReport,
  sendDropoffAction,
  updateDoctorProfile,
} from '../services/doctorService';
import { OliveBrandMark } from '../components/ui';
import DoctorSidebar from '../components/doctor/DoctorSidebar';
import DoctorTodayView from '../components/doctor/DoctorTodayView';
import DoctorReportsView from '../components/doctor/DoctorReportsView';
import DoctorDropoffsView from '../components/doctor/DoctorDropoffsView';
import {
  DoctorPatientsView,
  DoctorProfileView,
} from '../components/doctor/DoctorPatientsAndProfile';

export default function DoctorDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState(null);
  const [activeTab, setActiveTab] = useState('today'); // today | patients | reports | dropoffs | profile
  const [selectedApptId, setSelectedApptId] = useState(null);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState('');

  const showNotice = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4200);
  }, []);

  const loadWorkspace = useCallback(async () => {
    const data = await getDoctorWorkspace();
    setWorkspace(data);
    setSelectedApptId((cur) => cur || data.appointments?.[0]?.id || null);
    setSelectedReportId((cur) => {
      if (cur) return cur;
      const crit = data.reports?.find((r) => r.isCritical);
      return crit?.reportId || data.reports?.[0]?.reportId || null;
    });
  }, []);

  useEffect(() => {
    loadWorkspace();
    return subscribeDoctorStore(() => {
      loadWorkspace();
    });
  }, [loadWorkspace]);

  if (!workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F1E4] text-[#56554A]">
        <p className="font-editorial text-2xl">Opening clinic desk…</p>
      </div>
    );
  }

  const unackCriticalCount = (workspace.reports || []).filter(
    (r) => r.isCritical && !r.criticalAcknowledged
  ).length;

  const badges = {
    today: workspace.appointments?.length || 0,
    reports: unackCriticalCount,
    dropoffs: workspace.dropoffFunnel?.stuckPatients?.length || 0,
  };

  const handleOpenReportForPatient = (patientId) => {
    const match = workspace.reports?.find((r) => r.patientId === patientId);
    if (match) setSelectedReportId(match.reportId);
    setActiveTab('reports');
  };

  return (
    <div className="paper-grain min-h-screen bg-[#F6F1E4] text-[#24241E] lg:flex">
      {/* Sidebar: Today, Patients, Reports, Drop-offs, Profile */}
      <DoctorSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        doctor={workspace.doctor}
        badges={badges}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onSignOut={() => {
          logout();
          navigate('/');
        }}
      />

      {/* Main Content Area (Zero Chat) */}
      <div className="flex-1 min-w-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#DDD4BE] bg-[#F6F1E4]/95 px-4 backdrop-blur-xs lg:hidden">
          <div className="flex items-center gap-2.5">
            <OliveBrandMark className="h-8 w-8" />
            <span className="font-editorial text-lg font-semibold text-[#24241E]">
              CareBridge Clinic
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4CCB8] bg-[#EFE8D6] text-[#24241E]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8 space-y-6">
          {toast && (
            <div
              role="status"
              className="rounded-2xl border border-[#4A5A2A] bg-[#E8EFE0] px-5 py-3 text-sm font-semibold text-[#24241E]"
            >
              {toast}
            </div>
          )}

          {activeTab === 'today' && (
            <DoctorTodayView
              appointments={workspace.appointments}
              testCatalog={workspace.testCatalog}
              doctorName={workspace.doctor?.name}
              selectedApptId={selectedApptId}
              onSelectAppt={setSelectedApptId}
              onOpenPatientReport={handleOpenReportForPatient}
              onOrderTest={async (payload) => {
                const updated = await orderLabTest(payload);
                setWorkspace(updated);
                showNotice(
                  `Ordered ${payload.testName} — plain-language explanation sent to patient.`
                );
              }}
              onSavePostVisitNote={async (payload) => {
                const updated = await savePostVisitNote(payload);
                setWorkspace(updated);
                showNotice('Post-visit notes saved & voice recap delivered to patient timeline.');
              }}
            />
          )}

          {activeTab === 'patients' && (
            <DoctorPatientsView
              patients={workspace.patients}
              onOpenBrief={(apptId) => {
                setSelectedApptId(apptId);
                setActiveTab('today');
              }}
              onOpenReport={handleOpenReportForPatient}
            />
          )}

          {activeTab === 'reports' && (
            <DoctorReportsView
              reports={workspace.reports}
              selectedReportId={selectedReportId}
              onSelectReport={setSelectedReportId}
              onAcknowledgeCritical={async (reportId) => {
                const updated = await acknowledgeCriticalReport(reportId);
                setWorkspace(updated);
                showNotice('Critical lab report alert acknowledged.');
              }}
              onAddReportAdvice={async (payload) => {
                const updated = await addReportAdvice(payload);
                setWorkspace(updated);
                showNotice('Clinical advice saved and synced to the patient’s voice recap.');
              }}
            />
          )}

          {activeTab === 'dropoffs' && (
            <DoctorDropoffsView
              funnel={workspace.dropoffFunnel}
              onDropoffAction={async (payload) => {
                const updated = await sendDropoffAction(payload);
                setWorkspace(updated);
                showNotice(
                  payload.action === 'nudge'
                    ? 'Gentle voice reminder nudge sent to patient.'
                    : 'Clinic coordinator call-back queued.'
                );
              }}
            />
          )}

          {activeTab === 'profile' && (
            <DoctorProfileView
              doctor={workspace.doctor}
              onSaveProfile={async (patch) => {
                const updated = await updateDoctorProfile(patch);
                setWorkspace(updated);
                showNotice('Clinic profile updated.');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
