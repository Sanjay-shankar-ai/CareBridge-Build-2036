import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Body, Key, Numeral, Label } from '../components/ui';
import { COLORS } from '../theme';

const POINTS = [
  {
    num: '01',
    section: 'Problem and solution',
    text: (
      <>
        Seeing a doctor means searching, booking, tests, reports and medical terms, mostly
        typed and read. <Key>CareBridge turns the whole journey into one voice conversation.</Key>
      </>
    ),
  },
  {
    num: '02',
    section: 'Who it is for',
    text: (
      <>
        <Key>Patients, the relatives who help them, and their clinics</Key>, starting with
        people most comfortable speaking Tamil, Hindi, Telugu or English.
      </>
    ),
  },
  {
    num: '03',
    section: 'What it depends on',
    text: (
      <>
        Wispr Flow, a language model, text-to-speech, clinic data and messaging.{' '}
        <Key>Each sits behind a swappable adapter with a fallback.</Key>
      </>
    ),
  },
  {
    num: '04',
    section: 'Launch plan',
    text: (
      <>
        <Key>A 6-week pilot with 1 to 2 partner clinics in Bengaluru</Key>, then labs,
        caregiver mode and more cities over eight months.
      </>
    ),
  },
];

export default function Slide02Summary() {
  return (
    <SlideFrame slideNumber={2} eyebrow="SUMMARY OF KEY POINTS">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '26px',
        }}
      >
        <Headline size={80}>The whole pitch, in four points.</Headline>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            columnGap: '72px',
            rowGap: '0px',
            marginTop: '48px',
            borderTop: `1px solid ${COLORS.hairline}`,
          }}
        >
          {POINTS.map((p, idx) => (
            <div
              key={p.num}
              style={{
                display: 'grid',
                gridTemplateColumns: '96px 1fr',
                columnGap: '20px',
                paddingTop: '34px',
                paddingBottom: '34px',
                borderBottom: idx < 2 ? `1px solid ${COLORS.hairline}` : 'none',
              }}
            >
              <Numeral size={64}>{p.num}</Numeral>
              <div>
                <Label>{p.section}</Label>
                <Body size={28} style={{ marginTop: '10px' }}>
                  {p.text}
                </Body>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SlideFrame>
  );
}
