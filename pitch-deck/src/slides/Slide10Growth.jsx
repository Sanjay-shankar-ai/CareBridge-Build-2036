import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Key, Label, Panel } from '../components/ui';
import { COLORS } from '../theme';

const PHASES = [
  {
    phase: 'PHASE 1',
    window: 'Weeks 1 to 6',
    saffron: false,
    body: (
      <>
        <Key>Pilot with the first clinics</Key> in Bengaluru across Tamil, Hindi and
        English — appointments, tests and report explanations.
      </>
    ),
  },
  {
    phase: 'PHASE 2',
    window: 'Months 2 to 4',
    saffron: false,
    body: (
      <>
        <Key>Add partner labs and caregiver mode</Key>, launch the clinic continuity
        dashboard, and improve from patient and doctor feedback.
      </>
    ),
  },
  {
    phase: 'PHASE 3',
    window: 'Months 4 to 8',
    saffron: true,
    body: (
      <>
        <Key>More clinics, cities and languages</Key>, adding Telugu (
        <span className="font-telugu">తెలుగు</span>) and further languages through lab
        and clinic partnerships.
      </>
    ),
  },
];

const METRICS = [
  'Follow-up completion rate',
  'Share of patients who understood their report',
  'Consultation time saved',
  'Repeat use across visits',
];

export default function Slide10Growth() {
  return (
    <SlideFrame slideNumber={10} eyebrow="SECTION 4 · LAUNCH PLAN">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingTop: '18px',
          paddingBottom: '6px',
        }}
      >
        <Headline size={78}>How we grow.</Headline>

        {/* Horizontal 3-phase timeline (lines + geometric circles stopping at Phase 3) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '40px',
            marginTop: '12px',
          }}
        >
          {PHASES.map((p, idx) => (
            <div
              key={p.phase}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div
                  aria-hidden="true"
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '9999px',
                    backgroundColor: p.saffron ? COLORS.saffron : COLORS.olive,
                    border: `4px solid ${COLORS.cream}`,
                    boxShadow: `0 0 0 2px ${p.saffron ? COLORS.saffron : COLORS.olive}`,
                    flexShrink: 0,
                  }}
                />
                {idx < PHASES.length - 1 && (
                  <div
                    aria-hidden="true"
                    style={{
                      flex: 1,
                      height: '2px',
                      backgroundColor: COLORS.hairline,
                      marginRight: '-40px',
                    }}
                  />
                )}
              </div>

              <div>
                <Label color={p.saffron ? COLORS.saffronInk : COLORS.olive}>
                  {p.phase}
                </Label>
                <h3
                  className="font-serif-display"
                  style={{
                    margin: '6px 0 0 0',
                    fontSize: '40px',
                    fontWeight: 500,
                    color: COLORS.charcoal,
                  }}
                >
                  {p.window}
                </h3>
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: '27px',
                  lineHeight: 1.42,
                  color: COLORS.charcoalMuted,
                }}
              >
                {p.body}
              </p>
            </div>
          ))}
        </div>

        {/* Success metrics (goals) + Planned revenue direction */}
        <Panel style={{ padding: '24px 32px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              paddingBottom: '12px',
              borderBottom: `1px solid ${COLORS.hairline}`,
            }}
          >
            <Label>How we will measure success</Label>
            <span
              className="font-serif-display"
              style={{ fontSize: '25px', fontStyle: 'italic', color: COLORS.charcoalMuted }}
            >
              Pilot goals — not pre-pilot claims
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '24px',
              marginTop: '16px',
            }}
          >
            {METRICS.map((m) => (
              <div
                key={m}
                style={{
                  borderLeft: `2px solid ${COLORS.olive}`,
                  paddingLeft: '14px',
                  fontSize: '25px',
                  fontWeight: 600,
                  lineHeight: 1.32,
                  color: COLORS.charcoal,
                }}
              >
                {m}
              </div>
            ))}
          </div>

          <p
            style={{
              margin: '18px 0 0 0',
              paddingTop: '14px',
              borderTop: `1px solid ${COLORS.hairline}`,
              fontSize: '25px',
              lineHeight: 1.38,
              color: COLORS.charcoal,
            }}
          >
            <Key>Revenue direction (planned):</Key> Monthly per-clinic SaaS subscription
            after pilot validation — free for patients and caregivers.
          </p>
        </Panel>
      </div>
    </SlideFrame>
  );
}
