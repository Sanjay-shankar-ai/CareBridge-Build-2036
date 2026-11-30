import React, { useEffect, useRef, useState } from 'react';

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState('default'); // default | interactive | mic | play
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reduced) {
      setEnabled(false);
      return;
    }

    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: pos.x, y: pos.y };
    let rafId = 0;

    const handleMove = (e) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      setVisible(true);

      const target = e.target;
      if (target instanceof Element) {
        const cursorEl = target.closest('[data-cursor]');
        if (cursorEl) {
          setMode(cursorEl.getAttribute('data-cursor') || 'interactive');
        } else if (target.closest('a, button, input, select, textarea, label[for]')) {
          setMode('interactive');
        } else {
          setMode('default');
        }
      }
    };

    const handleLeave = () => setVisible(false);

    const animate = () => {
      ring.x += (pos.x - ring.x) * 0.16;
      ring.y += (pos.y - ring.y) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  const isPill = mode === 'mic' || mode === 'play';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[9999] transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Trailing soft ring or voice label pill */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 flex items-center justify-center rounded-full transition-[width,height,background-color,border-color] duration-200 ease-out will-change-transform ${
          isPill
            ? mode === 'mic'
              ? 'h-12 w-16 bg-[#4A5A2A] text-[#F6F1E4] border border-[#4A5A2A] shadow-md'
              : 'h-12 w-16 bg-[#B85D3B] text-[#F6F1E4] border border-[#B85D3B] shadow-md'
            : mode === 'interactive'
            ? 'h-12 w-12 border border-[#4A5A2A]/70 bg-[#4A5A2A]/10'
            : 'h-8 w-8 border border-[#4A5A2A]/45 bg-transparent'
        }`}
      >
        {isPill && (
          <span className="text-[11px] font-medium tracking-[0.12em] uppercase">
            {mode}
          </span>
        )}
      </div>

      {/* Crisp olive center dot */}
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 rounded-full bg-[#4A5A2A] transition-[width,height,opacity] duration-150 will-change-transform ${
          isPill ? 'h-0 w-0 opacity-0' : 'h-2 w-2 opacity-100'
        }`}
      />
    </div>
  );
}
