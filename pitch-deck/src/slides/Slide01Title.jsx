import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Body } from '../components/ui';
import { COLORS } from '../theme';

export default function Slide01Title() {
  return (
    <SlideFrame
      slideNumber={1}
      eyebrow="AI MAVERICKS · HEALTHCARE ACCESS · INDIA RUNS ON VOICE"
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingTop: '110px',
          paddingBottom: '24px',
        }}
      >
        <div>
          <Headline size={112} style={{ letterSpacing: '-0.025em', lineHeight: 1.04 }}>
            CareBridge:
            <br />
            <span style={{ color: COLORS.olive }}>Just say what’s wrong.</span>
          </Headline>

          <div
            aria-hidden="true"
            style={{
              height: '2px',
              backgroundColor: COLORS.olive,
              marginTop: '36px',
              marginBottom: '36px',
            }}
          />

          <Body size={34} color={COLORS.charcoal} style={{ maxWidth: '62ch' }}>
            A voice-first healthcare journey, from the first symptom to the follow-up,
            in the patient’s own language.
          </Body>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: '40px',
          }}
        >
          <p style={{ margin: 0, fontSize: '28px', color: COLORS.charcoal }}>
            <strong style={{ fontWeight: 700, color: COLORS.olive }}>Team Ai_Mavericks:</strong>{' '}
            Sanjay S, Hariharan S
          </p>
          <p style={{ margin: 0, fontSize: '28px', color: COLORS.charcoalMuted }}>
            <span className="font-tamil">தமிழ்</span> ·{' '}
            <span className="font-hindi">हिन्दी</span> ·{' '}
            <span className="font-telugu">తెలుగు</span> · English
          </p>
        </div>
      </div>
    </SlideFrame>
  );
}
