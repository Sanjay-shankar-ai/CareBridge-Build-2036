import React, { useEffect, useState } from 'react';
import { SLIDES } from './slides';
import { COLORS, SLIDE } from './theme';

function getQueryMode() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const slideParam = params.get('slide');
  if (mode === 'print') return { type: 'print' };
  if (slideParam) {
    const idx = Number.parseInt(slideParam, 10);
    if (Number.isFinite(idx) && idx >= 1 && idx <= SLIDES.length) {
      return { type: 'single', index: idx - 1 };
    }
  }
  return { type: 'preview' };
}

export default function App() {
  const route = getQueryMode();

  // Print mode: all 9 slides stacked at exact 1920x1080 for Playwright PDF export
  if (route.type === 'print') {
    return (
      <div
        style={{
          width: `${SLIDE.width}px`,
          backgroundColor: COLORS.cream,
          margin: 0,
          padding: 0,
        }}
      >
        {SLIDES.map(({ id, Component }) => (
          <div key={id} className="print-slide-page">
            <Component />
          </div>
        ))}
      </div>
    );
  }

  // Single-slide mode: exact 1920x1080 frame at (0,0) for still PNG and 100% crop captures
  if (route.type === 'single') {
    const { Component } = SLIDES[route.index];
    return (
      <div
        style={{
          width: `${SLIDE.width}px`,
          height: `${SLIDE.height}px`,
          overflow: 'hidden',
          backgroundColor: COLORS.cream,
        }}
      >
        <Component />
      </div>
    );
  }

  // Interactive browser preview with arrow-key navigation
  return <InteractiveDeckViewer />;
}

function InteractiveDeckViewer() {
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const computeScale = () => {
      const padX = 48;
      const padY = 104;
      const availW = Math.max(320, window.innerWidth - padX);
      const availH = Math.max(200, window.innerHeight - padY);
      setScale(Math.min(availW / SLIDE.width, availH / SLIDE.height, 1));
    };
    computeScale();
    window.addEventListener('resize', computeScale);
    return () => window.removeEventListener('resize', computeScale);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setIndex(SLIDES.length - 1);
      } else if (e.key >= '1' && e.key <= '9') {
        const target = Number(e.key) - 1;
        if (target < SLIDES.length) setIndex(target);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const current = SLIDES[index];
  const SlideComponent = current.Component;

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#23221E',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 24px 28px 24px',
        gap: '16px',
      }}
    >
      {/* Scaled 16:9 slide stage */}
      <div
        style={{
          width: `${Math.round(SLIDE.width * scale)}px`,
          height: `${Math.round(SLIDE.height * scale)}px`,
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '10px',
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div
          style={{
            width: `${SLIDE.width}px`,
            height: `${SLIDE.height}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <SlideComponent />
        </div>
      </div>

      {/* Slim preview controls bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          backgroundColor: '#2F2E29',
          color: COLORS.cream,
          padding: '8px 18px',
          borderRadius: '9999px',
          fontSize: '14px',
          border: '1px solid #44423B',
        }}
      >
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          style={{
            backgroundColor: 'transparent',
            border: '1px solid #57554C',
            color: COLORS.cream,
            borderRadius: '9999px',
            padding: '4px 12px',
            cursor: index === 0 ? 'not-allowed' : 'pointer',
            opacity: index === 0 ? 0.4 : 1,
          }}
        >
          ← Prev
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              title={`${s.id}. ${s.name}`}
              style={{
                width: i === index ? '26px' : '10px',
                height: '10px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: i === index ? '#A6BA82' : '#656258',
                cursor: 'pointer',
                transition: 'width 160ms ease',
              }}
            />
          ))}
        </div>

        <span style={{ minWidth: '170px', textAlign: 'center', color: '#E2D9C4' }}>
          {String(current.id).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')} · {current.name}
        </span>

        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
          disabled={index === SLIDES.length - 1}
          style={{
            backgroundColor: 'transparent',
            border: '1px solid #57554C',
            color: COLORS.cream,
            borderRadius: '9999px',
            padding: '4px 12px',
            cursor: index === SLIDES.length - 1 ? 'not-allowed' : 'pointer',
            opacity: index === SLIDES.length - 1 ? 0.4 : 1,
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
