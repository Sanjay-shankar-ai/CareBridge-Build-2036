import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Square, Play } from 'lucide-react';

const SAMPLES = [
  {
    id: 'hi',
    label: 'हिन्दी + English',
    locale: 'hi-IN',
    utterance:
      'तीन दिन से सुबह चक्कर आ रहा है और सीढ़ियाँ चढ़ने में थकान लगती है। BP की गोली रोज़ ले रही हूँ।',
    transliteration:
      '“Teen din se subah chakkar aa raha hai aur seedhiyaan chadhne mein thakaan lagti hai. BP ki goli roz le rahi hoon.”',
    summary: {
      language: 'Hindi (code-mixed)',
      onset: '3 days ago, mostly mornings',
      symptoms: ['Morning dizziness', 'Fatigue climbing stairs'],
      severity: 'Moderate · No emergency red flags',
      medications: 'Daily blood pressure tablet',
      specialty: 'General Medicine',
    },
  },
  {
    id: 'ta',
    label: 'தமிழ்',
    locale: 'ta-IN',
    utterance:
      'இரண்டு நாளா லேசா காய்ச்சல் இருக்கு, தொண்டை வலியும் இருமலும் ராத்திரி அதிகமா இருக்கு.',
    transliteration:
      '“Irandu naalaa lesaa kaaychal irukku, thondai valiyum irumalum raathiri adhigamaa irukku.”',
    summary: {
      language: 'Tamil',
      onset: '2 days ago, worse at night',
      symptoms: ['Mild fever', 'Sore throat', 'Nighttime cough'],
      severity: 'Mild to moderate · No breathing distress',
      medications: 'None reported yet',
      specialty: 'General Medicine / ENT',
    },
  },
  {
    id: 'en',
    label: 'English',
    locale: 'en-IN',
    utterance:
      'My sugar reading was 188 after lunch yesterday and my feet have felt tingly for two weeks.',
    transliteration:
      'Spoken directly in everyday English — no forms to fill.',
    summary: {
      language: 'English',
      onset: '2 weeks (tingling feet)',
      symptoms: ['Elevated post-meal blood sugar (188)', 'Tingling in feet'],
      severity: 'Needs timely review · No acute red flags',
      medications: 'Ask about current diabetes tablets',
      specialty: 'Endocrinology',
    },
  },
  {
    id: 'te',
    label: 'తెలుగు',
    locale: 'te-IN',
    utterance:
      'వారం రోజులుగా భోజనం తర్వాత కడుపు మంటగా ఉంది, రాత్రి నిద్ర పట్టడం లేదు.',
    transliteration:
      '“Vaaram rojulugaa bhojanam tarvaata kadupu mantagaa undi, raatri nidra pattadam ledu.”',
    summary: {
      language: 'Telugu',
      onset: '1 week, after meals',
      symptoms: ['Burning upper stomach after meals', 'Disturbed sleep'],
      severity: 'Mild to moderate · No chest pain or bleeding',
      medications: 'None reported yet',
      specialty: 'General Medicine / Gastroenterology',
    },
  },
];

const WAVE_BARS = [24, 52, 78, 42, 88, 64, 34, 72, 94, 58, 36, 80, 62, 46, 84, 50, 30, 68, 86, 44, 56, 74, 38, 60];

