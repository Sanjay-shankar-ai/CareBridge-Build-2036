import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Body, Key, Keep, Label, Numeral, Panel } from '../components/ui';
import { COLORS } from '../theme';

const RESULTS = [
  { num: '01', text: 'Tests that get delayed.' },
  { num: '02', text: 'Reports that are hard to understand.' },
  { num: '03', text: 'Follow-up visits that are missed.' },
];

export default function Slide03Problem() {
  return (
    <SlideFrame slideNumber={3} eyebrow="SECTION 1 · PROBLEM AND SOLUTION">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingTop: '22px',
          paddingBottom: '6px',
        }}
      >
        <Headline size={78}>The problem: seeing a doctor asks a lot.</Headline>

        {/* Two columns: who has it / what the problem is */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            columnGap: '76px',
          }}
        >
          <div>
            <Label>Who has it</Label>
            <Body size={27} style={{ marginTop: '10px' }}>
              People who need to see a doctor, especially those{' '}
              <Key>most comfortable speaking Tamil, Hindi, Telugu or another Indian language</Key>,
              older patients, and families helping a relative.
            </Body>
          </div>
          <div style={{ borderLeft: `1px solid ${COLORS.hairline}`, paddingLeft: '40px' }}>
            <Label>What the problem is</Label>
            <Body size={27} style={{ marginTop: '10px' }}>
              It means searching, comparing, booking, remembering tests, uploading reports and
              understanding medical terms. <Key>Most steps rely on typing, reading and forms</Key>,
              which asks a lot when someone is unwell.
            </Body>
          </div>
        </div>

        {/* Neutral consequences row */}
        <div>
          <Label>What it leads to</Label>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              columnGap: '40px',
              marginTop: '14px',
              borderTop: `1px solid ${COLORS.hairline}`,
              paddingTop: '18px',
            }}
          >
            {RESULTS.map((r) => (
              <div key={r.num} style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
                <Numeral size={38}>{r.num}</Numeral>
                <p
                  style={{
                    margin: 0,
                    fontSize: '28px',
                    lineHeight: 1.35,
                    color: COLORS.charcoal,
                    fontWeight: 500,
                  }}
                >
                  {r.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Verified, named-source context strip */}
        <Panel style={{ padding: '20px 28px' }}>
          <p
            style={{
              margin: 0,
              fontSize: '25px',
              lineHeight: 1.42,
              color: COLORS.charcoalMuted,
            }}
          >
            <Key>Published scale:</Key> In India, <Key>315M adults live with hypertension (35.5%) and 101M with diabetes (11.4%)</Key> requiring regular visits and tests (<Keep>ICMR-INDIAB</Keep>, The Lancet, 2023), while <Key>842M+ people use the internet in Indian languages</Key> (<Keep>IAMAI-Kantar</Keep> ICUBE, 2024).
          </p>
        </Panel>
      </div>
    </SlideFrame>
  );
}
