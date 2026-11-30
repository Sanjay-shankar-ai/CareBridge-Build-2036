import React from 'react';
import SlideFrame from '../components/SlideFrame';
import { Headline, Key, Keep, Label, Numeral } from '../components/ui';
import { COLORS } from '../theme';

const USERS = [
  {
    num: '01',
    role: 'The patient',
    name: 'Lakshmi, 68',
    script: 'தமிழ்',
    who: 'Example persona. Speaks Tamil and manages regular visits.',
    needs: 'To be understood and to stay in control of her care.',
    helps: (
      <>
        <Key>She speaks, chooses and confirms</Key> in her own language.
      </>
    ),
  },
  {
    num: '02',
    role: 'The caregiver',
    name: 'A relative',
    script: null,
    who: 'A family member who helps, always with consent.',
    needs: 'Clarity about the plan and timely reminders.',
    helps: (
      <>
        <Key>Keeps them informed</Key>, with every action visible.
      </>
    ),
  },
  {
    num: '03',
    role: 'The doctor and clinic',
    name: 'The care team',
    script: null,
    who: 'Neighbourhood doctors and front-desk teams.',
    needs: 'Consultation time for care, and continuity after the visit.',
    helps: (
      <>
        <Key>A <Keep>one-page</Keep> brief before</Key> and <Keep>follow-through</Keep> after.
      </>
    ),
  },
];

function Row({ label, children, accent = false }) {
  return (
    <div style={{ marginTop: '22px' }}>
      <h3
        style={{
          margin: 0,
          fontSize: '24px',
          fontWeight: 700,
          color: accent ? COLORS.olive : COLORS.charcoal,
        }}
      >
        {label}
      </h3>
      <p
        style={{
          margin: '4px 0 0 0',
          fontSize: '28px',
          lineHeight: 1.42,
          color: accent ? COLORS.charcoal : COLORS.charcoalMuted,
        }}
      >
        {children}
      </p>
    </div>
  );
}

export default function Slide05Users() {
  return (
    <SlideFrame slideNumber={5} eyebrow="SECTION 2 · WHO IT IS FOR">
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '22px',
        }}
      >
        <Headline size={80}>Our users: three people, one journey.</Headline>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            marginTop: '40px',
            borderTop: `1px solid ${COLORS.hairline}`,
            paddingTop: '30px',
          }}
        >
          {USERS.map((u, idx) => (
            <article
              key={u.num}
              style={{
                paddingLeft: idx === 0 ? 0 : '40px',
                paddingRight: idx === USERS.length - 1 ? 0 : '40px',
                borderLeft: idx === 0 ? 'none' : `1px solid ${COLORS.hairline}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px' }}>
                <Numeral size={36}>{u.num}</Numeral>
                <Label>{u.role}</Label>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', marginTop: '10px' }}>
                <h2
                  className="font-serif-display"
                  style={{ margin: 0, fontSize: '44px', fontWeight: 500, color: COLORS.charcoal }}
                >
                  {u.name}
                </h2>
                {u.script && (
                  <span className="font-tamil" style={{ fontSize: '28px', color: COLORS.olive }}>
                    {u.script}
                  </span>
                )}
              </div>

              <Row label="Who they are">{u.who}</Row>
              <Row label="What they need">{u.needs}</Row>
              <div style={{ borderTop: `1px solid ${COLORS.hairline}`, marginTop: '22px' }} />
              <Row label="How CareBridge helps" accent>
                {u.helps}
              </Row>
            </article>
          ))}
        </div>
      </div>
    </SlideFrame>
  );
}
