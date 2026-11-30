import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Label } from '../components/ui';
import { COLORS } from '../theme';

export default function Slide11Closing() {
  return (
    <SlideFrame slideNumber={11} eyebrow="CLOSING">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingTop: '92px',
          paddingBottom: '18px',
        }}
      >
        <Headline size={118} style={{ letterSpacing: '-0.025em', lineHeight: 1.05 }}>
          CareBridge.
          <br />
          <span style={{ color: COLORS.olive }}>Just say what’s wrong.</span>
        </Headline>

        <div
          style={{
            borderTop: `2px solid ${COLORS.olive}`,
            paddingTop: '34px',
            display: 'grid',
            gridTemplateColumns: '1.2fr 1fr 1fr',
            gap: '48px',
          }}
        >
          <div>
            <Label>What we need next</Label>
            <p
              style={{
                margin: '12px 0 0 0',
                fontSize: '30px',
                lineHeight: 1.4,
                color: COLORS.charcoal,
                textWrap: 'balance',
              }}
            >
              Partner clinics for the pilot.
            </p>
          </div>

          <div style={{ borderLeft: `1px solid ${COLORS.hairline}`, paddingLeft: '40px' }}>
            <Label>Team Ai_Mavericks</Label>
            <p
              style={{
                margin: '12px 0 0 0',
                fontSize: '30px',
                fontWeight: 600,
                color: COLORS.charcoal,
                lineHeight: 1.35,
              }}
            >
              Sanjay S, Hariharan S
            </p>
          </div>

          <div style={{ borderLeft: `1px solid ${COLORS.hairline}`, paddingLeft: '40px' }}>
            <Label>Voice technology</Label>
            <p
              style={{
                margin: '12px 0 0 0',
                fontSize: '30px',
                fontWeight: 500,
                color: COLORS.charcoal,
                lineHeight: 1.35,
              }}
            >
              Voice input with Wispr Flow
            </p>
            <p
              style={{
                margin: '8px 0 0 0',
                fontSize: '26px',
                color: COLORS.charcoalMuted,
              }}
            >
              <span className="font-tamil">தமிழ்</span> ·{' '}
              <span className="font-hindi">हिन्दी</span> ·{' '}
              <span className="font-telugu">తెలుగు</span> · English
            </p>
          </div>
        </div>
      </div>
    </SlideFrame>
  );
}