export default function LiveVoiceDemo() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [revealedCount, setRevealedCount] = useState(999);
  const [showSummary, setShowSummary] = useState(true);
  const timerRef = useRef(null);

  const sample = SAMPLES[selectedIdx];
  const words = sample.utterance.split(' ');

  const stopDemo = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
    setRevealedCount(words.length);
    setShowSummary(true);
  };

  const runDemo = (idx = selectedIdx) => {
    stopDemo();
    const target = SAMPLES[idx];
    const targetWords = target.utterance.split(' ');
    setSelectedIdx(idx);
    setPlaying(true);
    setRevealedCount(1);
    setShowSummary(false);

    // Optional real browser speech synthesis if available
    if ('speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(target.utterance);
        utter.lang = target.locale;
        utter.rate = 0.94;
        window.speechSynthesis.speak(utter);
      } catch {
        // visual playback still runs smoothly
      }
    }

    let step = 1;
    timerRef.current = setInterval(() => {
      step += 1;
      setRevealedCount(step);
      if (step >= targetWords.length) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setTimeout(() => {
          setShowSummary(true);
          setPlaying(false);
        }, 380);
      }
    }, 185);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  return (
    <section
      id="voice-demo"
      className="border-y border-[#D8CEB8] bg-[#EFE8D6]/80 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A5A2A]">
              Hear how it listens
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-medium text-[#24241E] sm:text-4xl">
              Spoken in any home language. Understood cleanly.
            </h2>
          </div>

          {/* Language selector pills */}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sample spoken languages">
            {SAMPLES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                data-cursor="play"
                onClick={() => runDemo(idx)}
                className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors ${
                  selectedIdx === idx
                    ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                    : 'border-[#C9BFA9] bg-[#F6F1E4] text-[#24241E] hover:border-[#4A5A2A]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main interactive demo strip */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Animated Waveform + Heard Speech */}
          <div className="flex flex-col justify-between rounded-[24px] border border-[#D8CEB8] bg-[#F6F1E4] p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  data-cursor="play"
                  onClick={() => (playing ? stopDemo() : runDemo(selectedIdx))}
                  aria-label={playing ? 'Stop voice sample' : 'Play voice sample'}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#4A5A2A] text-[#F6F1E4] transition-transform hover:scale-105 hover:bg-[#37451D]"
                >
                  {playing ? <Square className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
                </button>
                <div>
                  <p className="text-sm font-semibold text-[#24241E]">
                    {playing ? 'Listening & detecting language…' : 'Press play to hear a sample turn'}
                  </p>
                  <p className="text-xs text-[#56554A]">
                    Detected language: <span className="font-medium text-[#4A5A2A]">{sample.summary.language}</span>
                  </p>
                </div>
              </div>
              <Volume2 className="h-5 w-5 text-[#8B9B6E]" aria-hidden="true" />
            </div>

            {/* Waveform visualization */}
            <div
              className="my-7 flex h-20 items-center justify-between gap-1.5 rounded-2xl bg-[#EFE8D6] px-5 py-3"
              aria-hidden="true"
            >
              {WAVE_BARS.map((height, i) => (
                <span
                  key={i}
                  className="w-full rounded-full transition-all duration-200"
                  style={{
                    height: playing
                      ? `${Math.max(18, ((height + ((i * 19 + revealedCount * 23) % 45)) % 95))}%`
                      : `${Math.round(height * 0.42)}%`,
                    backgroundColor: playing
                      ? i % 5 === 0
                        ? '#B85D3B'
                        : '#4A5A2A'
                      : '#8B9B6E',
                  }}
                />
              ))}
            </div>

            {/* Live transcript appearance */}
            <div aria-live="polite">
              <p className="text-lg font-medium leading-relaxed text-[#24241E] sm:text-xl">
                {words.slice(0, revealedCount).join(' ')}
                {playing && (
                  <span className="ml-1 inline-block h-5 w-0.5 animate-pulse bg-[#B85D3B] align-middle" />
                )}
              </p>
              <p className="mt-2.5 text-sm italic text-[#56554A]">
                {sample.transliteration}
              </p>
            </div>
          </div>

          {/* Right: Structured Symptom Summary Output */}
          <div className="rounded-[24px] border border-[#D8CEB8] bg-[#24241E] p-6 text-[#F6F1E4] sm:p-8 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#F6F1E4]/15 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#A8B88C]">
                  Structured symptom summary
                </p>
                <p className="mt-1 text-sm text-[#DDD4BF]">
                  Ready for doctor matching &amp; pre-visit brief
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  showSummary
                    ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                    : 'bg-[#F6F1E4]/10 text-[#DDD4BF]'
                }`}
              >
                {showSummary ? 'Captured' : 'Listening…'}
              </span>
            </div>

            <dl
              className={`mt-5 space-y-4 text-sm transition-opacity duration-300 ${
                showSummary ? 'opacity-100' : 'opacity-45'
              }`}
            >
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#A8B88C]">Onset &amp; Pattern</dt>
                <dd className="mt-1 font-medium text-[#F6F1E4]">{sample.summary.onset}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#A8B88C]">Key Symptoms</dt>
                <dd className="mt-1.5 flex flex-wrap gap-2">
                  {sample.summary.symptoms.map((sym) => (
                    <span
                      key={sym}
                      className="rounded-lg bg-[#F6F1E4]/10 px-3 py-1 text-xs font-medium text-[#F6F1E4]"
                    >
                      {sym}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#A8B88C]">Safety Check</dt>
                <dd className="mt-1 text-[#EFE8D6]">{sample.summary.severity}</dd>
              </div>
              <div className="grid grid-cols-2 gap-4 border-t border-[#F6F1E4]/15 pt-4">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-[#A8B88C]">Current Meds</dt>
                  <dd className="mt-1 text-xs text-[#EFE8D6]">{sample.summary.medications}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-[#A8B88C]">Suggested Clinic</dt>
                  <dd className="mt-1 text-xs font-semibold text-[#E8B197]">
                    {sample.summary.specialty}
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
