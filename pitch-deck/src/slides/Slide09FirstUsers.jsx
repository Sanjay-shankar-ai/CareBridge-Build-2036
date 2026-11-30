import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Body, Key, Keep, Label, Numeral, Panel } from '../components/ui';
import { COLORS } from '../theme';

const STEPS = [
  {
    num: '01',
    text: (
      <>
        <Key>Start with 1 to 2 partner clinics in Bengaluru</Key> where the product is
        tested.
      </>
    ),
  },
  {
    num: '02',
    text: (
      <>
        <Key>Onboard doctors first</Key> to fit <Keep>pre-visit</Keep> briefs and{' '}
        <Keep>follow-ups</Keep> to clinic work.
      </>
    ),
  },
  {
    num: '03',
    text: (
      <>
        <Key>Invite existing patients at the front desk</Key> with a simple QR code and{' '}
        <Keep>staff-assisted</Keep> first use.
      </>
    ),
  },
  {
    num: '04',
    text: (
      <>
        <Key>Offer a family helper option</Key> with explicit consent for older patients
        who want a relative involved.
      </>
    ),
  },
  {
    num: '05',
    text: (
      <>
        <Key>Run a <Keep>6-week</Keep> pilot</Key> in Tamil (<span className="font-tamil">தமிழ்</span>),
        Hindi (<span className="font-hindi">हिन्दी</span>) and English, collecting weekly
        feedback from patients and doctors.
      </>
    ),
  },
];

export default function Slide09FirstUsers() {
  return (
    <SlideFrame slideNumber={9} eyebrow="SECTION 4 · LAUNCH PLAN">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '22px',
        }}
      >
        <Headline size={78}>How we reach our first users.</Headline>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 480px',
            columnGap: '56px',
            alignItems: 'start',
            marginTop: '34px',
          }}
        >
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
                  gridTemplateColumns: '68px 1fr',
                  columnGap: '16px',
                  alignItems: 'baseline',
                  paddingTop: '18px',
                  paddingBottom: '18px',
                  borderBottom: `1px solid ${COLORS.hairline}`,
                }}
              >
                <Numeral size={36}>{s.num}</Numeral>
                <Body size={28}>{s.text}</Body>
              </li>
            ))}
          </ol>

          <Panel style={{ padding: '34px 36px' }}>
            <Label>First-user pilot goal</Label>
            <p
              style={{
                margin: '14px 0 0 0',
                fontSize: '25px',
                lineHeight: 1.4,
                color: COLORS.charcoalMuted,
              }}
            >
              Target for our <Keep>6-week</Keep> Bengaluru pilot (goal, not claim):
            </p>
            <div
              className="font-serif-display"
              style={{
                marginTop: '20px',
                fontSize: '58px',
                fontWeight: 500,
                color: COLORS.olive,
                lineHeight: 1.08,
              }}
            >
              1 to 2 clinics
            </div>
            <div
              className="font-serif-display"
              style={{
                marginTop: '12px',
                fontSize: '58px',
                fontWeight: 500,
                color: COLORS.charcoal,
                lineHeight: 1.08,
              }}
            >
              150 to 250 patients
            </div>
            <p
              style={{
                margin: '22px 0 0 0',
                paddingTop: '16px',
                borderTop: `1px solid ${COLORS.hairline}`,
                fontSize: '24px',
                lineHeight: 1.4,
                color: COLORS.charcoalMuted,
              }}
            >
              Our assumption: ~15 to 20 consented patients onboarded per clinic each week,
              reviewed weekly before expanding.
            </p>
          </Panel>
        </div>
      </div>
    </SlideFrame>
  );
}
