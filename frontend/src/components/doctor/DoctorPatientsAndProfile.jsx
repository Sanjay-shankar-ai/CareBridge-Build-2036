import React, { useState } from 'react';
import { PhoneCall, FileText, Calendar, Check, Search } from 'lucide-react';
import { Button, Card, Chip } from '../ui';

export function DoctorPatientsView({ patients = [], onOpenBrief, onOpenReport }) {
  const [query, setQuery] = useState('');
  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.chiefComplaint.toLowerCase().includes(query.toLowerCase()) ||
      p.phone.includes(query)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
            Clinic roster
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-medium text-[#24241E]">
            Patients under your care
          </h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B695D]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, symptom, or phone…"
            className="min-h-[42px] w-full rounded-full border border-[#C9BFA9] bg-[#FBF8F0] pl-10 pr-4 text-xs text-[#24241E] focus:border-[#4A5A2A] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((p) => (
          <Card
            key={p.id}
            tone={p.hasCritical ? 'terracotta' : 'cream'}
            className="flex flex-col justify-between p-5 space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl font-medium text-[#24241E]">
                    {p.name}, {p.age}
                  </h2>
                  <p className="text-xs text-[#56554A]">
                    <a href={`tel:${p.phone}`} className="font-semibold text-[#4A5A2A] hover:underline">
                      {p.phone}
                    </a>{' '}
                    · Language: {p.language.toUpperCase()}
                  </p>
                </div>
                <Chip
                  tone={p.hasCritical ? 'critical' : 'confirmed'}
                  label={p.hasCritical ? 'Critical lab' : p.status}
                />
              </div>
              <p className="text-sm text-[#24241E]">{p.chiefComplaint}</p>
              <p className="text-xs text-[#56554A]">
                <strong>Meds:</strong> {p.medications}
              </p>
              {p.caregiver && (
                <p className="text-xs text-[#56554A]">
                  <strong>Caregiver:</strong> {p.caregiver}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#E3DCC9] pt-3">
              <Button variant="primary" size="sm" onClick={() => onOpenBrief?.(p.appointmentId)}>
                <Calendar className="h-3.5 w-3.5" />
                Pre-visit brief
              </Button>
              <Button variant="outline" size="sm" onClick={() => onOpenReport?.(p.id)} className="bg-[#F6F1E4]">
                <FileText className="h-3.5 w-3.5 text-[#4A5A2A]" />
                Reports
              </Button>
              <a
                href={`tel:${p.phone}`}
                className="ml-auto inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#4A5A2A] hover:bg-[#EFE8D6]"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Call
              </a>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DoctorProfileView({ doctor, onSaveProfile }) {
  const [clinicName, setClinicName] = useState(doctor?.clinicName || '');
  const [hours, setHours] = useState(doctor?.hours || '');
  const [fee, setFee] = useState(String(doctor?.fee || 500));
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSaveProfile?.({
      clinicName: clinicName.trim(),
      hours: hours.trim(),
      fee: Number(fee) || 500,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
          Clinician profile
        </p>
        <h1 className="font-editorial mt-1 text-3xl font-medium text-[#24241E]">
          {doctor?.name}
        </h1>
        <p className="mt-1 text-sm text-[#56554A]">
          {doctor?.specialty} · Reg. {doctor?.registrationNumber} · {doctor?.experienceYears} years experience
        </p>
      </div>

      <Card tone="sand" className="p-6 space-y-5">
        <p className="text-sm leading-relaxed text-[#24241E]">{doctor?.bio}</p>

        <form onSubmit={handleSubmit} className="space-y-4 border-t border-[#DDD4BE] pt-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#24241E]">Clinic name</label>
            <input
              type="text"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#C9BFA9] bg-[#FBF8F0] px-4 text-sm text-[#24241E]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#24241E]">Clinic hours</label>
              <input
                type="text"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#C9BFA9] bg-[#FBF8F0] px-4 text-sm text-[#24241E]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#24241E]">
                Consultation fee (₹)
              </label>
              <input
                type="number"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#C9BFA9] bg-[#FBF8F0] px-4 text-sm text-[#24241E]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" variant="primary" size="md">
              Save clinic details
            </Button>
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F4E22]">
                <Check className="h-4 w-4" />
                Saved
              </span>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
