import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Chip, Key } from '../components/ui';
import { COLORS } from '../theme';

const ROWS = [
  {
    service: 'Wispr Flow',
    role: (
      <>
        Voice input and dictation in the patient’s language.{' '}
        <Key>Dictation works in prototype; direct API prepared and planned.</Key>
      </>
    ),
    status: 'Prototype · API planned',
    tone: 'olive',
  },
  {
    service: 'Language model',
    role: (
      <>
        <Key>Symptom summaries, plain-language report explanations</Key>, and answers from the patient’s own report.
      </>
    ),
    status: 'In the prototype',
    tone: 'olive',
  },
  {
    service: 'Text-to-speech',
    role: (
      <>
        <Key>Spoken replies in Indian languages</Key>, since Wispr provides speech input only.
      </>
    ),
    status: 'In the prototype',
    tone: 'olive',
  },
  {
    service: 'Clinic & lab data',
    role: (
      <>
        <Key>Doctor slots, consultation fees and lab prices</Key> synced from partner clinics.
      </>
    ),
    status: 'Planned',
    tone: 'saffron',
  },
  {
    service: 'Messaging & calling',
    role: (
      <>
        <Key>WhatsApp, SMS and voice calls</Key> for gentle follow-up reminders.
      </>
    ),
    status: 'Planned',
    tone: 'saffron',
  },
  {
    service: 'Hosting & database',
    role: (
      <>
        <Key>Web hosting, API server and encrypted database</Key> for patient and clinic journeys.
      </>
    ),
    status: 'In the prototype',
    tone: 'olive',
  },
  {
    service: 'Consent & privacy',
    role: (
      <>
        <Key>Explicit consent gates and health-data privacy practices</Key> audited before pilot launch.
      </>
    ),
    status: 'Prototype · Audit planned',
    tone: 'saffron',
  },
];

export default function Slide07Dependencies() {
  return (
    <SlideFrame slideNumber={7} eyebrow="SECTION 3 · WHAT IT DEPENDS ON">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '16px',
        }}
      >
        <Headline size={72}>The tools and services we use.</Headline>

        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '22px',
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
                  padding: '12px 18px 12px 0',
                  width: '290px',
                  fontSize: '24px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: COLORS.olive,
                }}
              >
                Service
              </th>
              <th
                style={{
                  textAlign: 'left',
                  padding: '12px 24px 12px 0',
                  fontSize: '24px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: COLORS.olive,
                }}
              >
                What it does for us
              </th>
              <th
                style={{
                  textAlign: 'left',
                  padding: '12px 0',
                  width: '320px',
                  fontSize: '24px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: COLORS.olive,
                }}
              >
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr
                key={r.service}
                style={{
                  borderBottom: `1px solid ${COLORS.hairline}`,
                }}
              >
                <td
                  className="font-serif-display"
                  style={{
                    padding: '14px 18px 14px 0',
                    fontSize: '27px',
                    fontWeight: 600,
                    color: COLORS.charcoal,
                    verticalAlign: 'middle',
                    lineHeight: 1.2,
                  }}
                >
                  {r.service}
                </td>
                <td
                  style={{
                    padding: '14px 24px 14px 0',
                    fontSize: '24px',
                    lineHeight: 1.35,
                    color: COLORS.charcoalMuted,
                    verticalAlign: 'middle',
                  }}
                >
                  {r.role}
                </td>
                <td
                  style={{
                    padding: '14px 0',
                    verticalAlign: 'middle',
                  }}
                >
                  <Chip tone={r.tone}>{r.status}</Chip>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SlideFrame>
  );
}
