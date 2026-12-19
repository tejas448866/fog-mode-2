import React, { useState } from 'react';
import { CheckCircle2, Save, Shield, Trash2 } from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import type { UserPreferences } from '../types/fogMode';

export function SettingsPage() {
  const {
    user,
    updatePreferences,
    isOffline,
    simulatedOffline,
    setSimulatedOffline,
    lastSyncedAt,
    journeys,
    clearOfflineCache
  } = useFogMode();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [prefs, setPrefs] = useState<UserPreferences>(
    user?.preferences ?? {
      walkingSpeed: 'NORMAL',
      safetyBufferMinutes: 6,
      emergencyRequirements: {
        elderlyPassenger: false,
        travelingWithChildren: false,
        accessibilityRequired: false,
        additionalTransferMinutes: 0
      },
      notifications: {
        inAppEnabled: true,
        emailEnabled: true,
        smsEnabled: false,
        pushEnabled: true,
        cooldownMinutes: 10,
        minimumRiskAlertLevel: 'YELLOW'
      },
      privacy: {
        gpsConsentGranted: false,
        offlineCachingEnabled: true,
        autoSyncOnReconnect: true
      }
    }
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSave = async () => {
    await updatePreferences(name, phone, prefs);
    setSavedMsg('Preferences saved and active journeys recalculated.');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2238]">
            Profile, Accessibility & Fog Mode Settings
          </h1>
          <p className="text-sm text-[#0E2238]/65 mt-1">
            Configure walking pace, safety buffers, emergency needs, notification cooldowns, and
            offline sync.
          </p>
        </div>

        <button
          disabled={isOffline}
          onClick={() => void handleSave()}
          className="px-5 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] border border-[#B45309] text-[#F8FAFC] text-sm font-extrabold flex items-center gap-2 disabled:opacity-40"
        >
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-[#0D9488]/20 border border-[#0D9488]/50 text-[#0E2238] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {savedMsg}
        </div>
      )}

      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-[#0E2238]">Passenger Profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#0E2238]/70 mb-1">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#0E2238]/70 mb-1">
              Mobile Phone (SMS Alerts)
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
            />
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-[#0E2238]">
          Walking Speed, Safety Buffer & Emergency Journey Mode
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#0E2238]/70 mb-1">Walking Speed</label>
            <select
              value={prefs.walkingSpeed}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  walkingSpeed: e.target.value as UserPreferences['walkingSpeed']
                }))
              }
              className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
            >
              <option value="SLOW">Slow (~0.8 m/s)</option>
              <option value="NORMAL">Normal (~1.2 m/s)</option>
              <option value="FAST">Fast (~1.6 m/s)</option>
            </select>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#0E2238]/70">Default Safety Buffer</span>
              <span className="font-mono font-bold text-[#0E2238]">
                {prefs.safetyBufferMinutes} min
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={25}
              value={prefs.safetyBufferMinutes}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, safetyBufferMinutes: Number(e.target.value) }))
              }
              className="w-full accent-[#0E2238] mt-2"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-2">
          {[
            { key: 'elderlyPassenger' as const, label: 'Elderly Passenger (+3m)' },
            { key: 'travelingWithChildren' as const, label: 'Travelling with Children (+2m)' },
            { key: 'accessibilityRequired' as const, label: 'Lift / Step-Free Required (+3m)' }
          ].map((item) => (
            <label
              key={item.key}
              className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/12 flex items-center gap-2.5 text-xs font-medium text-[#0E2238]"
            >
              <input
                type="checkbox"
                checked={prefs.emergencyRequirements[item.key]}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    emergencyRequirements: {
                      ...p.emergencyRequirements,
                      [item.key]: e.target.checked
                    }
                  }))
                }
                className="accent-[#0E2238]"
              />
              {item.label}
            </label>
          ))}
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#0E2238]/70">Extra Emergency Transfer Buffer</span>
            <span className="font-mono font-bold text-amber-700">
              +{prefs.emergencyRequirements.additionalTransferMinutes} min
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            value={prefs.emergencyRequirements.additionalTransferMinutes}
            onChange={(e) =>
              setPrefs((p) => ({
                ...p,
                emergencyRequirements: {
                  ...p.emergencyRequirements,
                  additionalTransferMinutes: Number(e.target.value)
                }
              }))
            }
            className="w-full accent-amber-600"
          />
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-[#0E2238]">
          Notification Channels & Anti-Spam Cooldown
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'inAppEnabled' as const, label: 'In-App Alerts' },
            { key: 'emailEnabled' as const, label: 'Email (SES/SNS)' },
            { key: 'smsEnabled' as const, label: 'SMS (SNS)' },
            { key: 'pushEnabled' as const, label: 'Browser Push' }
          ].map((ch) => (
            <label
              key={ch.key}
              className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/12 flex items-center gap-2 text-xs font-medium text-[#0E2238]"
            >
              <input
                type="checkbox"
                checked={prefs.notifications[ch.key]}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    notifications: { ...p.notifications, [ch.key]: e.target.checked }
                  }))
                }
                className="accent-[#0E2238]"
              />
              {ch.label}
            </label>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#0E2238]/70">Duplicate Alert Cooldown</span>
              <span className="font-mono font-bold text-[#0E2238]">
                {prefs.notifications.cooldownMinutes} min
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={60}
              value={prefs.notifications.cooldownMinutes}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    cooldownMinutes: Number(e.target.value)
                  }
                }))
              }
              className="w-full accent-[#0E2238]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#0E2238]/70 mb-1">
              Minimum Risk Alert Level
            </label>
            <select
              value={prefs.notifications.minimumRiskAlertLevel}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    minimumRiskAlertLevel: e.target.value as 'YELLOW' | 'ORANGE' | 'RED'
                  }
                }))
              }
              className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2 text-sm text-[#0E2238]"
            >
              <option value="YELLOW">YELLOW (At Risk & above)</option>
              <option value="ORANGE">ORANGE (High Risk & above)</option>
              <option value="RED">RED (Likely Missed only)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#0F766E]" />
          <h2 className="font-display font-bold text-lg text-[#0E2238]">
            Privacy & Offline Fog Mode Cache
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <label className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/12 flex items-center gap-2.5 font-medium text-[#0E2238]">
            <input
              type="checkbox"
              checked={prefs.privacy.gpsConsentGranted}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  privacy: { ...p.privacy, gpsConsentGranted: e.target.checked }
                }))
              }
              className="accent-[#0E2238]"
            />
            Allow GPS Location Access (explicit consent)
          </label>
          <label className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/12 flex items-center gap-2.5 font-medium text-[#0E2238]">
            <input
              type="checkbox"
              checked={prefs.privacy.offlineCachingEnabled}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  privacy: { ...p.privacy, offlineCachingEnabled: e.target.checked }
                }))
              }
              className="accent-[#0E2238]"
            />
            Cache active journeys & risks for Offline Fog Mode
          </label>
        </div>

        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/12 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <div className="text-[#0E2238] font-bold">
              Cached Journeys: {journeys.length} • Last Synced:{' '}
              {new Date(lastSyncedAt).toLocaleTimeString()}
            </div>
            <div className="text-[#0E2238]/65 mt-0.5">
              Offline Fog Mode automatically serves cached status & syncs on reconnect.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className="px-3 py-1.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 font-semibold"
            >
              {simulatedOffline ? 'Restore Connectivity' : 'Test Offline Mode'}
            </button>
            <button
              onClick={clearOfflineCache}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#0E2238]/15 text-[#0E2238] hover:bg-[#EEF2F7] flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Cache
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
