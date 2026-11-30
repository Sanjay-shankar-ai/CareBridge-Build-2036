import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE } from '../theme';
import { SceneStage } from '../components/FilmSurface';
import { Eyebrow, MaskedWords } from '../components/KineticText';
import { findPhraseFrame } from '../utils/timing';

const TRUST_STATEMENTS = [
  { num: '01', text: 'Explains, never diagnoses', keyword: 'explains' },
  { num: '02', text: 'Confirms before acting', keyword: 'confirms' },
  { num: '03', text: 'A human, one tap away', keyword: 'human' },
  { num: '04', text: 'Voice input with Wispr Flow', keyword: 'just' },
];

/**
 * Scene 12: Four trust statements revealed cleanly ONE AT A TIME in sync with the voice,
 * resolving into "Just voice, in your language."
 */
export default function Scene12Safety({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const t1 = findPhraseFrame(scene.words, 'explains', 100, fps, -12);
  const t2 = findPhraseFrame(scene.words, 'confirms', 210, fps, -12);
  const t3 = findPhraseFrame(scene.words, 'human', 315, fps, -12);
  const tAway = findPhraseFrame(scene.words, 'away', t3 + 96, fps, 14);
  const tJustVoice = findPhraseFrame(scene.words, 'just voice', Math.round(dur * 0.78), fps, -10);
  const t4 = Math.min(tJustVoice - 48, tAway);

  const statementStarts = [Math.min(20, t1), t2, t3, Math.max(t3 + 64, t4)];

  const listExit = interpolate(frame, [tJustVoice - 24, tJustVoice - 4], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });

  const closingIn = interpolate(frame, [tJustVoice, tJustVoice + 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="center" driftFrom={1.0} driftTo={1.022}>
      {/* PHASE 1: Four Trust Statements Revealed One at a Time in Sync with Narration */}
      {listExit > 0.01 && (
        <AbsoluteFill
          style={{
            paddingTop: SAFE.top,
            paddingLeft: SAFE.x + 24,
            paddingRight: SAFE.x + 24,
            paddingBottom: SAFE.bottomCaptionClearance,
            justifyContent: 'center',
            opacity: listExit,
            transform: `translate3d(0, ${interpolate(listExit, [0, 1], [-20, 0])}px, 0)`,
          }}
        >
          <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28} style={{ marginBottom: 32 }}>
            BUILT WITH CARE
          </Eyebrow>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {TRUST_STATEMENTS.map((st, idx) => {
              const start = statementStarts[idx];
              const p = interpolate(frame, [start, start + 28], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: EASE_ENTER,
              });
              const isCurrent =
                frame >= start &&
                (idx === TRUST_STATEMENTS.length - 1 || frame < statementStarts[idx + 1]);

              return (
                <div
                  key={st.num}
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 42,
                    padding: '26px 0',
                    borderTop: `1.5px solid ${COLORS.stone}`,
                    borderBottom: idx === TRUST_STATEMENTS.length - 1 ? `1.5px solid ${COLORS.stone}` : 'none',
                    opacity: p * (isCurrent ? 1 : 0.72),
                    transform: `translate3d(0, ${interpolate(p, [0, 1], [26, 0])}px, 0)`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 28,
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      color: isCurrent ? COLORS.olive : COLORS.muted,
                      width: 60,
                      flexShrink: 0,
                    }}
                  >
                    {st.num}
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.serif,
                      fontSize: 64,
                      fontWeight: 500,
                      letterSpacing: '-0.022em',
                      color: isCurrent ? COLORS.charcoal : COLORS.muted,
                      lineHeight: 1.12,
                    }}
                  >
                    {st.text}
                  </span>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 2: Closing Promise — "Just voice, in your language." */}
      {closingIn > 0.01 && (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance - 20,
            opacity: closingIn,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <MaskedWords
              text="Just voice,"
              startFrame={tJustVoice}
              staggerFrames={5}
              wordDuration={30}
              fontSize={98}
              align="center"
              color={COLORS.charcoal}
            />
            <MaskedWords
              text="in your language."
              highlightWords={['in', 'your', 'language']}
              italicWords={['in', 'your', 'language']}
              highlightColor={COLORS.olive}
              startFrame={tJustVoice + 14}
              staggerFrames={5}
              wordDuration={32}
              fontSize={106}
              align="center"
              color={COLORS.olive}
            />
          </div>
        </AbsoluteFill>
      )}
    </SceneStage>
  );
}
