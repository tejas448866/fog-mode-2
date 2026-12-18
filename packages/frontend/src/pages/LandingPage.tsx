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

  const riskColors: Record<string, string> = {
    GREEN: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15',
    YELLOW: 'text-amber-300 border-amber-500/40 bg-amber-500/15',
    ORANGE: 'text-orange-300 border-orange-500/40 bg-orange-500/15',
    RED: 'text-rose-300 border-rose-500/40 bg-rose-500/15',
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

  return (
    <div className="min-h-screen bg-[#050914] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#050914]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <ShieldCheck className="w-5 h-5 text-slate-950" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-white">
              FOG MODE <span className="text-cyan-400">2.0</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm text-slate-300">
            <a href="#problem" className="hover:text-cyan-300 transition">How It Works</a>
            <a href="#features" className="hover:text-cyan-300 transition">Capabilities</a>
            <a href="#demo" className="hover:text-cyan-300 transition">Live Demo</a>
            <a href="#architecture" className="hover:text-cyan-300 transition">AWS Architecture</a>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 hover:brightness-110 transition"
              >
                Open Command Center
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 hover:brightness-110 transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono uppercase tracking-wider">
              <Activity className="w-3.5 h-3.5" /> Predictive Rail Connection Protection
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
              Predict missed connections{' '}
              <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                before your train stalls.
              </span>
            </h1>

            <p className="text-lg text-slate-300 max-w-2xl leading-relaxed">
              Standard railway trackers only tell you your train is late after the damage is done.
              <strong className="text-white"> FOG MODE 2.0</strong> fuses live delay propagation,
              platform walking intelligence, crowd &amp; accessibility buffers, and AI recovery
              routing to warn passengers early and rescue multi-leg journeys automatically.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={handleLaunchDemo}
                disabled={launchingDemo}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-xl shadow-cyan-500/20 hover:brightness-110 transition flex items-center gap-2"
              >
                {launchingDemo ? 'Launching Demo...' : 'Launch Interactive Demo'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/register"
                className="px-6 py-3.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 font-semibold hover:border-cyan-500/40 transition"
              >
                Create Free Account
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
              <div>
                <div className="font-display text-2xl font-bold text-white">4-Tier</div>
                <div className="text-xs text-slate-400">Hysteresis Risk Engine</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-cyan-300">Multi-Leg</div>
                <div className="text-xs text-slate-400">Cascade Protection</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-emerald-300">Offline</div>
                <div className="text-xs text-slate-400">Cached Fog Mode</div>
              </div>
            </div>
          </div>

          {/* Animated Railway Journey Visualization */}
          <div className="lg:col-span-5">
            <div className="glass-panel rounded-3xl p-6 space-y-5 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-300 uppercase tracking-wider">
                  LIVE INTERCEPT SIMULATION
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/35 text-[10px] font-mono text-indigo-200">
                  DEMO TELEMETRY
                </span>
              </div>

              <svg viewBox="0 0 420 170" className="w-full h-40">
                <rect width="420" height="170" rx="14" fill="#060B18" />
                <path
                  d="M 40 90 C 120 40, 170 40, 210 90"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="3"
                />
                <path
                  d="M 210 90 C 260 135, 320 135, 380 90"
                  fill="none"
                  stroke={simDelay >= 18 ? '#F43F5E' : '#10B981'}
                  strokeWidth="3"
                  strokeDasharray={simDelay >= 18 ? '6 5' : undefined}
                />
                <path
                  d="M 210 90 C 265 40, 325 40, 380 90"
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  opacity={simDelay >= 10 ? 0.95 : 0.25}
                />
                <circle cx="40" cy="90" r="8" fill="#0F1A2E" stroke="#3B82F6" strokeWidth="2.5" />
                <circle cx="210" cy="90" r="10" fill="#0F1A2E" stroke="#F59E0B" strokeWidth="2.5" />
                <circle cx="380" cy="90" r="8" fill="#0F1A2E" stroke="#10B981" strokeWidth="2.5" />

                <circle cx="135" cy="57" r="5" fill="#22D3EE" className="animate-rail-pulse" />
                <text x="40" y="120" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontWeight="700">STP</text>
                <text x="210" y="122" textAnchor="middle" fill="#FDE68A" fontSize="11" fontWeight="700">BRU</text>
                <text x="380" y="120" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">FRA</text>
                <text x="295" y="34" textAnchor="middle" fill="#67E8F9" fontSize="9.5" fontFamily="JetBrains Mono">
                  {simDelay >= 10 ? 'RECOVERY ROUTE READY' : 'NOMINAL PATH'}
                </text>
              </svg>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-navy-950/80 border border-slate-800">
                  <div className="text-slate-400">Available Connection</div>
                  <div className="font-mono text-lg font-bold text-white mt-0.5">{available} min</div>
                </div>
                <div className="p-3 rounded-xl bg-navy-950/80 border border-slate-800">
                  <div className="text-slate-400">Transfer + Safety Buffer</div>
                  <div className="font-mono text-lg font-bold text-cyan-300 mt-0.5">
                    {requiredTransfer + safetyBuffer} min
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem & How Fog Mode Works */}
      <section id="problem" className="py-16 border-t border-slate-800/70 bg-[#070D1B]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold text-white">How Fog Mode Protects Every Leg</h2>
            <p className="text-slate-400 mt-2">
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
                title: 'Hysteresis Alerting',
                desc: 'Suppresses noisy fluctuations via cooldowns and escalates immediately on meaningful risk shifts.',
              },
              {
                step: '04',
                title: 'One-Click Recovery',
                desc: 'Ranks alternative trains & interchanges with clear reasoning and resumes live monitoring.',
              },
            ].map((item) => (
              <div key={item.step} className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="font-mono text-xs text-cyan-400 font-bold">STEP {item.step}</div>
                <h3 className="font-display font-semibold text-lg text-white">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Demo Sandbox */}
      <section id="demo" className="py-16 border-t border-slate-800/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-mono text-indigo-300 uppercase tracking-wider">
                  INTERACTIVE SANDBOX (LABELLED DEMO DATA)
                </span>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Test the Predictive Connection Risk Engine
                </h2>
              </div>
              <span className={`px-3 py-1.5 rounded-full border text-xs font-bold ${riskColors[demoRisk]}`}>
                RISK: {demoRisk} ({margin >= 0 ? `+${margin}` : margin}m margin)
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Simulate Inbound Train Delay (EST9114 → Brussels-Midi)</span>
                <span className="font-mono text-cyan-300 font-bold">+{simDelay} min</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={simDelay}
                onChange={(e) => setSimDelay(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800">
              <p className="text-xs text-slate-400 max-w-xl">
                Sign in with one click as <code className="text-cyan-300">demo@fogmode.ai</code> to open the full
                control drawer, inject cancellations/outages, and test multi-leg recovery live.
              </p>
              <button
                onClick={handleLaunchDemo}
                className="px-5 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white text-sm font-semibold"
              >
                Open Full Demo Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase */}
      <section id="features" className="py-16 border-t border-slate-800/70 bg-[#070D1B]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-white mb-10">
            Production Capabilities Across Every Layer
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: <Train className="w-5 h-5 text-cyan-400" />, title: 'Multi-Connection Cascade', desc: 'Recalculates all downstream transfers whenever an upstream train slips.' },
              { icon: <GitBranch className="w-5 h-5 text-blue-400" />, title: 'Smart Route Recovery', desc: 'Compares arrival delta, wait time, transfers, and accessibility before recommending.' },
              { icon: <Bot className="w-5 h-5 text-emerald-400" />, title: 'Bedrock AI Travel Assistant', desc: 'Context-aware conversational advisor with deterministic fallback when offline/unconfigured.' },
              { icon: <MapPin className="w-5 h-5 text-amber-400" />, title: 'Consent-First Location', desc: 'Estimates station approach walking time via GPS or manual mode only with explicit consent.' },
              { icon: <Bell className="w-5 h-5 text-rose-400" />, title: 'Intelligent Notifications', desc: 'In-app, Email, SMS (SNS), and Push with cooldowns and duplicate suppression.' },
              { icon: <WifiOff className="w-5 h-5 text-indigo-400" />, title: 'Offline Fog Mode', desc: 'Caches active itineraries, train status, and risk margins with automatic reconnect sync.' },
            ].map((f) => (
              <div key={f.title} className="glass-subtle rounded-2xl p-5 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                  {f.icon}
                </div>
                <h3 className="font-display font-semibold text-white">{f.title}</h3>
                <p className="text-sm text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AWS Serverless Architecture */}
      <section id="architecture" className="py-16 border-t border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs uppercase tracking-wider mb-2">
            <Cloud className="w-4 h-4" /> AWS Serverless-First Blueprint
          </div>
          <h2 className="font-display text-3xl font-bold text-white mb-8">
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
                <Cpu className="w-4 h-4 text-blue-400 mb-1" />
                <div className="font-display font-semibold text-sm text-white">{svc.name}</div>
                <div className="text-xs text-slate-400">{svc.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        FOG MODE 2.0 • Railway Connection Protection &amp; Journey Recovery Platform
      </footer>
    </div>
  );
}
