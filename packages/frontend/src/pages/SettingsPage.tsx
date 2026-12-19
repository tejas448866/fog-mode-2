import React, { useState } from 'react';
import { RiskLevel, WalkingSpeedProfile } from '@fogmode/shared';
import { CheckCircle2, Save, Shield, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { clearOfflineCache, readOfflineCache } from '../api/offlineCache';
import { useAuth } from '../context/AuthContext';
import { useFogMode } from '../context/FogModeContext';

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { isOffline, simulatedOffline, setSimulatedOffline, refreshAll, lastSyncedAt } = useFogMode();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [walkingSpeed, setWalkingSpeed] = useState<WalkingSpeedProfile>(
    user?.preferences.walkingSpeed ?? 'NORMAL'
  );
  const [safetyBuffer, setSafetyBuffer] = useState(user?.preferences.safetyBufferMinutes ?? 6);
  const [elderly, setElderly] = useState(
    user?.preferences.emergencyRequirements.elderlyPassenger ?? false
  );
  const [children, setChildren] = useState(
    user?.preferences.emergencyRequirements.travelingWithChildren ?? false
  );
  const [accessibility, setAccessibility] = useState(
    user?.preferences.emergencyRequirements.accessibilityRequired ?? false
  );
  const [extraMins, setExtraMins] = useState(
    user?.preferences.emergencyRequirements.additionalTransferMinutes ?? 0
  );
  const [inApp, setInApp] = useState(user?.preferences.notifications.inAppEnabled ?? true);
  const [emailEnabled, setEmailEnabled] = useState(
    user?.preferences.notifications.emailEnabled ?? true
  );
  const [smsEnabled, setSmsEnabled] = useState(user?.preferences.notifications.smsEnabled ?? false);
  const [pushEnabled, setPushEnabled] = useState(user?.preferences.notifications.pushEnabled ?? true);
  const [cooldown, setCooldown] = useState(user?.preferences.notifications.cooldownMinutes ?? 10);
  const [minRisk, setMinRisk] = useState<RiskLevel>(
    user?.preferences.notifications.minimumRiskAlertLevel ?? 'YELLOW'
  );
  const [gpsConsent, setGpsConsent] = useState(user?.preferences.privacy.gpsConsentGranted ?? false);
  const [offlineCaching, setOfflineCaching] = useState(
    user?.preferences.privacy.offlineCachingEnabled ?? true
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const cacheSnapshot = readOfflineCache();

  const handleSave = async () => {
    if (isOffline) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await api.updatePreferences({
        name,
        phone,
        preferences: {
          walkingSpeed,
          safetyBufferMinutes: safetyBuffer,
          emergencyRequirements: {
            elderlyPassenger: elderly,
            travelingWithChildren: children,
            accessibilityRequired: accessibility,
            additionalTransferMinutes: extraMins,
          },
          notifications: {
            inAppEnabled: inApp,
            emailEnabled,
            smsEnabled,
            pushEnabled,
            cooldownMinutes: cooldown,
            minimumRiskAlertLevel: minRisk,
          },
          privacy: {
            gpsConsentGranted: gpsConsent,
            offlineCachingEnabled: offlineCaching,
            autoSyncOnReconnect: true,
          },
        },
      });
      setUser(res.user);
      await refreshAll();
      setSavedMsg('Preferences saved and active journeys recalculated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2E1D13]">
            Profile, Accessibility &amp; Fog Mode Settings
          </h1>
          <p className="text-sm text-[#5A3E2B] mt-1">
            Configure walking pace, safety buffers, emergency needs, notification cooldowns, and offline sync.
          </p>
        </div>

        <button
          disabled={saving || isOffline}
          onClick={() => void handleSave()}
          className="px-5 py-2.5 rounded-xl warm-button-primary text-sm font-semibold flex items-center gap-2 disabled:opacity-40"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-[#EBF2E4] border border-[#6B8C52]/40 text-[#465F33] text-xs flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4" /> {savedMsg}
        </div>
      )}

      {/* Personal Info */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-lg text-[#2E1D13]">Passenger Profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#765B47] mb-1">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2 text-sm text-[#3B2619]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#765B47] mb-1">Mobile Phone (SMS Alerts)</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2 text-sm text-[#3B2619]"
            />
          </div>
        </div>
      </div>

      {/* Transfer & Emergency Preferences */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-lg text-[#2E1D13]">
          Walking Speed, Safety Buffer &amp; Emergency Journey Mode
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#765B47] mb-1">Walking Speed</label>
            <select
              value={walkingSpeed}
              onChange={(e) => setWalkingSpeed(e.target.value as WalkingSpeedProfile)}
              className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2 text-sm text-[#3B2619]"
            >
              <option value="SLOW">Slow (~0.8 m/s)</option>
              <option value="NORMAL">Normal (~1.2 m/s)</option>
              <option value="FAST">Fast (~1.6 m/s)</option>
            </select>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#765B47]">Default Safety Buffer</span>
              <span className="font-mono text-[#567540] font-bold">{safetyBuffer} min</span>
            </div>
            <input
              type="range"
              min={2}
              max={25}
              value={safetyBuffer}
              onChange={(e) => setSafetyBuffer(Number(e.target.value))}
              className="w-full accent-[#6B8C52] mt-2"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-2">
          <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center gap-2.5 text-xs text-[#3B2619]">
            <input
              type="checkbox"
              checked={elderly}
              onChange={(e) => setElderly(e.target.checked)}
              className="accent-[#6B8C52]"
            />
            Elderly Passenger (+3m)
          </label>
          <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center gap-2.5 text-xs text-[#3B2619]">
            <input
              type="checkbox"
              checked={children}
              onChange={(e) => setChildren(e.target.checked)}
              className="accent-[#6B8C52]"
            />
            Travelling with Children (+2m)
          </label>
          <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center gap-2.5 text-xs text-[#3B2619]">
            <input
              type="checkbox"
              checked={accessibility}
              onChange={(e) => setAccessibility(e.target.checked)}
              className="accent-[#6B8C52]"
            />
            Lift / Step-Free Required (+3m)
          </label>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#765B47]">Extra Emergency Transfer Buffer</span>
            <span className="font-mono text-[#B86E14] font-bold">+{extraMins} min</span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            value={extraMins}
            onChange={(e) => setExtraMins(Number(e.target.value))}
            className="w-full accent-[#D5851F]"
          />
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-lg text-[#2E1D13]">
          Notification Channels &amp; Anti-Spam Cooldown
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'In-App Alerts', val: inApp, set: setInApp },
            { label: 'Email (SES/SNS)', val: emailEnabled, set: setEmailEnabled },
            { label: 'SMS (SNS)', val: smsEnabled, set: setSmsEnabled },
            { label: 'Browser Push', val: pushEnabled, set: setPushEnabled },
          ].map((c) => (
            <label
              key={c.label}
              className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center gap-2 text-xs text-[#3B2619]"
            >
              <input
                type="checkbox"
                checked={c.val}
                onChange={(e) => c.set(e.target.checked)}
                className="accent-[#6B8C52]"
              />
              {c.label}
            </label>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#765B47]">Duplicate Alert Cooldown</span>
              <span className="font-mono text-[#567540] font-bold">{cooldown} min</span>
            </div>
            <input
              type="range"
              min={1}
              max={60}
              value={cooldown}
              onChange={(e) => setCooldown(Number(e.target.value))}
              className="w-full accent-[#6B8C52]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#765B47] mb-1">Minimum Risk Alert Level</label>
            <select
              value={minRisk}
              onChange={(e) => setMinRisk(e.target.value as RiskLevel)}
              className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2 text-sm text-[#3B2619]"
            >
              <option value="YELLOW">YELLOW (At Risk &amp; above)</option>
              <option value="ORANGE">ORANGE (High Risk &amp; above)</option>
              <option value="RED">RED (Likely Missed only)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Privacy & Offline Fog Mode */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#6B8C52]" />
          <h2 className="font-display font-semibold text-lg text-[#2E1D13]">
            Privacy &amp; Offline Fog Mode Cache
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center gap-2.5 text-[#3B2619]">
            <input
              type="checkbox"
              checked={gpsConsent}
              onChange={(e) => setGpsConsent(e.target.checked)}
              className="accent-[#6B8C52]"
            />
            Allow GPS Location Access (explicit consent)
          </label>
          <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center gap-2.5 text-[#3B2619]">
            <input
              type="checkbox"
              checked={offlineCaching}
              onChange={(e) => setOfflineCaching(e.target.checked)}
              className="accent-[#6B8C52]"
            />
            Cache active journeys &amp; risks for Offline Fog Mode
          </label>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <div className="text-[#2E1D13] font-semibold">
              Cached Journeys: {cacheSnapshot?.journeys.length ?? 0} • Last Synced:{' '}
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString() : '—'}
            </div>
            <div className="text-[#765B47] mt-0.5">
              Offline Fog Mode automatically serves cached status &amp; syncs on reconnect.
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className="px-3 py-1.5 rounded-lg bg-[#FBF0DD] border border-[#D5851F]/45 text-[#9B5A0E] font-semibold"
            >
              {simulatedOffline ? 'Restore Connectivity' : 'Test Offline Mode'}
            </button>
            <button
              onClick={() => clearOfflineCache()}
              className="px-3 py-1.5 rounded-lg bg-[#EAE2D5] border border-[#CFC3B1] text-[#3B2619] hover:bg-[#DFD5C5] flex items-center gap-1 font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Cache
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
