import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Compass,
  Clock,
  Layers,
  MapPin,
  Radar,
  Route,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrainFront,
  WifiOff,
  Zap
} from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import { CorridorMap } from '../components/CorridorMap';
import { LiveConnectionChecker } from '../components/LiveConnectionChecker';
import { RiskBadge } from '../components/RiskBadges';
import { DemoControlDrawer } from '../components/DemoControlDrawer';
import { isDemoMode } from '../lib/demoMode';

import ClickSpark from '../components/react-bits/ClickSpark';
import SplitText from '../components/react-bits/SplitText';
import BlurText from '../components/react-bits/BlurText';
import RotatingText from '../components/react-bits/RotatingText';
import TrueFocus from '../components/react-bits/TrueFocus';
import CircularText from '../components/react-bits/CircularText';
import CurvedLoop from '../components/react-bits/CurvedLoop';
import ScrollVelocity from '../components/react-bits/ScrollVelocity';
import Magnet from '../components/react-bits/Magnet';
import StarBorder from '../components/react-bits/StarBorder';
import AnimatedContent from '../components/react-bits/AnimatedContent';
import SpotlightCard from '../components/react-bits/SpotlightCard';
import CountUp from '../components/react-bits/CountUp';
import SplitFlapText from '../components/react-bits/SplitFlapText';
import CardSwap, { Card as SwapCard } from '../components/react-bits/CardSwap';
import TiltedCard from '../components/react-bits/TiltedCard';
import AnimatedList, { type AnimatedListItem } from '../components/react-bits/AnimatedList';
import ChapterRail from '../components/react-bits/ChapterRail';
import SignalOrb from '../components/react-bits/SignalOrb';
import TearTicket from '../components/react-bits/TearTicket';
import SlideCommit from '../components/react-bits/SlideCommit';
import ActivityRibbon from '../components/react-bits/ActivityRibbon';
import TimeWheel from '../components/react-bits/TimeWheel';
import ElasticSlider from '../components/react-bits/ElasticSlider';
import StatusMark from '../components/react-bits/StatusMark';
import Topography from '../components/react-bits/Topography';
import Waves from '../components/react-bits/Waves';
import Dock, { type DockItemData } from '../components/react-bits/Dock';

const HERO_CHAPTERS = [
  { title: '01  Live Intercept', start: 0 },
  { title: '02  Transfer Physics', start: 40 },
  { title: '03  Zero-Stress Recovery', start: 80 }
];

const CHAPTER_DESCRIPTIONS = [
  'Real-time delay cascade detection paired with calm station guidance across Indian Railways interchange corridors.',
  'Crowd-weighted concourse walking speeds, elevator routing, and dynamic dwell buffers verify whether your interchange stays safe in seconds.',
  'When upstream fog threatens a tight transfer, Fog Mode pre-stages guaranteed alternate rail passes and keeps them cached offline.'
];

