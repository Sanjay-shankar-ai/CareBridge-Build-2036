import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Key, Panel } from '../components/ui';
import { COLORS } from '../theme';

const ROWS = [
  {
    dep: 'Voice input (Wispr Flow)',
    risk: 'Per-minute fees scaling with use; outage.',
    plan: (
      <>
        <Key>Cost:</Key> usage caps, clinic-funded tiers.{' '}
        <Key>Fallback:</Key> swappable speech provider or typed input.
      </>
    ),
  },
  {
    dep: 'Language model',
    risk: 'Token costs on long visits; API downtime.',
    plan: (
      <>
        <Key>Cost:</Key> cache repeated phrases, tiered smaller models.{' '}
        <Key>Fallback:</Key> second model or human handoff.
      </>
    ),
  },
  {
    dep: 'Text-to-speech',
    risk: 'Per-character pricing; voice outage.',
    plan: (
      <>
        <Key>Cost:</Key> shorter replies, cached audio.{' '}
        <Key>Fallback:</Key> second TTS provider or browser voices.
      </>
    ),
  },
  {
    dep: 'Clinic data & messaging',
    risk: 'Per-message call/WhatsApp/SMS fees; outage.',
    plan: (
      <>
        <Key>Cost:</Key> clinic-funded plans, cadence caps.{' '}
        <Key>Fallback:</Key> cached slots, phone call or human handoff.
      </>
    ),
  },
];

export default function Slide08Resilience() {
  return (
    <SlideFrame slideNumber={8} eyebrow="SECTION 3 · WHAT IT DEPENDS ON">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingTop: '16px',
          paddingBottom: '6px',
        }}
      >
        <Headline size={70}>If a service becomes costly or stops working.</Headline>

        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '18px',
          }}
        >
          <thead>
            <tr
              style={{
                borderTop: `2px solid ${COLORS.olive}`,
                borderBottom: `1px solid ${COLORS.hairline}`,
              }}
            >
              <th
                style={{
                  textAlign: 'left',
                  padding: '12px 20px 12px 0',
                  width: '300px',
                  fontSize: '24px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: COLORS.olive,
                }}
              >
                Dependency
              </th>
              <th
                style={{
                  textAlign: 'left',
                  padding: '12px 24px 12px 0',
                  width: '470px',
                  fontSize: '24px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: COLORS.olive,
                }}
              >
                Risk
              </th>
              <th
                style={{
                  textAlign: 'left',
                  padding: '12px 0',
                  fontSize: '24px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: COLORS.olive,
                }}
              >
                What we do
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr
                key={r.dep}
                style={{
                  borderBottom: `1px solid ${COLORS.hairline}`,
                }}
              >
                <td
                  className="font-serif-display"
                  style={{
                    padding: '18px 20px 18px 0',
                    fontSize: '27px',
                    fontWeight: 600,
                    color: COLORS.charcoal,
                    verticalAlign: 'top',
                    lineHeight: 1.22,
                  }}
                >
                  {r.dep}
                </td>
                <td
                  style={{
                    padding: '18px 24px 18px 0',
                    fontSize: '25px',
                    lineHeight: 1.38,
                    color: COLORS.charcoalMuted,
                    verticalAlign: 'top',
                  }}
                >
                  {r.risk}
                </td>
                <td
                  style={{
                    padding: '18px 0',
                    fontSize: '25px',
                    lineHeight: 1.38,
                    color: COLORS.charcoalMuted,
                    verticalAlign: 'top',
                  }}
                >
                  {r.plan}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Architecture & Privacy Guardrail Strip */}
        <Panel style={{ padding: '24px 30px', marginTop: '14px' }}>
          <p
            style={{
              margin: 0,
              fontSize: '26px',
              lineHeight: 1.4,
              color: COLORS.charcoal,
            }}
          >
            <Key>Swappable design:</Key> Every external service sits behind a swappable
            adapter, so replacing one does not change the product.
          </p>
          <p
            style={{
              margin: '10px 0 0 0',
              fontSize: '26px',
              lineHeight: 1.4,
              fontWeight: 600,
              color: COLORS.terracotta,
            }}
          >
            Privacy &amp; safety: Health data is stored encrypted, shared only with consent,
            and never used to diagnose.
          </p>
        </Panel>
      </div>
    </SlideFrame>
  );
}
