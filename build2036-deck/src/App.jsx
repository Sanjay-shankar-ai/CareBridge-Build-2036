import React, { useEffect, useState, useCallback } from 'react';
import { SLIDES } from './slides/index.js';

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const isPrint = params.get('mode') === 'print';
  const singleSlideParam = Number(params.get('slide'));

  const [index, setIndex] = useState(() => {
    if (singleSlideParam >= 1 && singleSlideParam <= SLIDES.length) {
      return singleSlideParam - 1;
    }
    return 0;
  });

  const [scale, setScale] = useState(1);

  const recomputeScale = useCallback(() => {
    if (isPrint || singleSlideParam) return;
    const padX = 48;
    const padY = 96;
    const sx = (window.innerWidth - padX) / 1920;
    const sy = (window.innerHeight - padY) / 1080;
    setScale(Math.max(0.2, Math.min(1, sx, sy)));
  }, [isPrint, singleSlideParam]);

  useEffect(() => {
    recomputeScale();
    window.addEventListener('resize', recomputeScale);
    return () => window.removeEventListener('resize', recomputeScale);
  }, [recomputeScale]);

  useEffect(() => {
    if (isPrint || singleSlideParam) return;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPrint, singleSlideParam]);

  if (isPrint) {
    return (
      <main className="w-[1920px] bg-white">
        {SLIDES.map(({ id, Component }) => (
          <Component key={id} />
        ))}
      </main>
    );
  }

  if (singleSlideParam >= 1 && singleSlideParam <= SLIDES.length) {
    const Target = SLIDES[singleSlideParam - 1].Component;
    return (
      <main className="w-[1920px] h-[1080px] overflow-hidden bg-white">
        <Target />
      </main>
    );
  }

  const ActiveSlide = SLIDES[index].Component;

  return (
    <div className="min-h-screen w-full bg-[#1F1E1C] flex flex-col items-center justify-center px-6 py-4 select-none">
      <div
        className="relative overflow-hidden shadow-2xl rounded-sm"
        style={{
          width: `${Math.round(1920 * scale)}px`,
          height: `${Math.round(1080 * scale)}px`,
        }}
      >
        <div
          style={{
            width: '1920px',
            height: '1080px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <ActiveSlide />
        </div>
      </div>

      <nav className="mt-4 flex items-center gap-4 text-[#EAE5D9] text-sm">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="px-3.5 py-1.5 rounded-md border border-[#4E4B45] bg-[#2D2B27] hover:bg-[#3A3732] disabled:opacity-35 cursor-pointer"
        >
          ← Prev
        </button>
        <span className="tabular-nums font-medium">
          Slide {index + 1} / {SLIDES.length} — {SLIDES[index].title}
        </span>
        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
          disabled={index === SLIDES.length - 1}
          className="px-3.5 py-1.5 rounded-md border border-[#4E4B45] bg-[#2D2B27] hover:bg-[#3A3732] disabled:opacity-35 cursor-pointer"
        >
          Next →
        </button>
      </nav>
    </div>
  );
}