export function LandingPage() {
  const navigate = useNavigate();
  const {
    selectedSnapshot,
    triggerDemoRisk,
    resetDemo,
    setDemoDrawerOpen,
    demoLogin,
    isOffline,
    simulatedOffline,
    setSimulatedOffline
  } = useFogMode();

  const [chapterSec, setChapterSec] = useState(0);
  const [toleranceMin, setToleranceMin] = useState(14);
  const [targetDepart, setTargetDepart] = useState('10:42');
  const [ticketTorn, setTicketTorn] = useState(false);
  const [seatCommitted, setSeatCommitted] = useState(false);
  const [flippedCard, setFlippedCard] = useState<number | null>(null);
  const [selectedTelemetryIdx, setSelectedTelemetryIdx] = useState(0);

  const chapterIndex = chapterSec < 30 ? 0 : chapterSec < 70 ? 1 : 2;

  const activeLeg = selectedSnapshot?.journey.legs[0];
  const nextLeg = selectedSnapshot?.journey.legs[1];
  const riskAssessment = selectedSnapshot?.riskAssessments[0];
  const overallRisk = selectedSnapshot?.journey.overallRiskLevel ?? 'GREEN';

  const handleLaunchDemo = async () => {
    await demoLogin();
    navigate('/dashboard');
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const flapStatusWords = useMemo(() => {
    if (overallRisk === 'RED') {
      return ['12002 +32M', 'MISSED AGC', 'USE 12628', 'PLATFORM 04'];
    }
    if (overallRisk === 'YELLOW' || overallRisk === 'ORANGE') {
      return ['12002 +14M', 'TIGHT 08M', 'WALK FAST', 'BACKUP READY'];
    }
    return ['12002 ONTIME', '12628 SAFE', 'BUFFER +26M', 'CORRIDOR OK'];
  }, [overallRisk]);

  const ribbonData = useMemo(() => {
    const base = overallRisk === 'RED' ? 42 : overallRisk === 'YELLOW' ? 24 : 8;
    return [
      { label: '09:00', value: Math.max(4, base - 6) },
      { label: '09:15', value: Math.max(6, base - 4) },
      { label: '09:30', value: base },
      { label: '09:45', value: base + 5 },
      { label: '10:00', value: base + 12 },
      { label: '10:15', value: base + 16 },
      { label: '10:30', value: Math.max(8, base + 9) },
      { label: '10:45', value: Math.max(6, base + 4) },
      { label: '11:00', value: Math.max(4, base - 2) },
      { label: '11:15', value: Math.max(4, base - 4) }
    ];
  }, [overallRisk]);

  const telemetryFeed: AnimatedListItem[] = [
    {
      id: 1,
      icon: <Radar className="w-4 h-4 text-[#0F766E]" />,
      title: 'Upstream Viaduct Delay Intercepted',
      description: 'Agra Cantt approach live status sampled from RailCore / RailRadar',
      meta: overallRisk === 'RED' ? '+32m' : overallRisk === 'YELLOW' ? '+14m' : 'Live'
    },
    {
      id: 2,
      icon: <Compass className="w-4 h-4 text-[#D97706]" />,
      title: 'Concourse Transfer Buffer Calculated',
      description: 'Step-free escalator + Platform 4 -> 11 pedestrian flow weighted',
      meta: `${riskAssessment?.requiredTransferMinutes ?? 12}m walk`
    },
    {
      id: 3,
      icon: <Route className="w-4 h-4 text-[#1B3A5C]" />,
      title: 'Ranked Alternative Trains Pre-Staged',
      description: '12628 & backup trains feasibility continuously scored',
      meta: `${selectedSnapshot?.alternativeRoutes.length ?? 2} ready`
    },
    {
      id: 4,
      icon: <WifiOff className="w-4 h-4 text-[#D97706]" />,
      title: 'Offline Fog Cache Synchronized',
      description: 'Indexed boarding QR vouchers & station map geometry stored locally',
      meta: isOffline ? 'OFFLINE' : 'SYNCED'
    }
  ];

  const dockItems: DockItemData[] = [
    {
      icon: <TrainFront className="w-5 h-5 text-[#1B3A5C]" />,
      label: 'Architectural Hero',
      active: true,
      onClick: () => scrollToSection('hero-section')
    },
    {
      icon: <Activity className="w-5 h-5 text-[#0F766E]" />,
      label: 'Live Board',
      onClick: () => scrollToSection('command-board')
    },
    {
      icon: <Layers className="w-5 h-5 text-[#D97706]" />,
      label: 'Interactive Deck',
      onClick: () => scrollToSection('interactive-deck')
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-[#1B3A5C]" />,
      label: 'Recovery Pass',
      onClick: () => scrollToSection('recovery-voucher')
    },
    ...(isDemoMode()
      ? [
          {
            icon: <Sliders className="w-5 h-5 text-[#D97706]" />,
            label: 'Simulate Delay',
            onClick: () => setDemoDrawerOpen(true)
          }
        ]
      : []),
    {
      icon: <Bot className="w-5 h-5 text-[#0F766E]" />,
      label: 'Command Center',
      badge: 'AI',
      onClick: handleLaunchDemo
    }
  ];

  return (
    <ClickSpark sparkColor="#D97706" sparkSize={11} sparkRadius={22} sparkCount={9} duration={460}>
      <div className="min-h-screen bg-[#EEF2F7] text-[#0E2238] relative pb-24 aurora">
        {/* ================================================================ */}
        {/* 1. EDITORIAL ARCHITECTURAL HERO WITH SUNLIT VIADUCT EXPRESS TRAINS */}
        {/* ================================================================ */}
        <section
          id="hero-section"
          className="relative min-h-[92vh] w-full overflow-hidden border-b border-[#1B3A5C]/12 bg-[#EEF2F7]"
        >
          {/* Full-bleed Sunlit Plaster & Walnut Archway Train Art */}
          <div className="absolute inset-0">
            <img
              src="/images/hero-train-arch.jpg"
              alt="Sunlit alpine walnut and stone railway archway overlooking express trains on misty viaducts"
              className="w-full h-full object-cover object-center lg:object-right scale-[1.01]"
            />
            {/* Smooth Warm Limewash Left Blend so Editorial Typography stays ultra-legible while keeping the arch & trains 100% sharp */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(244,240,232,0.92) 0%, rgba(244,240,232,0.78) 31%, rgba(244,240,232,0.22) 48%, rgba(244,240,232,0.0) 64%)'
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(244,240,232,0.95) 0%, rgba(244,240,232,0) 100%)'
              }}
            />
          </div>

          {/* Minimal Editorial Top Nav inside Hero Canvas */}
          <header className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-[#1B3A5C] flex items-center justify-center shadow-md shadow-[#1B3A5C]/20 group-hover:bg-[#0E2238] transition">
                  <TrainFront className="w-4 h-4 text-[#F8FAFC]" />
                </div>
                <span className="font-display font-bold tracking-tight text-sm text-[#0E2238]">
                  FOG MODE{' '}
                  <span className="ml-0.5 px-1.5 py-0.5 rounded bg-[#D97706] text-[#F8FAFC] text-[10px] font-bold">
                    2.0
                  </span>
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#1B3A5C]/85">
                <a
                  href="#hero-section"
                  className="text-[#0E2238] font-semibold border-b border-[#1B3A5C] pb-0.5"
                >
                  Home
                </a>
                <a href="#command-board" className="hover:text-[#D97706] transition">
                  Intercept
                </a>
                <a href="#interactive-deck" className="hover:text-[#D97706] transition">
                  Risk Engine
                </a>
                <a href="#recovery-voucher" className="hover:text-[#D97706] transition">
                  Recovery
                </a>
                <Link to="/routes" className="hover:text-[#D97706] transition">
                  Routes
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setSimulatedOffline(!simulatedOffline)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8FAFC]/85 backdrop-blur-md border border-[#1B3A5C]/15 text-[11px] font-mono font-semibold text-[#1B3A5C] hover:border-[#D97706] transition"
              >
                <StatusMark
                  status={isOffline ? 'pending' : 'running'}
                  size={13}
                  color="#0D9488"
                  doneColor="#0D9488"
                />
                {isOffline ? 'Offline Fog Cache' : 'Live Sync'}
              </button>

              {isDemoMode() && (
              <button
                onClick={() => setDemoDrawerOpen(true)}
                className="px-3.5 py-2 rounded-full bg-[#F8FAFC]/85 backdrop-blur-md border border-[#1B3A5C]/20 text-xs font-semibold text-[#0E2238] hover:border-[#D97706] flex items-center gap-1.5 transition shadow-sm"
                title="Simulate Rail Telemetry"
              >
                <Search className="w-3.5 h-3.5 text-[#D97706]" />
                <span className="hidden sm:inline">Demo Lab</span>
              </button>
              )}

              <button
                onClick={handleLaunchDemo}
                className="px-4 py-2 rounded-full bg-[#1B3A5C] hover:bg-[#0E2238] text-[#F8FAFC] text-xs font-semibold shadow-md shadow-[#1B3A5C]/20 transition"
              >
                Command Center
              </button>
            </div>
          </header>

          {/* Editorial Left Typography + Right Train Arch Staging */}
          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-6 lg:pt-12 pb-10 min-h-[calc(92vh-90px)] flex flex-col justify-between">
            <div className="grid lg:grid-cols-12 gap-8 items-center my-auto">
              {/* LEFT SUNLIT PLASTER EDITORIAL COLUMN */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2.5 text-[11px] font-mono tracking-[0.26em] uppercase text-[#1B3A5C]/80">
                  <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
                  RAILWAY / TELEMETRY / RECOVERY
                </div>

                <h1 className="font-serif-editorial text-5xl sm:text-6xl xl:text-[68px] font-semibold tracking-[-0.02em] leading-[1.01] text-[#0A1A2E]">
                  <SplitText
                    text="Journeys"
                    className="block"
                    delay={30}
                    duration={0.8}
                    from={{ opacity: 0, y: 28 }}
                    to={{ opacity: 1, y: 0 }}
                  />
                  <span className="block">that stay</span>
                  <span className="italic font-semibold text-[#D97706] inline-flex items-center">
                    <RotatingText
                      texts={['connected.', 'protected.', 'on time.', 'unbroken.']}
                      effect="blur"
                      rotationInterval={2600}
                      staggerDuration={0.025}
                      mainClassName="inline-flex text-[#D97706]"
                    />
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-[#1B3A5C]/85 max-w-md leading-relaxed min-h-[60px]">
                  <BlurText
                    key={chapterIndex}
                    text={CHAPTER_DESCRIPTIONS[chapterIndex]}
                    delay={22}
                    animateBy="words"
                  />
                </p>

                {/* Minimal Reference-Matched EXPLORE Circle CTA + Primary Command Button */}
                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <Magnet padding={40} magnetStrength={4}>
                    <button
                      onClick={() => scrollToSection('command-board')}
                      className="group inline-flex items-center gap-3.5 focus:outline-none"
                    >
                      <span className="w-11 h-11 rounded-full border border-[#1B3A5C]/45 bg-[#F8FAFC]/75 backdrop-blur flex items-center justify-center group-hover:bg-[#1B3A5C] group-hover:border-[#1B3A5C] transition-all duration-300 shadow-sm">
                        <ArrowRight className="w-4 h-4 text-[#1B3A5C] group-hover:text-[#F8FAFC] group-hover:translate-x-0.5 transition-all" />
                      </span>
                      <span className="text-xs font-mono font-bold tracking-[0.22em] uppercase text-[#0E2238] group-hover:text-[#D97706] transition">
                        EXPLORE
                      </span>
                    </button>
                  </Magnet>

                  <StarBorder
                    as="button"
                    onClick={handleLaunchDemo}
                    theme="light"
                    color="#D97706"
                    trailColor="#0D9488"
                    stars={8}
                    radius={999}
                    className="!px-5 !py-2.5 !bg-[#0D9488] !text-[#F8FAFC] font-display font-semibold text-xs tracking-wide shadow-lg shadow-[#0D9488]/25 hover:!bg-[#0F766E] transition"
                  >
                    Launch Protection Dashboard
                  </StarBorder>
                </div>
              </div>

              {/* RIGHT ARCH VISUAL CLEARANCE + FLOATING STAMP & LIVE TRAIN HUD */}
              <div className="lg:col-span-6 flex flex-col items-end justify-between min-h-[260px] lg:min-h-[420px] pointer-events-none">
                <div className="pointer-events-auto hidden sm:block self-end">
                  <div className="rounded-full bg-[#F8FAFC]/80 backdrop-blur-md border border-[#1B3A5C]/15 p-1 shadow-md">
                    <CircularText
                      text="FOG MODE 2.0 • AI RAIL GUARD • ZERO MISSED TRAINS • "
                      spinDuration={22}
                      onHover="slowDown"
                      size={110}
                      fontSize={9}
                      fontWeight={700}
                      color="#1B3A5C"
                      ring={true}
                      ringColor="rgba(213, 133, 31, 0.35)"
                    >
                      <SignalOrb state="thinking" size={38} color="#0D9488" highlight="#D97706" />
                    </CircularText>
                  </div>
                </div>

                {/* Discreet Live Telemetry Pill tucked cleanly at bottom-right over stone steps */}
                <div className="pointer-events-auto w-full max-w-md glass-panel rounded-2xl p-4 border border-[#1B3A5C]/18">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-[#1B3A5C]">
                      <span className="w-2 h-2 rounded-full bg-[#0D9488] animate-pulse" />
                      ACTIVE VIADUCT LINK • {activeLeg?.trainNumber ?? 'EST9114'} →{' '}
                      {nextLeg?.trainNumber ?? '12628'}
                    </div>
                    <RiskBadge level={overallRisk} size="sm" />
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#1B3A5C]/80 mb-3">
                    <span>
                      Interchange:{' '}
                      <strong className="text-[#0E2238]">
                        {riskAssessment?.interchangeStationName ?? 'Agra Cantt'}
                      </strong>
                    </span>
                    <span className="font-mono font-bold text-[#0E2238]">
                      {riskAssessment?.availableConnectionMinutes ?? 26}m margin /{' '}
                      {riskAssessment?.requiredTransferMinutes ?? 12}m walk
                    </span>
                  </div>

                  {isDemoMode() && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={resetDemo}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                        overallRisk === 'GREEN'
                          ? 'bg-[#0D9488] text-[#F8FAFC] border-[#0F766E]'
                          : 'bg-[#F8FAFC] text-[#1B3A5C] border-[#1B3A5C]/15 hover:bg-[#DCE6F2]'
                      }`}
                    >
                      Safe Baseline
                    </button>
                    <button
                      onClick={() => triggerDemoRisk(selectedSnapshot?.journey.journeyId, 'YELLOW')}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                        overallRisk === 'YELLOW' || overallRisk === 'ORANGE'
                          ? 'bg-[#D97706] text-[#F8FAFC] border-[#B45309]'
                          : 'bg-[#F8FAFC] text-[#92400E] border-[#D97706]/35 hover:bg-[#D97706]/15'
                      }`}
                    >
                      Fog Delay +14m
                    </button>
                    <button
                      onClick={() => triggerDemoRisk(selectedSnapshot?.journey.journeyId, 'RED')}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                        overallRisk === 'RED'
                          ? 'bg-[#1B3A5C] text-[#F8FAFC] border-[#0E2238]'
                          : 'bg-[#F8FAFC] text-[#1B3A5C] border-[#1B3A5C]/20 hover:bg-[#DCE6F2]'
                      }`}
                    >
                      Simulate Miss
                    </button>
                  </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom-left 01 — 02 — 03 ChapterRail (directly inspired by reference photo) */}
            <div className="pt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="w-full max-w-xs">
                <ChapterRail
                  chapters={HERO_CHAPTERS}
                  duration={120}
                  value={chapterSec}
                  onChange={setChapterSec}
                  accentColor="#D97706"
                  surfaceColor="rgba(90, 62, 43, 0.16)"
                  inkColor="#0E2238"
                  showTime={false}
                  snap={true}
                />
              </div>
              <div className="text-[11px] font-mono tracking-wider uppercase text-[#1B3A5C]/70 hidden sm:block">
                Click or scrub timeline • Interactive AI Rail Telemetry
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. KINETIC CURVED LOOP & PARALLAX VELOCITY CORRIDOR TICKER       */}
        {/* ================================================================ */}
        <section className="py-6 border-b border-[#1B3A5C]/10 bg-[#F8FAFC]/90 overflow-hidden">
          <CurvedLoop
            marqueeText="LONDON ST PANCRAS ✦ BRUSSELS MIDI ✦ COLOGNE HBF ✦ ZURICH HB ✦ ALPINE VIADUCT ✦ MILANO CENTRALE"
            shape="wave"
            curveAmount={28}
            speed={1.2}
            color="#1B3A5C"
            separator="✦"
            separatorColor="#D97706"
            fontSize={26}
            fontWeight={700}
            interactive={true}
            pauseOnHover={true}
          />
          <div className="mt-2">
            <ScrollVelocity
              texts={[
                'SAGE TELEMETRY ACTIVE • PREDICTIVE TRANSFER MARGINS •',
                'WALNUT CORRIDOR GUARD • AMBER RECOVERY PRE-STAGED •'
              ]}
              velocity={38}
              outlineAlternate={true}
              color="#0D9488"
              fontSize={16}
              fontWeight={700}
              gap={32}
              pauseOnHover={true}
              fadeEdges={true}
              draggable={true}
            />
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. TOPOGRAPHY + LIVE SPLIT-FLAP COMMAND BOARD + CORRIDOR MAP     */}
        {/* ================================================================ */}
        <section id="command-board" className="relative py-20 overflow-hidden bg-[#EEF2F7]">
          <div className="absolute inset-0 pointer-events-none opacity-65">
            <Topography
              lightMode={true}
              color="#0D9488"
              lineCount={14}
              elevation={0.55}
              speed={0.45}
              opacity={0.45}
              mouseInteraction={true}
              hoverEffect="trace"
              clickEffect="pulse"
              markers="plus"
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <AnimatedContent distance={24} duration={0.65}>
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono tracking-[0.22em] uppercase text-[#0F766E] font-bold">
                    Architectural Corridor Intelligence
                  </div>
                  <div className="font-serif-editorial text-3xl sm:text-5xl font-semibold text-[#0A1A2E]">
                    <TrueFocus
                      sentence="Intercept Delay Protect Transfer"
                      manualMode={false}
                      focusStyle="brackets"
                      borderColor="#D97706"
                      glowColor="rgba(213, 133, 31, 0.35)"
                      blurAmount={2.5}
                      animationDuration={0.55}
                      pauseBetweenAnimations={1.6}
                    />
                  </div>
                </div>

                {/* Live Walnut Split-Flap Station Board */}
                <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-[#1B3A5C]/18 shadow-lg">
                  <div className="flex items-center justify-between gap-4 mb-2.5 text-[10px] font-mono uppercase tracking-widest text-[#1B3A5C]/70">
                    <span>Mechanical Departure Indicator</span>
                    <span className="text-[#D97706] font-bold">{overallRisk} STATE</span>
                  </div>
                  <SplitFlapText
                    words={flapStatusWords}
                    fontSize={22}
                    tileColor="#1B3A5C"
                    textColor="#F8FAFC"
                    gap={4}
                    cycleDelay={2400}
                    padTo={14}
                  />
                </div>
              </div>
            </AnimatedContent>

            {/* KPI Counters Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <SpotlightCard
                theme="light"
                className="!bg-[#F8FAFC]/92 !border-[#1B3A5C]/15 !rounded-2xl p-5"
                spotlightColor="rgba(135, 169, 107, 0.25)"
              >
                <div className="text-xs font-mono text-[#1B3A5C]/65 uppercase">Corridor Margin</div>
                <div className="font-display text-4xl font-extrabold text-[#0E2238] mt-2">
                  <CountUp to={riskAssessment?.availableConnectionMinutes ?? 26} duration={0.8} />m
                </div>
                <div className="text-xs text-[#0F766E] font-semibold mt-1">
                  Required walk: {riskAssessment?.requiredTransferMinutes ?? 12}m
                </div>
              </SpotlightCard>

              <SpotlightCard
                theme="light"
                className="!bg-[#F8FAFC]/92 !border-[#1B3A5C]/15 !rounded-2xl p-5"
                spotlightColor="rgba(213, 133, 31, 0.22)"
              >
                <div className="text-xs font-mono text-[#1B3A5C]/65 uppercase">Confidence Score</div>
                <div className="font-display text-4xl font-extrabold text-[#0E2238] mt-2">
                  <CountUp to={98} duration={0.9} />%
                </div>
                <div className="text-xs text-[#D97706] font-semibold mt-1">
                  Multi-sensor GPS + GTFS-RT
                </div>
              </SpotlightCard>

              <SpotlightCard
                theme="light"
                className="!bg-[#F8FAFC]/92 !border-[#1B3A5C]/15 !rounded-2xl p-5"
                spotlightColor="rgba(90, 62, 43, 0.16)"
              >
                <div className="text-xs font-mono text-[#1B3A5C]/65 uppercase">Backup Options</div>
                <div className="font-display text-4xl font-extrabold text-[#0E2238] mt-2">
                  <CountUp to={selectedSnapshot?.alternativeRoutes.length ?? 2} duration={0.7} />
                </div>
                <div className="text-xs text-[#1B3A5C]/75 font-semibold mt-1">
                  Ranked by arrival delta
                </div>
              </SpotlightCard>

              <SpotlightCard
                theme="light"
                className="!bg-[#F8FAFC]/92 !border-[#1B3A5C]/15 !rounded-2xl p-5"
                spotlightColor="rgba(135, 169, 107, 0.25)"
              >
                <div className="text-xs font-mono text-[#1B3A5C]/65 uppercase">Offline Readiness</div>
                <div className="font-display text-4xl font-extrabold text-[#0E2238] mt-2">
                  <CountUp to={100} duration={0.9} />%
                </div>
                <div className="text-xs text-[#0F766E] font-semibold mt-1">
                  Cached passes &amp; walking map
                </div>
              </SpotlightCard>
            </div>

            {/* Live Custom Indian Railways Train + Interchange Checker */}
            <LiveConnectionChecker compact={true} />

            {/* Corridor Map + Interactive ActivityRibbon */}
            {selectedSnapshot && (
              <div className="grid lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-8">
                  <CorridorMap snapshot={selectedSnapshot} />
                </div>
                <div className="lg:col-span-4 glass-panel rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono uppercase tracking-wider text-[#1B3A5C]/70">
                        Delay Propagation Curve
                      </span>
                      <span className="text-xs font-bold text-[#D97706]">Scrub Curve</span>
                    </div>
                    <p className="text-xs text-[#1B3A5C]/70 mb-4">
                      Hover or drag across the forecasted corridor delay wave over the next two hours.
                    </p>
                  </div>
                  <div className="w-full overflow-hidden">
                    <ActivityRibbon
                      data={ribbonData}
                      label="Est. Corridor Delay"
                      unit="min"
                      color="#D97706"
                      height={128}
                      showGrid={true}
                      showDelta={true}
                      showRange={true}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 4. INTERACTIVE CARDSWAP & TELEMETRY STREAM DECK                  */}
        {/* ================================================================ */}
        <section
          id="interactive-deck"
          className="py-20 border-y border-[#1B3A5C]/10 bg-[#F8FAFC]/85 overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="text-xs font-mono tracking-[0.22em] uppercase text-[#D97706] font-bold">
                  Reactive Protection Stack
                </div>
                <h2 className="font-serif-editorial text-3xl sm:text-5xl font-semibold text-[#0A1A2E] mt-2">
                  Intelligence built for{' '}
                  <span className="italic text-[#0F766E]">foggy mountain passes.</span>
                </h2>
              </div>

              <AnimatedList
                items={telemetryFeed}
                theme="light"
                accentColor="#D97706"
                initialSelectedIndex={selectedTelemetryIdx}
                onItemSelect={(_, idx) => setSelectedTelemetryIdx(idx)}
                frame={true}
                maxHeight={330}
                width="100%"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col items-center justify-center pt-6 pb-8">
              <CardSwap
                width={390}
                height={270}
                cardDistance={46}
                verticalDistance={42}
                delay={3600}
                autoplay={true}
                pauseOnHover={true}
                draggable={true}
                theme="light"
              >
                <SwapCard className="!bg-[#F8FAFC] !border !border-[#1B3A5C]/20 p-6 flex flex-col justify-between shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#0D9488]/20 text-[#115E59] text-[11px] font-mono font-bold">
                      01 • WALK PHYSICS
                    </span>
                    <Compass className="w-5 h-5 text-[#0F766E]" />
                  </div>
                  <div>
                    <h3 className="font-serif-editorial text-2xl font-bold text-[#0A1A2E]">
                      Crowd-Weighted Concourse Paths
                    </h3>
                    <p className="text-xs text-[#1B3A5C]/80 mt-2 leading-relaxed">
                      Models luggage speed, step-free elevators, and station density so a 10-minute nominal
                      connection is never mislabeled safe during peak alpine fog surges.
                    </p>
                  </div>
                  <div className="text-[11px] font-mono text-[#D97706] font-semibold">
                    Drag or click card to cycle deck →
                  </div>
                </SwapCard>

                <SwapCard className="!bg-[#1B3A5C] !text-[#F8FAFC] !border !border-[#D97706]/40 p-6 flex flex-col justify-between shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#D97706] text-[#F8FAFC] text-[11px] font-mono font-bold">
                      02 • CASCADE TREE
                    </span>
                    <Zap className="w-5 h-5 text-[#D97706]" />
                  </div>
                  <div>
                    <h3 className="font-serif-editorial text-2xl font-bold text-[#F8FAFC]">
                      Multi-Hop Delay Propagation
                    </h3>
                    <p className="text-xs text-[#F8FAFC]/80 mt-2 leading-relaxed">
                      A +14 minute delay on leg one ripples forward across every downstream interchange,
                      automatically triggering Amber risk elevation before departure.
                    </p>
                  </div>
                  <div className="text-[11px] font-mono text-[#F59E0B] font-semibold">
                    Real-time GTFS &amp; headway model →
                  </div>
                </SwapCard>

                <SwapCard className="!bg-[#E6EDF6] !border !border-[#0D9488]/45 p-6 flex flex-col justify-between shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#0D9488] text-[#F8FAFC] text-[11px] font-mono font-bold">
                      03 • RECOVERY VAULT
                    </span>
                    <ShieldCheck className="w-5 h-5 text-[#1B3A5C]" />
                  </div>
                  <div>
                    <h3 className="font-serif-editorial text-2xl font-bold text-[#0A1A2E]">
                      Pre-Staged Zero-Signal Passes
                    </h3>
                    <p className="text-xs text-[#1B3A5C]/80 mt-2 leading-relaxed">
                      Even inside deep alpine tunnels with zero cellular bars, your cached recovery routes
                      and boarding vouchers stay instantly accessible.
                    </p>
                  </div>
                  <div className="text-[11px] font-mono text-[#0F766E] font-semibold">
                    100% local Indexed snapshot →
                  </div>
                </SwapCard>
              </CardSwap>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 5. 3D CLICK-TO-FLIP TILTED CARDS ARCHITECTURE                    */}
        {/* ================================================================ */}
        <section className="py-20 bg-[#EEF2F7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <div className="text-xs font-mono uppercase tracking-[0.22em] text-[#0F766E] font-bold">
                Hover &amp; Click to Flip Cards
              </div>
              <h2 className="font-serif-editorial text-3xl sm:text-5xl font-semibold text-[#0A1A2E]">
                Designed around every{' '}
                <span className="italic text-[#D97706]">interchange moment</span>
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  badge: 'TELEMETRY',
                  title: 'Live Viaduct Radar',
                  front: 'Tracks upstream approach delays & fog speed restrictions long before platform screens update.',
                  back: 'Sampling interval: 8s • Tracks headway deltas, platform reassignments & dwell compression across Europe & South Asia.'
                },
                {
                  badge: 'GRAPH SEARCH',
                  title: 'Instant Alternate Routing',
                  front: 'Synthesizes fastest reachable express trains with earliest feasible station transfer buffers.',
                  back: 'Scores 14+ candidate onward rail combinations in <120ms, surfacing top platform-verified options automatically.'
                },
                {
                  badge: 'RESILIENCE',
                  title: 'Tunnel-Proof Offline Cache',
                  front: 'Mirrors every active ticket, platform guide, and recovery instruction on your device automatically.',
                  back: 'Zero cloud dependency in tunnel blackout zones — cached timestamps & stale warnings remain crystal clear.'
                }
              ].map((card, i) => (
                <div key={card.title}>
                  <TiltedCard
                    containerHeight="260px"
                    containerWidth="100%"
                    scaleOnHover={1.03}
                    rotateAmplitude={10}
                    flipOnClick={true}
                    flipped={flippedCard === i}
                    onFlip={(val) => setFlippedCard(val ? i : null)}
                    backContent={
                      <div className="w-full h-full rounded-2xl bg-[#1B3A5C] text-[#F8FAFC] p-6 flex flex-col justify-between border border-[#D97706]/40">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#F59E0B]">
                          ENGINE SPEC • CLICK TO RETURN
                        </span>
                        <p className="text-sm leading-relaxed text-[#F8FAFC]/90">{card.back}</p>
                        <div className="text-xs font-mono text-[#0D9488]">Verified Deterministic Engine</div>
                      </div>
                    }
                  >
                    <div className="w-full h-full rounded-2xl bg-[#F8FAFC] border border-[#1B3A5C]/15 p-6 flex flex-col justify-between shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full bg-[#0D9488]/18 text-[#115E59] text-[10px] font-mono font-bold">
                          {card.badge}
                        </span>
                        <Sparkles className="w-4 h-4 text-[#D97706]" />
                      </div>
                      <div>
                        <h3 className="font-serif-editorial text-2xl font-bold text-[#0A1A2E]">
                          {card.title}
                        </h3>
                        <p className="text-xs text-[#1B3A5C]/80 mt-2 leading-relaxed">{card.front}</p>
                      </div>
                      <div className="text-[11px] font-mono text-[#D97706] font-semibold">
                        Click card to inspect spec ↻
                      </div>
                    </div>
                  </TiltedCard>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 6. TACTILE TEAR-TICKET + SLIDE-COMMIT + TIME-WHEEL RECOVERY LAB  */}
        {/* ================================================================ */}
        <section
          id="recovery-voucher"
          className="relative py-20 border-t border-[#1B3A5C]/12 bg-[#F8FAFC] overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="text-xs font-mono uppercase tracking-[0.22em] text-[#D97706] font-bold">
                Tactile Recovery Experience
              </div>
              <h2 className="font-serif-editorial text-3xl sm:text-5xl font-semibold text-[#0A1A2E]">
                Tear your backup pass.{' '}
                <span className="italic text-[#0F766E]">Slide to lock it in.</span>
              </h2>
              <p className="text-sm text-[#1B3A5C]/80 leading-relaxed max-w-lg">
                Try the tactile Fog Mode recovery controls: adjust your minimum transfer buffer with
                the elastic slider, dial your preferred departure window, and lock or tear your protected
                replacement pass.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div className="glass-panel rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0E2238]">
                    <span>Transfer Risk Sensitivity</span>
                    <span className="font-mono text-[#D97706] font-bold">{toleranceMin} min</span>
                  </div>
                  <ElasticSlider
                    value={toleranceMin}
                    startingValue={5}
                    maxValue={35}
                    onChange={setToleranceMin}
                    rangeColor="#0D9488"
                    trackColor="#DCE6F2"
                    formatValue={(v) => `${Math.round(v)}m`}
                  />
                </div>

                <div className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#0E2238]">Preferred Window</div>
                    <div className="text-[11px] font-mono text-[#1B3A5C]/70 mt-0.5">
                      Next safe train ≥ {targetDepart}
                    </div>
                  </div>
                  <TimeWheel
                    value={targetDepart}
                    onChange={setTargetDepart}
                    format="24h"
                    minuteStep={5}
                    visibleRows={3}
                    surfaceColor="#EEF2F7"
                    selectionColor="rgba(213, 133, 31, 0.2)"
                    inkColor="#0E2238"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <SlideCommit
                  label="Slide to lock replacement seat 12628"
                  doneLabel="Replacement Seat Locked • Platform 4"
                  trackColor="#DCE6F2"
                  handleColor="#1B3A5C"
                  successColor="#0D9488"
                  width={340}
                  onConfirm={async () => {
                    setSeatCommitted(true);
                  }}
                />
                {seatCommitted && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#115E59]">
                    <CheckCircle2 className="w-4 h-4 text-[#0F766E]" /> Saved to Offline Wallet
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-center justify-center">
              <TearTicket
                orientation="horizontal"
                width={420}
                height={196}
                stubSize={118}
                torn={ticketTorn}
                onTear={() => setTicketTorn(true)}
                background="#F8FAFC"
                stubBackground="#1B3A5C"
                color="#0E2238"
                border={true}
                borderColor="rgba(90, 62, 43, 0.22)"
                stub={
                  <div className="h-full flex flex-col items-center justify-between py-4 px-2 text-[#F8FAFC] text-center">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#F59E0B]">
                      {ticketTorn ? 'LOCKED' : 'TEAR STUB'}
                    </span>
                    <TrainFront className="w-6 h-6 text-[#0D9488]" />
                    <div className="font-mono text-xs font-bold">12628</div>
                  </div>
                }
              >
                <div className="h-full p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#D97706]/18 text-[#92400E] text-[10px] font-mono font-bold">
                      FOG RECOVERY VOUCHER
                    </span>
                    <span className="text-xs font-mono font-bold text-[#1B3A5C]">
                      {targetDepart} • Track 04
                    </span>
                  </div>
                  <div>
                    <div className="font-serif-editorial text-2xl font-bold text-[#0A1A2E]">
                      Agra Cantt → Rani Kamalapati
                    </div>
                    <div className="text-xs text-[#1B3A5C]/75 mt-1">
                      Protected transfer fallback with +{toleranceMin}m verified concourse buffer
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#0F766E] font-bold">
                    <span>{ticketTorn ? 'PASS ACTIVATED IN WALLET' : 'CLICK OR DRAG STUB TO ISSUE'}</span>
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                </div>
              </TearTicket>
              {ticketTorn && (
                <button
                  onClick={() => setTicketTorn(false)}
                  className="mt-4 text-xs font-mono text-[#1B3A5C]/70 hover:text-[#D97706] underline"
                >
                  Reset Tear Ticket Preview
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 7. WAVES INTERACTIVE CONTOUR FOOTER                              */}
        {/* ================================================================ */}
        <footer className="relative border-t border-[#1B3A5C]/15 bg-[#EEF2F7] py-14 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none opacity-40">
            <Waves
              lineColor="rgba(135, 169, 107, 0.55)"
              accentColor="#D97706"
              backgroundColor="#EEF2F7"
              amplitude={18}
              speed={0.6}
              mouseInteraction={true}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="font-display font-bold text-lg text-[#0A1A2E] flex items-center gap-2">
                <TrainFront className="w-5 h-5 text-[#0F766E]" />
                FOG MODE 2.0
              </div>
              <p className="text-xs text-[#1B3A5C]/75">
                AI Railway Connection Protection &amp; Calm Architectural Journey Recovery.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-full bg-[#1B3A5C] text-[#F8FAFC] text-xs font-semibold hover:bg-[#0E2238] transition"
              >
                Open Command Center
              </Link>
              <Link
                to="/assistant"
                className="px-4 py-2 rounded-full bg-[#F8FAFC] border border-[#1B3A5C]/20 text-[#0E2238] text-xs font-semibold hover:border-[#D97706] transition"
              >
                Ask Recovery AI
              </Link>
            </div>
          </div>
        </footer>

        {/* Floating Interactive React Bits Magnifying Dock */}
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40">
          <Dock
            items={dockItems}
            position="bottom"
            theme="light"
            baseItemSize={44}
            magnification={64}
            panelHeight={58}
            accentColor="#D97706"
            badgeColor="#0D9488"
            showLabels={true}
          />
        </div>

        {isDemoMode() && <DemoControlDrawer />}
      </div>
    </ClickSpark>
  );
}
