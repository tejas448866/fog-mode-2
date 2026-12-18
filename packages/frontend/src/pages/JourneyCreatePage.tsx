import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmergencyRequirements } from '@fogmode/shared';
import { AlertCircle, CheckCircle2, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useFogMode } from '../context/FogModeContext';

interface LegDraft {
  trainNumber: string;
  trainName: string;
  originStationCode: string;
  originStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  arrivalPlatform: string;
  departurePlatform: string;
  manualTransferOverrideMinutes: string;
}

function defaultIsoOffset(mins: number): string {
  const d = new Date(Date.now() + mins * 60000);
  d.setSeconds(0, 0);
  return d.toISOString().slice(0, 16);
}

export function JourneyCreatePage() {
  const { stations, refreshAll, setSelectedJourneyId } = useFogMode();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('New Delhi → Agra → Jhansi → Bhopal');
  const [legs, setLegs] = useState<LegDraft[]>([
    {
      trainNumber: '12002',
      trainName: 'Bhopal Shatabdi Express',
      originStationCode: 'NDLS',
      originStationName: 'New Delhi Junction',
      destinationStationCode: 'AGC',
      destinationStationName: 'Agra Cantt',
      scheduledDeparture: defaultIsoOffset(15),
      scheduledArrival: defaultIsoOffset(130),
      departurePlatform: '1',
      arrivalPlatform: '2',
      manualTransferOverrideMinutes: '',
    },
    {
      trainNumber: '12628',
      trainName: 'Karnataka Express',
      originStationCode: 'AGC',
      originStationName: 'Agra Cantt',
      destinationStationCode: 'BPL',
      destinationStationName: 'Rani Kamalapati (Bhopal)',
      scheduledDeparture: defaultIsoOffset(155),
      scheduledArrival: defaultIsoOffset(420),
      departurePlatform: '4',
      arrivalPlatform: '2',
      manualTransferOverrideMinutes: '',
    },
  ]);

  const [emergency, setEmergency] = useState<EmergencyRequirements>({
    elderlyPassenger: false,
    travelingWithChildren: false,
    accessibilityRequired: false,
    additionalTransferMinutes: 0,
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const updateLeg = (idx: number, field: keyof LegDraft, val: string) => {
    setLegs((prev) => prev.map((l, i) => (i === idx ? { ...l, [field]: val } : l)));
  };

  const handleStationPick = (idx: number, which: 'origin' | 'destination', code: string) => {
    const st = stations.find((s) => s.stationCode === code);
    setLegs((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        return which === 'origin'
          ? { ...l, originStationCode: code, originStationName: st?.name ?? code }
          : { ...l, destinationStationCode: code, destinationStationName: st?.name ?? code };
      })
    );
  };

  const addLeg = () => {
    const last = legs[legs.length - 1];
    setLegs((prev) => [
      ...prev,
      {
        trainNumber: '22691',
        trainName: 'Rajdhani Connecting',
        originStationCode: last?.destinationStationCode || 'VGLJ',
        originStationName: last?.destinationStationName || 'Virangana Lakshmibai Jhansi',
        destinationStationCode: 'BPL',
        destinationStationName: 'Rani Kamalapati (Bhopal)',
        scheduledDeparture: defaultIsoOffset(200),
        scheduledArrival: defaultIsoOffset(360),
        departurePlatform: '1',
        arrivalPlatform: '2',
        manualTransferOverrideMinutes: '',
      },
    ]);
  };

  const removeLeg = (idx: number) => {
    if (legs.length <= 2) return;
    setLegs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreate = async () => {
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        monitoringEnabled: true,
        emergencyOverride: emergency,
        legs: legs.map((l, idx) => ({
          sequence: idx,
          trainNumber: l.trainNumber.trim(),
          trainName: l.trainName.trim(),
          originStationCode: l.originStationCode.trim().toUpperCase(),
          originStationName: l.originStationName.trim(),
          destinationStationCode: l.destinationStationCode.trim().toUpperCase(),
          destinationStationName: l.destinationStationName.trim(),
          scheduledDeparture: new Date(l.scheduledDeparture).toISOString(),
          scheduledArrival: new Date(l.scheduledArrival).toISOString(),
          arrivalPlatform: l.arrivalPlatform || undefined,
          departurePlatform: l.departurePlatform || undefined,
          manualTransferOverrideMinutes: l.manualTransferOverrideMinutes
            ? Number(l.manualTransferOverrideMinutes)
            : undefined,
        })),
      };

      const res = await api.createJourney(payload);
      await refreshAll();
      setSelectedJourneyId(res.snapshot.journey.journeyId);
      navigate(`/journeys/${res.snapshot.journey.journeyId}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Multi-Train Journey Builder
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure two or more connecting trains, platforms, and emergency transfer requirements.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { n: 1, label: '1. Trains & Timings' },
          { n: 2, label: '2. Transfer & Emergency Mode' },
          { n: 3, label: '3. Review & Launch' },
        ].map((s) => (
          <button
            key={s.n}
            onClick={() => setStep(s.n)}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition ${
              step === s.n
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-navy-900/70 border-slate-800 text-slate-400'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <div className="glass-panel rounded-2xl p-5">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Journey Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-navy-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          {legs.map((leg, idx) => (
            <div key={idx} className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-semibold text-base text-cyan-300">
                  Train Leg #{idx + 1} {idx === 0 ? '(Origin Train)' : '(Connecting Train)'}
                </h3>
                {legs.length > 2 && (
                  <button
                    onClick={() => removeLeg(idx)}
                    className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Train Number</label>
                  <input
                    value={leg.trainNumber}
                    onChange={(e) => updateLeg(idx, 'trainNumber', e.target.value)}
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Train Name</label>
                  <input
                    value={leg.trainName}
                    onChange={(e) => updateLeg(idx, 'trainName', e.target.value)}
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Boarding Station</label>
                  <select
                    value={leg.originStationCode}
                    onChange={(e) => handleStationPick(idx, 'origin', e.target.value)}
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  >
                    {stations.map((s) => (
                      <option key={s.stationCode} value={s.stationCode}>
                        {s.stationCode} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Destination / Interchange</label>
                  <select
                    value={leg.destinationStationCode}
                    onChange={(e) => handleStationPick(idx, 'destination', e.target.value)}
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  >
                    {stations.map((s) => (
                      <option key={s.stationCode} value={s.stationCode}>
                        {s.stationCode} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Scheduled Departure</label>
                  <input
                    type="datetime-local"
                    value={leg.scheduledDeparture}
                    onChange={(e) => updateLeg(idx, 'scheduledDeparture', e.target.value)}
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Scheduled Arrival</label>
                  <input
                    type="datetime-local"
                    value={leg.scheduledArrival}
                    onChange={(e) => updateLeg(idx, 'scheduledArrival', e.target.value)}
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Departure Platform</label>
                  <input
                    value={leg.departurePlatform}
                    onChange={(e) => updateLeg(idx, 'departurePlatform', e.target.value)}
                    placeholder="e.g. 4"
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Arrival Platform</label>
                  <input
                    value={leg.arrivalPlatform}
                    onChange={(e) => updateLeg(idx, 'arrivalPlatform', e.target.value)}
                    placeholder="e.g. 2"
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Transfer Override (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={leg.manualTransferOverrideMinutes}
                    onChange={(e) => updateLeg(idx, 'manualTransferOverrideMinutes', e.target.value)}
                    placeholder="Auto"
                    className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between">
            <button
              onClick={addLeg}
              className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-semibold hover:border-cyan-400/50 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Another Connecting Train
            </button>

            <button
              onClick={() => setStep(2)}
              className="px-5 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white text-sm font-semibold"
            >
              Next: Transfer &amp; Emergency Mode →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-amber-300">
            <ShieldAlert className="w-5 h-5" />
            <h2 className="font-display font-semibold text-lg text-white">
              Emergency Journey Mode &amp; Accessibility Buffers
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {[
              { key: 'elderlyPassenger' as const, label: 'Elderly Passenger (+3m + lift routing)' },
              { key: 'travelingWithChildren' as const, label: 'Travelling with Children (+2m)' },
              { key: 'accessibilityRequired' as const, label: 'Step-Free / Wheelchair Access (+3m)' },
            ].map((opt) => (
              <label
                key={opt.key}
                className={`p-4 rounded-xl border cursor-pointer flex items-start gap-3 ${
                  emergency[opt.key]
                    ? 'bg-cyan-500/15 border-cyan-400/45 text-white'
                    : 'bg-navy-950/70 border-slate-800 text-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={emergency[opt.key]}
                  onChange={(e) =>
                    setEmergency((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                  }
                  className="mt-1 accent-cyan-400"
                />
                <span className="text-xs font-medium">{opt.label}</span>
              </label>
            ))}
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-300">Additional Custom Walking Buffer</span>
              <span className="font-mono text-cyan-300">+{emergency.additionalTransferMinutes} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              value={emergency.additionalTransferMinutes}
              onChange={(e) =>
                setEmergency((prev) => ({ ...prev, additionalTransferMinutes: Number(e.target.value) }))
              }
              className="w-full accent-cyan-400"
            />
          </div>

          <div className="flex justify-between pt-3">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-300"
            >
              ← Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="px-5 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white text-sm font-semibold"
            >
              Review Journey →
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="w-5 h-5" />
            <h2 className="font-display font-semibold text-lg text-white">Review Protected Itinerary</h2>
          </div>

          <div className="p-4 rounded-xl bg-navy-950/70 border border-slate-800 space-y-3">
            <div className="font-display font-bold text-white">{title}</div>
            {legs.map((l, idx) => (
              <div key={idx} className="text-xs text-slate-300 flex flex-wrap justify-between gap-2 border-t border-slate-800/80 pt-2">
                <span>
                  <strong className="font-mono text-cyan-300">{l.trainNumber}</strong> {l.trainName} (
                  {l.originStationCode} → {l.destinationStationCode})
                </span>
                <span className="font-mono text-slate-400">
                  {new Date(l.scheduledDeparture).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} →{' '}
                  {new Date(l.scheduledArrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setStep(2)}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-300"
            >
              ← Back
            </button>
            <button
              disabled={saving}
              onClick={() => void handleCreate()}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20"
            >
              {saving ? 'Saving & Evaluating...' : 'Save & Start Live Monitoring'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
