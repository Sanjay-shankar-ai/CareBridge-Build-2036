import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Body, Key, Keep, Label, Panel } from '../components/ui';
import { COLORS } from '../theme';

const STEPS = [
  {
    code: '(a)',
    title: 'Supported-language internet users (top-down)',
    value: '~470M people (56% × 842M)',
    note: (
      <>
        842M+ Indic-language internet users (<Keep>IAMAI-Kantar</Keep> ICUBE, 2024); Hindi
        43.6%, Telugu 6.7%, Tamil 5.7% = 56.0% of India (Census of India, 2011).
      </>
    ),
  },
  {
    code: '(b)',
    title: 'Adults with recurring care need (our assumption)',
    value: '25% share → ~118M adults',
    note: (
      <>
        Conservative vs. 35.5% adult hypertension prevalence (<Keep>ICMR-INDIAB</Keep>, The
        Lancet, 2023).
      </>
    ),
  },
  {
    code: '(c)',
    title: 'Starting city clinics (Bengaluru Urban)',
    value: '6,900+ registered facilities',
    note: 'Private medical establishments under Karnataka KPME records; we target 500 neighborhood clinics first.',
  },
  {
    code: '(d)',
    title: 'Reachable starting market (our assumption)',
    value: '~750K active patients / year',
    note: '500 target Bengaluru clinics × 1,500 active patients per clinic per year (our estimate).',
  },
];

export default function Slide06MarketSize() {
  return (
    <SlideFrame slideNumber={6} eyebrow="SECTION 2 · WHO IT IS FOR">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '18px',
        }}
      >
        <Headline size={72}>How many of them there could be.</Headline>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.38fr 1fr',
            columnGap: '48px',
            alignItems: 'stretch',
            marginTop: '24px',
            flex: 1,
          }}
        >
          {/* Left: Top-down (a, b) and bottom-up (c, d) sizing */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              borderTop: `1px solid ${COLORS.hairline}`,
            }}
          >
            {STEPS.map((s) => (
              <div
                key={s.code}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '52px 1fr',
                  columnGap: '12px',
                  paddingTop: '15px',
                  paddingBottom: '15px',
                  borderBottom: `1px solid ${COLORS.hairline}`,
                }}
              >
                <span
                  className="font-serif-display"
                  style={{
                    fontSize: '28px',
                    fontWeight: 600,
                    color: COLORS.saffron,
                  }}
                >
                  {s.code}
                </span>
                <div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '25px',
                      lineHeight: 1.32,
                      color: COLORS.charcoal,
                    }}
                  >
                    <Key>{s.title}:</Key>{' '}
                    <span style={{ color: COLORS.olive, fontWeight: 700 }}>
                      {s.value}
                    </span>
                  </p>
                  <p
                    style={{
                      margin: '4px 0 0 0',
                      fontSize: '24px',
                      lineHeight: 1.34,
                      color: COLORS.charcoalMuted,
                    }}
                  >
                    {s.note}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Estimates summary panel + first-year target derivation */}
          <Panel
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '30px 34px',
            }}
          >
            <div>
              <Label>Estimates (not claims)</Label>

              <div style={{ marginTop: '20px' }}>
                <div style={{ fontSize: '24px', fontWeight: 600, color: COLORS.charcoalMuted }}>
                  Starting market (500 Bengaluru clinics)
                </div>
                <div
                  className="font-serif-display"
                  style={{
                    marginTop: '4px',
                    fontSize: '84px',
                    fontWeight: 500,
                    color: COLORS.olive,
                    lineHeight: 1.0,
                  }}
                >
                  ~750K
                </div>
              </div>

              <div
                style={{
                  marginTop: '14px',
                  marginBottom: '10px',
                  fontSize: '28px',
                  color: COLORS.saffron,
                  fontWeight: 600,
                }}
              >
                → Expansion market (Tamil, Hindi, Telugu)
              </div>

              <div
                className="font-serif-display"
                style={{
                  fontSize: '84px',
                  fontWeight: 500,
                  color: COLORS.charcoal,
                  lineHeight: 1.0,
                }}
              >
                ~118M
              </div>
            </div>

            <div
              style={{
                borderTop: `1px solid ${COLORS.hairline}`,
                paddingTop: '16px',
                marginTop: '16px',
              }}
            >
              <Label as="h3">First-year target (our assumption)</Label>
              <Body size={24} color={COLORS.charcoal} style={{ marginTop: '6px', lineHeight: 1.38 }}>
                <Key>20 partner clinics × 1,500 active patients × 20% voice opt-in</Key> ={' '}
                <Key>6,000 active patients</Key> in year one.
              </Body>
            </div>
          </Panel>
        </div>
      </div>
    </SlideFrame>
  );
}
