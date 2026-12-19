import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import { minutesFromNowIso } from '../engine/riskEngine';
import Stepper, { Step } from '../components/react-bits/Stepper';

const toLocalDatetimeInput = (minutesFromNow: number) => {
  const d = new Date(Date.now() + minutesFromNow * 60_000);
  d.setSeconds(0, 0);
  return d.toISOString().slice(0, 16);
};

interface LegDraft {
  trainNumber: string;
  trainName: string;
  originStationCode: string;
  originStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  departurePlatform: string;
  arrivalPlatform: string;
  manualTransferOverrideMinutes: string;
}

export function JourneyBuilderPage() {
  const { stations, createJourney } = useFogMode();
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
      destinationStationName: 'Agra Cantt Junction',
      scheduledDeparture: toLocalDatetimeInput(15),
      scheduledArrival: toLocalDatetimeInput(130),
      departurePlatform: '1',
      arrivalPlatform: '2',
      manualTransferOverrideMinutes: ''
    },
    {
      trainNumber: '12628',
      trainName: 'Karnataka Express',
      originStationCode: 'AGC',
      originStationName: 'Agra Cantt Junction',
      destinationStationCode: 'BPL',
      destinationStationName: 'Rani Kamalapati (Bhopal)',
      scheduledDeparture: toLocalDatetimeInput(155),
      scheduledArrival: toLocalDatetimeInput(420),
      departurePlatform: '4',
      arrivalPlatform: '2',
      manualTransferOverrideMinutes: ''
    }
  ]);

  const [emergency, setEmergency] = useState({
    elderlyPassenger: false,
    travelingWithChildren: false,
    accessibilityRequired: false,
    additionalTransferMinutes: 0,
    notes: ''
  });
  const [error, setError] = useState<string | null>(null);

  const updateLeg = (idx: number, field: keyof LegDraft, value: string) => {
    setLegs((prev) => prev.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  };

  const updateStation = (idx: number, end: 'origin' | 'destination', code: string) => {
    const st = stations.find((s) => s.stationCode === code);
    setLegs((prev) =>
      prev.map((l, i) =>
        i !== idx
          ? l
          : end === 'origin'
          ? { ...l, originStationCode: code, originStationName: st?.name ?? code }
          : { ...l, destinationStationCode: code, destinationStationName: st?.name ?? code }
      )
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
        scheduledDeparture: toLocalDatetimeInput(200),
        scheduledArrival: toLocalDatetimeInput(360),
        departurePlatform: '1',
        arrivalPlatform: '2',
        manualTransferOverrideMinutes: ''
      }
    ]);
  };

  const removeLeg = (idx: number) => {
    if (legs.length <= 2) return;
    setLegs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleLaunch = () => {
    if (!title.trim()) {
      setError('Please enter a journey title.');
      return;
    }
    setError(null);
    const id = createJourney({
      title: title.trim(),
      emergencyOverride: emergency,
      legs: legs.map((l, idx) => ({
        sequence: idx,
        trainNumber: l.trainNumber.trim(),
        trainName: l.trainName.trim(),
        originStationCode: l.originStationCode.trim().toUpperCase(),
        originStationName: l.originStationName.trim(),
        destinationStationCode: l.destinationStationCode.trim().toUpperCase(),
        destinationStationName: l.destinationStationName.trim(),
        scheduledDeparture: new Date(l.scheduledDeparture).toISOString() || minutesFromNowIso(15),
        scheduledArrival: new Date(l.scheduledArrival).toISOString() || minutesFromNowIso(130),
        departurePlatform: l.departurePlatform || undefined,
        arrivalPlatform: l.arrivalPlatform || undefined,
        manualTransferOverrideMinutes: l.manualTransferOverrideMinutes
          ? Number(l.manualTransferOverrideMinutes)
          : undefined
      }))
    });
    navigate(`/journeys/${id}`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2238]">
          Multi-Train Journey Builder
        </h1>
        <p className="text-sm text-[#0E2238]/65 mt-1">
          Configure two or more connecting trains, platforms, and emergency transfer requirements.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <Stepper
        step={step}
        onStepChange={setStep}
        onFinalStepCompleted={handleLaunch}
        theme="light"
        accentColor="#0D9488"
        nextButtonText="Next Step"
        completeButtonText="Save & Start Live Monitoring"
        className="!w-full"
      >
        <Step title="Trains & Timings" description="Define connecting legs">
          <div className="space-y-4 pt-2">
            <div className="bg-[#F8FAFC] border border-[#0E2238]/10 rounded-2xl p-4">
              <label className="block text-xs font-bold text-[#0E2238]/80 mb-1.5">
                Journey Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3.5 py-2.5 text-sm text-[#0E2238]"
              />
            </div>

            {legs.map((leg, idx) => (
              <div
                key={idx}
                className="bg-[#F8FAFC] border border-[#0E2238]/10 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-[#0E2238]">
                    Train Leg #{idx + 1} {idx === 0 ? '(Origin Train)' : '(Connecting Train)'}
                  </h3>
                  {legs.length > 2 && (
                    <button
                      onClick={() => removeLeg(idx)}
                      className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">Train Number</label>
                    <input
                      value={leg.trainNumber}
                      onChange={(e) => updateLeg(idx, 'trainNumber', e.target.value)}
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">Train Name</label>
                    <input
                      value={leg.trainName}
                      onChange={(e) => updateLeg(idx, 'trainName', e.target.value)}
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">
                      Boarding Station
                    </label>
                    <select
                      value={leg.originStationCode}
                      onChange={(e) => updateStation(idx, 'origin', e.target.value)}
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
                    >
                      {stations.map((s) => (
                        <option key={s.stationCode} value={s.stationCode}>
                          {s.stationCode} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">
                      Destination / Interchange
                    </label>
                    <select
                      value={leg.destinationStationCode}
                      onChange={(e) => updateStation(idx, 'destination', e.target.value)}
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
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
                    <label className="block text-xs text-[#0E2238]/70 mb-1">
                      Scheduled Departure
                    </label>
                    <input
                      type="datetime-local"
                      value={leg.scheduledDeparture}
                      onChange={(e) => updateLeg(idx, 'scheduledDeparture', e.target.value)}
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">
                      Scheduled Arrival
                    </label>
                    <input
                      type="datetime-local"
                      value={leg.scheduledArrival}
                      onChange={(e) => updateLeg(idx, 'scheduledArrival', e.target.value)}
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238] font-mono"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">
                      Departure Platform
                    </label>
                    <input
                      value={leg.departurePlatform}
                      onChange={(e) => updateLeg(idx, 'departurePlatform', e.target.value)}
                      placeholder="e.g. 4"
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">Arrival Platform</label>
                    <input
                      value={leg.arrivalPlatform}
                      onChange={(e) => updateLeg(idx, 'arrivalPlatform', e.target.value)}
                      placeholder="e.g. 2"
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#0E2238]/70 mb-1">
                      Transfer Override (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={leg.manualTransferOverrideMinutes}
                      onChange={(e) =>
                        updateLeg(idx, 'manualTransferOverrideMinutes', e.target.value)
                      }
                      placeholder="Auto"
                      className="w-full rounded-lg bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addLeg}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#0E2238]/20 text-[#0E2238] text-xs font-bold hover:bg-[#F8FAFC] flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-[#0F766E]" /> Add Another Connecting Train
            </button>
          </div>
        </Step>

        <Step title="Transfer & Emergency Mode" description="Accessibility buffers">
          <div className="space-y-5 pt-2">
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                { key: 'elderlyPassenger' as const, label: 'Elderly Passenger (+3m + lift routing)' },
                { key: 'travelingWithChildren' as const, label: 'Travelling with Children (+2m)' },
                {
                  key: 'accessibilityRequired' as const,
                  label: 'Step-Free / Wheelchair Access (+3m)'
                }
              ].map((opt) => (
                <label
                  key={opt.key}
                  className={`p-4 rounded-xl border cursor-pointer flex items-start gap-3 ${
                    emergency[opt.key]
                      ? 'bg-[#0D9488]/20 border-[#0D9488]/50 text-[#0E2238]'
                      : 'bg-[#F8FAFC] border-[#0E2238]/12 text-[#0E2238]/75'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={emergency[opt.key]}
                    onChange={(e) =>
                      setEmergency((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                    }
                    className="mt-1 accent-[#0E2238]"
                  />
                  <span className="text-xs font-semibold">{opt.label}</span>
                </label>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#0E2238]/80 font-medium">
                  Additional Custom Walking Buffer
                </span>
                <span className="font-mono font-bold text-[#0E2238]">
                  +{emergency.additionalTransferMinutes} min
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={emergency.additionalTransferMinutes}
                onChange={(e) =>
                  setEmergency((prev) => ({
                    ...prev,
                    additionalTransferMinutes: Number(e.target.value)
                  }))
                }
                className="w-full accent-[#0E2238]"
              />
            </div>
          </div>
        </Step>

        <Step title="Review & Launch" description="Activate protection">
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2 text-[#0F766E]">
              <CheckCircle2 className="w-5 h-5" />
              <h2 className="font-display font-bold text-lg text-[#0E2238]">
                Review Protected Itinerary
              </h2>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/12 space-y-3">
              <div className="font-display font-bold text-[#0E2238]">{title}</div>
              {legs.map((l, idx) => (
                <div
                  key={idx}
                  className="text-xs text-[#0E2238]/80 flex flex-wrap justify-between gap-2 border-t border-[#0E2238]/10 pt-2"
                >
                  <span>
                    <strong className="font-mono bg-[#0D9488]/20 px-1.5 py-0.5 rounded text-[#0E2238]">
                      {l.trainNumber}
                    </strong>{' '}
                    {l.trainName} ({l.originStationCode} → {l.destinationStationCode})
                  </span>
                  <span className="font-mono text-[#0E2238]/60">
                    {new Date(l.scheduledDeparture).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}{' '}
                    →{' '}
                    {new Date(l.scheduledArrival).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Step>
      </Stepper>
    </div>
  );
}
