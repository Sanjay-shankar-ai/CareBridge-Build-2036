import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Key, Keep, Label, Numeral, Panel } from '../components/ui';
import { COLORS } from '../theme';

const STEPS = [
  {
    num: '01',
    title: 'Speak the problem.',
    text: 'A clear symptom summary, with warning-sign checks.',
  },
  {
    num: '02',
    title: 'Choose by voice.',
    text: 'Four options read aloud: earliest, best fit, lowest cost, same doctor. A spoken yes confirms.',
  },
  {
    num: '03',
    title: 'Doctor brief.',
    text: 'The doctor receives a one-page pre-visit summary.',
  },
  {
    num: '04',
    title: 'Tests in plain words.',
    text: 'Lab options, prices and preparation reminders.',
  },
  {
    num: '05',
    title: 'Report explained.',
    text: 'Value by value (normal, slightly off, needs attention) — never diagnosed.',
  },
  {
    num: '06',
    title: 'Gentle follow-ups.',
    text: 'Reminders and, with consent, family alerts.',
  },
  {
    num: '07',
    title: 'Voice recap.',
    text: 'A short spoken summary after the visit.',
  },
];

export default function Slide04Solution() {
  return (
    <SlideFrame slideNumber={4} eyebrow="SECTION 1 · PROBLEM AND SOLUTION">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '22px',
        }}
      >
        <Headline size={68}>The solution: one voice conversation.</Headline>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 470px',
            columnGap: '56px',
            alignItems: 'start',
            marginTop: '30px',
          }}
        >
          {/* Numbered steps */}
          <ol
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              borderTop: `1px solid ${COLORS.hairline}`,
            }}
          >
            {STEPS.map((s) => (
              <li
                key={s.num}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '64px 1fr',
                  columnGap: '14px',
                  alignItems: 'baseline',
                  paddingTop: '13px',
                  paddingBottom: '13px',
                  borderBottom: `1px solid ${COLORS.hairline}`,
                }}
              >
                <Numeral size={34}>{s.num}</Numeral>
                <p
                  style={{
                    margin: 0,
                    fontSize: '27px',
                    lineHeight: 1.4,
                    color: COLORS.charcoalMuted,
                  }}
                >
                  <Key>{s.title}</Key> {s.text}
                </p>
              </li>
            ))}
          </ol>

          {/* What is built today */}
          <Panel style={{ padding: '32px 34px' }}>
            <Label>What is built today</Label>
            <p
              style={{
                margin: '16px 0 0 0',
                fontSize: '28px',
                lineHeight: 1.45,
                color: COLORS.charcoal,
              }}
            >
              <Key>A working prototype</Key> covering the voice conversation,{' '}
              <Keep>four-option</Keep> booking with voice confirmation, report
              explanation and the doctor dashboard.
            </p>
          </Panel>
        </div>
      </div>
    </SlideFrame>
  );
}
