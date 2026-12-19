import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  Cloud,
  Cpu,
  GitBranch,
  MapPin,
  ShieldCheck,
  Train,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FogTrainScene, HeroFogAtmosphere, deriveFogModeFromDelay } from '../components/FogTrainScene';
import { JourneyRecoveryTimeline } from '../components/JourneyRecoveryTimeline';
import { RailwaySignalLamp } from '../components/RailwaySignalAlert';
import { BlurText, FadeReveal, SpotlightGlassCard } from '../components/ReactBitsMotion';

export function LandingPage() {
  const { user, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [simDelay, setSimDelay] = useState(14);
  const [launchingDemo, setLaunchingDemo] = useState(false);

  // Interactive landing page demo math (explicitly labelled DEMO)
  const scheduledConnection = 24;
  const requiredTransfer = 11;
  const safetyBuffer = 6;
  const available = scheduledConnection - simDelay;
  const margin = available - requiredTransfer - safetyBuffer;
  const demoRisk =
    margin >= 4 ? 'GREEN' : margin >= 0 ? 'YELLOW' : margin >= -5 ? 'ORANGE' : 'RED';
  const fogMode = deriveFogModeFromDelay(simDelay);

  const riskColors: Record<string, string> = {
    GREEN: 'text-[#465F33] border-[#6B8C52]/40 bg-[#EBF2E4]',
    YELLOW: 'text-[#9B5A0E] border-[#D5851F]/45 bg-[#FBF0DD]',
    ORANGE: 'text-[#9A3F16] border-[#C86428]/45 bg-[#FBEAE0]',
    RED: 'text-[#8E2626] border-[#B83B3B]/45 bg-[#FBEAEA]',
  };

  const handleLaunchDemo = async () => {
    setLaunchingDemo(true);
    try {
      await demoLogin();
      navigate('/dashboard');
    } finally {
      setLaunchingDemo(false);
    }
  };

  const tickerText =
    'SAGE TELEMETRY ACTIVE  ✦  PREDICTIVE TRANSFER MARGINS  ✦  WALNUT CORRIDOR GUARD  ✦  AMBER RECOVERY PRE-STAGED  ✦  ST PANCRAS  ✦  BRUSSELS MIDI  ✦  COLOGNE HBF  ✦  FRANKFURT HBF  ✦  ';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3B2619]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#DDD3C4]/80 bg-[#FAF7F2]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#462E1F] to-[#6B8C52] flex items-center justify-center shadow-md shadow-[#3B2619]/15">
              <ShieldCheck className="w-5 h-5 text-[#FAF7F2]" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-[#3B2619]">
              FOG MODE <span className="text-[#D5851F]">2.0</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-[#5A3E2B]">
            <a href="#problem" className="hover:text-[#D5851F] transition">How It Works</a>
            <a href="#features" className="hover:text-[#D5851F] transition">Capabilities</a>
            <a href="#demo" className="hover:text-[#D5851F] transition">Live Demo</a>
            <a href="#architecture" className="hover:text-[#D5851F] transition">AWS Architecture</a>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl warm-button-primary text-sm font-semibold"
              >
                Open Command Center
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-medium text-[#5A3E2B] hover:text-[#3B2619] hover:bg-[#EAE2D5]/70 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl warm-button-primary text-sm font-semibold"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-16 lg:pt-20 lg:pb-24">
        <HeroFogAtmosphere fogMode={fogMode} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EBF2E4] border border-[#6B8C52]/35 text-[#465F33] text-xs font-mono uppercase tracking-wider font-semibold">
              <Activity className="w-3.5 h-3.5" /> Railway / Telemetry / Recovery
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#2E1D13] leading-[1.08]">
              <BlurText text="Predict missed connections" />{' '}
              <span
                className="inline-block font-editorial italic font-medium text-[#D5851F] animate-blur-in"
                style={{ animationDelay: '180ms' }}
              >
                before your train stalls.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#5A3E2B] max-w-xl leading-relaxed">
              Standard railway trackers only tell you your train is late after the damage is done.{' '}
              <strong className="text-[#3B2619]">FOG MODE 2.0</strong> pairs live delay propagation,
              calm station walking guidance, crowd &amp; accessibility buffers, and AI recovery
              routing to warn passengers early and rescue multi-leg journeys.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={handleLaunchDemo}
                disabled={launchingDemo}
                className="px-6 py-3.5 rounded-xl warm-button-amber font-semibold flex items-center gap-2"
              >
                {launchingDemo ? 'Launching Demo...' : 'Launch Interactive Demo'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/register"
                className="px-6 py-3.5 rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] text-[#3B2619] font-semibold hover:border-[#6B8C52]/60 hover:bg-[#F4F8F0] transition shadow-sm"
              >
                Create Free Account
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#E5DDD0] max-w-md">
              <div>
                <div className="font-display text-2xl font-bold text-[#3B2619]">4-Tier</div>
                <div className="text-xs text-[#765B47]">Hysteresis Risk Engine</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-[#567540]">Multi-Leg</div>
                <div className="text-xs text-[#765B47]">Cascade Protection</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-[#B86E14]">Offline</div>
                <div className="text-xs text-[#765B47]">Cached Fog Mode</div>
              </div>
            </div>
          </div>

          {/* Animated 3D Alpine Train & Live Intercept Card */}
          <div className="lg:col-span-6">
            <SpotlightGlassCard className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#567540] uppercase tracking-wider font-semibold">
                  LIVE INTERCEPT SIMULATION
                </span>
                <div className="flex items-center gap-2">
                  <RailwaySignalLamp level={demoRisk} />
                  <span className="px-2 py-0.5 rounded-md bg-[#FBF0DD] border border-[#D5851F]/40 text-[10px] font-mono text-[#9B5A0E] font-semibold">
                    DEMO TELEMETRY
                  </span>
                </div>
              </div>

              <FogTrainScene simDelay={simDelay} riskLevel={demoRisk} />

              {/* Quick Scenario Preset Chips inside hero card */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#765B47]">Test Fog State:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Safe Baseline', value: 2 },
                    { label: 'Fog Delay +14m', value: 14 },
                    { label: 'Simulate Miss', value: 24 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setSimDelay(preset.value)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                        simDelay === preset.value
                          ? 'bg-[#462E1F] text-[#FAF7F2] border-[#462E1F]'
                          : 'bg-[#FAF7F2] text-[#5A3E2B] border-[#DDD3C4] hover:border-[#B3A28B]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <svg viewBox="0 0 420 124" className="w-full h-28">
                <rect width="420" height="124" rx="14" fill="#F4F0E8" stroke="#E5DDD0" />
                <path
                  d="M 40 68 C 120 26, 170 26, 210 68"
                  fill="none"
                  stroke="#462E1F"
                  strokeWidth="3"
                />
                <path
                  d="M 210 68 C 260 104, 320 104, 380 68"
                  fill="none"
                  stroke={simDelay >= 18 ? '#B83B3B' : '#6B8C52'}
                  strokeWidth="3"
                  strokeDasharray={simDelay >= 18 ? '6 5' : undefined}
                />
                <path
                  d="M 210 68 C 265 26, 325 26, 380 68"
                  fill="none"
                  stroke="#D5851F"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  opacity={simDelay >= 10 ? 0.95 : 0.25}
                  className={simDelay >= 10 ? 'animate-dash-flow' : undefined}
                />
                <circle cx="40" cy="68" r="8" fill="#FFFDF9" stroke="#462E1F" strokeWidth="2.5" />
                <circle cx="210" cy="68" r="10" fill="#FFFDF9" stroke="#D5851F" strokeWidth="2.5" />
                <circle cx="380" cy="68" r="8" fill="#FFFDF9" stroke="#6B8C52" strokeWidth="2.5" />

                <circle cx="135" cy="39" r="5" fill="#D5851F" className="animate-rail-pulse" />
                <text x="40" y="96" textAnchor="middle" fill="#3B2619" fontSize="11" fontWeight="700">STP</text>
                <text x="210" y="98" textAnchor="middle" fill="#9B5A0E" fontSize="11" fontWeight="700">BRU</text>
                <text x="380" y="96" textAnchor="middle" fill="#465F33" fontSize="11" fontWeight="700">FRA</text>
                <text x="295" y="21" textAnchor="middle" fill="#567540" fontSize="9.5" fontFamily="JetBrains Mono" fontWeight="600">
                  {simDelay >= 10 ? 'RECOVERY ROUTE READY' : 'NOMINAL PATH'}
                </text>
              </svg>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#765B47]">Available Connection</div>
                  <div className="font-mono text-lg font-bold text-[#3B2619] mt-0.5">{available} min</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#765B47]">Transfer + Safety Buffer</div>
                  <div className="font-mono text-lg font-bold text-[#567540] mt-0.5">
                    {requiredTransfer + safetyBuffer} min
                  </div>
                </div>
              </div>
            </SpotlightGlassCard>
          </div>
        </div>
      </section>

      {/* Warm Editorial Corridor Ticker */}
      <div className="border-y border-[#DDD3C4] bg-[#F4F0E8] py-3 overflow-hidden whitespace-nowrap select-none">
        <div className="inline-flex animate-marquee font-mono text-[11px] uppercase tracking-[0.2em] text-[#765B47]">
          <span>{tickerText}</span>
          <span>{tickerText}</span>
        </div>
      </div>

      {/* Problem & How Fog Mode Works */}
      <section id="problem" className="py-16 bg-[#F4F0E8]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold text-[#2E1D13]">
              How Fog Mode Protects Every Leg
            </h2>
            <p className="text-[#5A3E2B] mt-2">
              Built around an event-driven alert decision engine that avoids false confidence and duplicate spam.
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                title: 'Multi-Leg Ingestion',
                desc: 'Add 2+ connecting trains, platforms, walking speed, and accessibility/emergency needs.',
              },
              {
                step: '02',
                title: 'Risk & Uncertainty Math',
                desc: 'Combines ETA delay propagation, platform walk time, crowd buffers, and telemetry freshness.',
              },
              {
                step: '03',
                title: 'Smart Prioritised Alerting',
                desc: 'Ranks alerts into P1–P4 tiers, speaks critical warnings aloud, and suppresses noisy duplicates.',
              },
              {
                step: '04',
                title: 'One-Click Recovery',
                desc: 'Ranks alternative trains & interchanges with clear reasoning and resumes live monitoring.',
              },
            ].map((item, idx) => (
              <FadeReveal key={item.step} delayMs={idx * 70}>
                <SpotlightGlassCard className="glass-panel rounded-2xl p-5 space-y-3 h-full">
                  <div className="font-mono text-xs text-[#D5851F] font-bold">STEP {item.step}</div>
                  <h3 className="font-display font-semibold text-lg text-[#3B2619]">{item.title}</h3>
                  <p className="text-sm text-[#5A3E2B] leading-relaxed">{item.desc}</p>
                </SpotlightGlassCard>
              </FadeReveal>
            ))}
          </div>

          <FadeReveal delayMs={140} className="mt-6">
            <JourneyRecoveryTimeline
              previewRiskLevel={demoRisk}
              heading="Live Journey Recovery Flow (Synced With Demo Delay)"
            />
          </FadeReveal>
        </div>
      </section>

      {/* Interactive Demo Sandbox */}
      <section id="demo" className="py-16 border-t border-[#E5DDD0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeReveal>
            <SpotlightGlassCard className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-mono text-[#9B5A0E] uppercase tracking-wider font-semibold">
                    INTERACTIVE SANDBOX (LABELLED DEMO DATA)
                  </span>
                  <h2 className="font-display text-2xl font-bold text-[#2E1D13] mt-1">
                    Test the Predictive Connection Risk Engine
                  </h2>
                </div>
                <div className="flex items-center gap-2.5">
                  <RailwaySignalLamp level={demoRisk} />
                  <span className={`px-3 py-1.5 rounded-full border text-xs font-bold ${riskColors[demoRisk]}`}>
                    RISK: {demoRisk} ({margin >= 0 ? `+${margin}` : margin}m margin)
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[#5A3E2B]">Simulate Inbound Train Delay (EST9114 → Brussels-Midi)</span>
                  <span className="font-mono text-[#B86E14] font-bold">+{simDelay} min</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={simDelay}
                  onChange={(e) => setSimDelay(Number(e.target.value))}
                  className="w-full accent-[#D5851F]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E5DDD0]">
                <p className="text-xs text-[#765B47] max-w-xl">
                  Sign in with one click as <code className="px-1.5 py-0.5 rounded bg-[#EAE2D5] text-[#3B2619]">demo@fogmode.ai</code> to open the full
                  control drawer, voice assistant, smart alerts, and multi-leg recovery live.
                </p>
                <button
                  onClick={handleLaunchDemo}
                  className="px-5 py-2.5 rounded-xl warm-button-primary text-sm font-semibold"
                >
                  Open Full Demo Dashboard
                </button>
              </div>
            </SpotlightGlassCard>
          </FadeReveal>
        </div>
      </section>

      {/* Feature Showcase */}
      <section id="features" className="py-16 border-t border-[#E5DDD0] bg-[#F4F0E8]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#2E1D13] mb-10">
            Production Capabilities Across Every Layer
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: <Train className="w-5 h-5 text-[#567540]" />, title: 'Multi-Connection Cascade', desc: 'Recalculates all downstream transfers whenever an upstream train slips.' },
              { icon: <GitBranch className="w-5 h-5 text-[#462E1F]" />, title: 'Smart Route Recovery', desc: 'Compares arrival delta, wait time, transfers, and accessibility before recommending.' },
              { icon: <Bot className="w-5 h-5 text-[#D5851F]" />, title: 'Voice AI Travel Assistant', desc: 'Microphone input + spoken replies backed by Amazon Bedrock and deterministic fallback.' },
              { icon: <MapPin className="w-5 h-5 text-[#B86E14]" />, title: 'Consent-First Location', desc: 'Estimates station approach walking time via GPS or manual mode only with explicit consent.' },
              { icon: <Bell className="w-5 h-5 text-[#B83B3B]" />, title: 'Smart Priority Alerts', desc: 'P1–P4 alert scoring, automatic voice warnings, cooldowns, and duplicate suppression.' },
              { icon: <WifiOff className="w-5 h-5 text-[#6B8C52]" />, title: 'Offline Fog Mode', desc: 'Caches active itineraries, train status, and risk margins with automatic reconnect sync.' },
            ].map((f, idx) => (
              <FadeReveal key={f.title} delayMs={idx * 55}>
                <SpotlightGlassCard className="glass-subtle rounded-2xl p-5 space-y-2.5 h-full">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] flex items-center justify-center shadow-sm">
                    {f.icon}
                  </div>
                  <h3 className="font-display font-semibold text-[#3B2619]">{f.title}</h3>
                  <p className="text-sm text-[#5A3E2B]">{f.desc}</p>
                </SpotlightGlassCard>
              </FadeReveal>
            ))}
          </div>
        </div>
      </section>

      {/* AWS Serverless Architecture */}
      <section id="architecture" className="py-16 border-t border-[#E5DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-[#567540] font-mono text-xs uppercase tracking-wider font-semibold mb-2">
            <Cloud className="w-4 h-4" /> AWS Serverless-First Blueprint
          </div>
          <h2 className="font-display text-3xl font-bold text-[#2E1D13] mb-8">
            Cloud Architecture Ready for Production Deployment
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { name: 'API Gateway + Lambda', role: 'Stateless REST APIs & JWT/Cognito Auth' },
              { name: 'EventBridge + SQS', role: 'Scheduled monitoring & reliable risk fan-out' },
              { name: 'Amazon DynamoDB', role: 'Single-table PK/SK + GSI access (zero scans)' },
              { name: 'Amazon Bedrock', role: 'Journey-aware AI Travel Assistant' },
              { name: 'SNS + CloudWatch', role: 'SMS/Email workflows & structured observability' },
            ].map((svc) => (
              <div key={svc.name} className="glass-panel rounded-2xl p-4 space-y-1.5">
                <Cpu className="w-4 h-4 text-[#D5851F] mb-1" />
                <div className="font-display font-semibold text-sm text-[#3B2619]">{svc.name}</div>
                <div className="text-xs text-[#765B47]">{svc.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#DDD3C4] bg-[#F4F0E8] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#765B47]">
          <span>
            <strong className="text-[#3B2619]">FOG MODE 2.0</strong> • AI Railway Connection Protection &amp; Calm Journey Recovery
          </span>
          <div className="flex items-center gap-5 font-medium">
            <Link to="/dashboard" className="hover:text-[#3B2619] transition">Open Command Center</Link>
            <Link to="/assistant" className="hover:text-[#3B2619] transition">Ask Recovery AI</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
