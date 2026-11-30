import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getPatientJourney,
  subscribePatientStore,
  sendPatientMessage,
  chooseAppointmentOption,
  confirmPendingAction,
  startBookingFlow,
  bookLabSlot,
  uploadMockReport,
  toggleFollowUpItem,
  toggleCaregiverMode,
  requestHumanCallback,
  updateSettings,
  resetDemoJourney,
} from '../services/patientService';
import { ttsService } from '../services/tts';
import { REPLIES } from '../mock/i18nReplies';
import PatientHeader from '../components/patient/PatientHeader';
import CareJourneyDashboard from '../components/patient/CareJourneyDashboard';
import ConversationPanel from '../components/patient/ConversationPanel';
import ReportDashboardDrawer from '../components/patient/ReportDashboardDrawer';
import ReportsListDrawer from '../components/patient/ReportsListDrawer';
import TimelineProfileDrawer from '../components/patient/TimelineProfileDrawer';
import {
  WisprSetupModal,
  HumanHandoffModal,
} from '../components/patient/PatientModals';

export default function PatientApp() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [state, setState] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [speakingTag, setSpeakingTag] = useState(null);
  const [activeReadingOptionId, setActiveReadingOptionId] = useState(null);
  const [highlightedCards, setHighlightedCards] = useState([]);
  const [composerFocusTrigger, setComposerFocusTrigger] = useState(0);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  // Overlays
  const [activeReportId, setActiveReportId] = useState(null);
  const [reportsListOpen, setReportsListOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [wisprModalOpen, setWisprModalOpen] = useState(false);
  const [humanModalOpen, setHumanModalOpen] = useState(false);

  const highlightTimerRef = useRef(null);

  const triggerFocusComposer = useCallback(() => {
    setComposerFocusTrigger((n) => n + 1);
  }, []);

  const flashHighlight = useCallback((cards) => {
    const valid = cards.filter(Boolean);
    if (!valid.length) return;
    setHighlightedCards(valid);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlightedCards([]), 2400);
  }, []);

  useEffect(() => {
    let mounted = true;
    getPatientJourney().then((s) => {
      if (mounted) setState(s);
    });
    const unsubStore = subscribePatientStore((next) => {
      if (mounted) setState(next);
    });
    const unsubTts = ttsService.subscribe((st) => {
      if (mounted) {
        setSpeakingTag(st.active ? st.tag : null);
        if (!st.active) setActiveReadingOptionId(null);
      }
    });
    return () => {
      mounted = false;
      unsubStore();
      unsubTts();
      ttsService.stop();
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const handleVoiceResponse = useCallback(
    async (res) => {
      if (!res) return;
      if (res.state) setState(res.state);
      flashHighlight([res.highlightCard, res.secondaryHighlight]);
      triggerFocusComposer();
    },
    [flashHighlight, triggerFocusComposer]
  );

  const handleListenToMessage = useCallback(
    async (msg) => {
      if (!msg) return;
      const lang = msg.lang || state?.lastLanguage || 'en';
      if (
        msg.card?.type === 'appointment_options' &&
        !msg.card.selectedOptionId &&
        msg.card.options?.length
      ) {
        await ttsService.speak(msg.text, lang, { tag: msg.id });
        const items = msg.card.options.map((o) => ({
          id: o.id,
          text:
            o.narration ||
            `Option ${o.index}, ${o.rankLabel}: ${o.name} at ${o.clinic}, ${o.slotWeekday} at ${o.slotTime}, fee ${o.fee} rupees.`,
        }));
        await ttsService.speakSequence(items, lang, {
          tag: msg.id,
          onItemStart: (id) => setActiveReadingOptionId(id),
          onDone: () => {
            setActiveReadingOptionId(null);
            triggerFocusComposer();
          },
        });
      } else {
        await ttsService.speak(msg.text, lang, {
          tag: msg.id,
          onDone: () => triggerFocusComposer(),
        });
      }
    },
    [state?.lastLanguage, triggerFocusComposer]
  );

  const handleSendMessage = async (text) => {
    setIsTyping(true);
    try {
      const res = await sendPatientMessage(text);
      setIsTyping(false);
      await handleVoiceResponse(res);
    } finally {
      setIsTyping(false);
    }
  };

  const handleChooseOption = async (optIdOrNum) => {
    ttsService.stop();
    setIsTyping(true);
    try {
      const res = await chooseAppointmentOption(optIdOrNum);
      setIsTyping(false);
      await handleVoiceResponse(res);
    } finally {
      setIsTyping(false);
    }
  };

  const handleConfirmAction = async (decision) => {
    ttsService.stop();
    setIsTyping(true);
    try {
      const res = await confirmPendingAction(decision);
      setIsTyping(false);
      await handleVoiceResponse(res);
    } finally {
      setIsTyping(false);
    }
  };

  const handleBookLab = async (testOrderId, labId) => {
    ttsService.stop();
    const res = await bookLabSlot(testOrderId, labId);
    await handleVoiceResponse(res);
  };

  const handleUploadReport = async (fileName = 'CBC_Wellness_Panel.pdf') => {
    ttsService.stop();
    const res = await uploadMockReport({ fileName });
    await handleVoiceResponse(res);
  };

  const handleReschedule = async () => {
    ttsService.stop();
    setMobileChatOpen(true);
    const res = await startBookingFlow({
      specialty: state?.symptomSummary?.suggestedSpecialty || 'General Medicine',
      reason: 'Reschedule appointment',
      userLine: 'I would like to reschedule my appointment',
    });
    await handleVoiceResponse(res);
  };

  const handleBookFollowUpFromReport = async ({ specialty, reason }) => {
    setActiveReportId(null);
    setMobileChatOpen(true);
    const res = await startBookingFlow({
      specialty,
      reason,
      userLine: `Book follow-up to ${reason.toLowerCase()}`,
    });
    await handleVoiceResponse(res);
  };

  const handleExplainReport = (reportId, langCode) => {
    const useLang = langCode || state?.lastLanguage || 'en';
    const text = REPLIES.reportExplainSpoken[useLang] || REPLIES.reportExplainSpoken.en;
    ttsService.speak(text, useLang, { tag: `explain_${reportId}` });
  };

  const handleToggleCaregiver = async () => {
    if (state?.caregiverMode) {
      const res = await toggleCaregiverMode(false);
      if (res?.state) setState(res.state);
    } else {
      setMobileChatOpen(true);
      const res = await toggleCaregiverMode(true, { askInChat: true });
      await handleVoiceResponse(res);
    }
  };

  const handleToggleFollowUp = async (id) => {
    const next = await toggleFollowUpItem(id);
    setState(next);
    flashHighlight(['followups']);
  };

  const handleSpeakRecap = () => {
    if (!state?.recap?.spokenText) return;
    ttsService.speak(state.recap.spokenText, state.recap.language || state.lastLanguage || 'en', {
      tag: 'recap_card',
    });
  };

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F1E4] text-[#56554A]">
        <p className="font-editorial text-2xl">Opening your care journey…</p>
      </div>
    );
  }

  const isOverlayOpen =
    Boolean(activeReportId) ||
    reportsListOpen ||
    timelineOpen ||
    wisprModalOpen ||
    humanModalOpen;

  return (
    <div className="paper-grain min-h-screen bg-[#F6F1E4] text-[#24241E]">
      {/* Slim Header: ONLY Logo | Timeline, Caregiver, Talk to a human (outlined), Sign out */}
      <PatientHeader
        caregiverMode={Boolean(state.caregiverMode)}
        onOpenTimeline={() => setTimelineOpen(true)}
        onToggleCaregiver={handleToggleCaregiver}
        onTalkToHuman={() => setHumanModalOpen(true)}
        onSignOut={() => {
          ttsService.stop();
          logout();
          navigate('/');
        }}
      />

      {/* Desktop Two-Pane Layout: Left ~62% My Care Journey | Right ~38% Sticky Single Conversation */}
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        <main className="w-full px-4 pt-6 sm:px-6 lg:w-[62%] lg:px-8 lg:pt-8">
          <CareJourneyDashboard
            state={state}
            highlightedCards={highlightedCards}
            speakingTag={speakingTag}
            onFocusComposer={() => {
              setMobileChatOpen(true);
              triggerFocusComposer();
            }}
            onReschedule={handleReschedule}
            onBookLab={handleBookLab}
            onUploadReport={() => handleUploadReport('CBC_Wellness_Panel.pdf')}
            onOpenReport={(id) => setActiveReportId(id)}
            onOpenReportsList={() => setReportsListOpen(true)}
            onToggleFollowUp={handleToggleFollowUp}
            onSpeakRecap={handleSpeakRecap}
            onStopSpeaking={() => ttsService.stop()}
            onRequestMedCheck={() => {
              setMobileChatOpen(true);
              handleSendMessage('Check my morning medicine');
            }}
            onExitCaregiver={async () => {
              const res = await toggleCaregiverMode(false);
              if (res?.state) setState(res.state);
            }}
            onPreviewRecap={() => {
              setMobileChatOpen(true);
              handleSendMessage('Show my post-visit recap');
            }}
          />
        </main>

        {/* THE SINGLE CONVERSATION PANEL (sticky right on desktop, collapsible bottom sheet on mobile) */}
        <ConversationPanel
          state={state}
          isTyping={isTyping}
          speakingTag={speakingTag}
          activeReadingOptionId={activeReadingOptionId}
          isOverlayOpen={isOverlayOpen}
          mobileExpanded={mobileChatOpen}
          onToggleMobileExpanded={setMobileChatOpen}
          onSendMessage={handleSendMessage}
          onChooseOption={handleChooseOption}
          onConfirmAction={handleConfirmAction}
          onBookLab={handleBookLab}
          onOpenReport={(id) => setActiveReportId(id)}
          onExplainReport={handleExplainReport}
          onUploadFile={(name) => handleUploadReport(name)}
          onSpeakMessage={handleListenToMessage}
          onStopSpeaking={() => ttsService.stop()}
          onTalkToHuman={() => setHumanModalOpen(true)}
          onOpenWisprModal={() => setWisprModalOpen(true)}
          composerFocusTrigger={composerFocusTrigger}
        />
      </div>

      {/* Report Dashboard Slide-Over */}
      <ReportDashboardDrawer
        open={Boolean(activeReportId)}
        reportId={activeReportId}
        lang={state.lastLanguage || 'en'}
        onClose={() => {
          setActiveReportId(null);
          triggerFocusComposer();
        }}
        onTalkToHuman={() => {
          setActiveReportId(null);
          setHumanModalOpen(true);
        }}
        onBookFollowUp={handleBookFollowUpFromReport}
        onQuestionAskedInChat={(res) => {
          if (res?.state) setState(res.state);
        }}
      />

      {/* Reports List & Mini Trends Drawer */}
      <ReportsListDrawer
        open={reportsListOpen}
        onClose={() => setReportsListOpen(false)}
        onOpenReport={(id) => {
          setReportsListOpen(false);
          setActiveReportId(id);
        }}
        onUploadReport={() => {
          setReportsListOpen(false);
          handleUploadReport('Uploaded_Lab_Panel.pdf');
        }}
      />

      {/* Timeline & Profile Preferences Drawer */}
      <TimelineProfileDrawer
        open={timelineOpen}
        state={state}
        onClose={() => {
          setTimelineOpen(false);
          triggerFocusComposer();
        }}
        onOpenReport={(id) => setActiveReportId(id)}
        onToggleAutoSend={async (val) => {
          const next = await updateSettings({ autoSendOnSilence: val });
          setState(next);
        }}
        onResetDemo={async () => {
          ttsService.stop();
          const fresh = await resetDemoJourney();
          setState(fresh);
          setTimelineOpen(false);
          triggerFocusComposer();
        }}
      />

      {/* Modals */}
      <WisprSetupModal
        open={wisprModalOpen}
        onClose={() => {
          setWisprModalOpen(false);
          triggerFocusComposer();
        }}
      />

      <HumanHandoffModal
        open={humanModalOpen}
        onClose={() => setHumanModalOpen(false)}
        onConfirmCallback={async (reason) => {
          const res = await requestHumanCallback(reason);
          await handleVoiceResponse(res);
        }}
      />
    </div>
  );
}
