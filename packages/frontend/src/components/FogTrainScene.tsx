import React, { useEffect, useRef } from 'react';
import { RiskLevel } from '@fogmode/shared';
import { usePrefersReducedMotion } from './ReactBitsMotion';

export type FogVisibilityMode = 'CLEAR' | 'MODERATE' | 'DENSE';

const SIGNAL_HEX: Record<RiskLevel, string> = {
  GREEN: '#6B8C52',
  YELLOW: '#D5851F',
  ORANGE: '#C86428',
  RED: '#B83B3B',
};

const FOG_META: Record<
  FogVisibilityMode,
  { label: string; badgeClass: string; hazeOpacity: number; speedSec: number; particles: number }
> = {
  CLEAR: {
    label: 'CLEAR VISIBILITY',
    badgeClass: 'text-[#465F33] border-[#6B8C52]/40 bg-[#EBF2E4]/95',
    hazeOpacity: 0.28,
    speedSec: 0.85,
    particles: 18,
  },
  MODERATE: {
    label: 'MODERATE FOG',
    badgeClass: 'text-[#9B5A0E] border-[#D5851F]/45 bg-[#FBF0DD]/95',
    hazeOpacity: 0.5,
    speedSec: 1.35,
    particles: 30,
  },
  DENSE: {
    label: 'DENSE FOG',
    badgeClass: 'text-[#8E2626] border-[#B83B3B]/45 bg-[#FBEAEA]/95',
    hazeOpacity: 0.72,
    speedSec: 2.25,
    particles: 44,
  },
};

export function deriveFogModeFromDelay(delayMinutes: number): FogVisibilityMode {
  if (delayMinutes >= 18) return 'DENSE';
  if (delayMinutes >= 9) return 'MODERATE';
  return 'CLEAR';
}

/**
 * Lightweight Canvas 2D warm morning mist particle layer (zero WebGL / zero heavy deps).
 * Cleans up animation frames on unmount and respects reduced motion.
 */
function MistParticleCanvas({
  density,
  fogMode,
}: {
  density: number;
  fogMode: FogVisibilityMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = Math.max(300, parent.clientWidth);
      canvas.height = Math.max(180, parent.clientHeight);
    };
    resize();

    const alphaBoost = fogMode === 'DENSE' ? 1.55 : fogMode === 'MODERATE' ? 1.15 : 0.72;

    const particles = Array.from({ length: density }, (_, idx) => ({
      x: Math.random() * canvas.width,
      y: canvas.height * (0.25 + Math.random() * 0.72),
      r: 22 + Math.random() * 48,
      vx: 0.16 + Math.random() * 0.34,
      vy: (Math.random() - 0.5) * 0.06,
      alpha: (0.1 + Math.random() * 0.12) * alphaBoost,
      warm: idx % 3 === 0,
    }));

    const drawFrame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        if (!reduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x - p.r > canvas.width) p.x = -p.r;
          if (p.y < canvas.height * 0.15) p.y = canvas.height * 0.9;
          if (p.y > canvas.height + p.r) p.y = canvas.height * 0.3;
        }
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(
          0,
          p.warm
            ? `rgba(255, 250, 240, ${Math.min(0.45, p.alpha)})`
            : `rgba(244, 240, 232, ${Math.min(0.42, p.alpha)})`
        );
        g.addColorStop(0.55, `rgba(229, 221, 208, ${Math.min(0.24, p.alpha * 0.5)})`);
        g.addColorStop(1, 'rgba(250, 247, 242, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    let rafId = 0;
    const loop = () => {
      drawFrame();
      rafId = requestAnimationFrame(loop);
    };

    if (reduced) {
      drawFrame();
    } else {
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [density, fogMode, reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}

/**
 * Full-width soft warm mist backdrop for the landing page hero.
 */
export function HeroFogAtmosphere({ fogMode }: { fogMode: FogVisibilityMode }) {
  const meta = FOG_META[fogMode];

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      <div
        className="absolute -top-24 left-1/4 w-[600px] h-[360px] rounded-full blur-3xl fog-layer-slow"
        style={{
          background:
            'radial-gradient(circle, rgba(135,169,107,0.22) 0%, rgba(244,240,232,0.4) 55%, transparent 75%)',
          opacity: meta.hazeOpacity + 0.2,
        }}
      />
      <div
        className="absolute top-12 -right-12 w-[580px] h-[320px] rounded-full blur-3xl fog-layer-fast"
        style={{
          background:
            'radial-gradient(ellipse, rgba(213,133,31,0.16) 0%, rgba(255,253,249,0.5) 55%, transparent 76%)',
          opacity: meta.hazeOpacity + 0.15,
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-32 fog-layer-slow"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(244,240,232,0.6) 55%, rgba(250,247,242,0.92) 100%)',
          opacity: Math.min(0.95, meta.hazeOpacity + 0.25),
        }}
      />
    </div>
  );
}

/**
 * Realistic warm alpine 3D-perspective passenger train moving along steel rails
 * with scrolling timber sleepers, overhead catenary gantries, golden halogen
 * headlights cutting vividly through layered morning mist, and a live 4-aspect
 * railway signal gantry synchronized to simDelay / riskLevel.
 */
export function FogTrainScene({
  simDelay,
  riskLevel,
  trainLabel = 'EST9114',
  routeLabel = 'STP → BRU → FRA • DEMO VIEW',
}: {
  simDelay: number;
  riskLevel: RiskLevel;
  trainLabel?: string;
  routeLabel?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const fogMode = deriveFogModeFromDelay(simDelay);
  const meta = FOG_META[fogMode];
  const signalColor = SIGNAL_HEX[riskLevel];

  return (
    <div
      className="relative w-full h-56 sm:h-60 rounded-2xl overflow-hidden border border-[#DDD3C4] bg-[#E8DFD1] select-none shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
      role="img"
      aria-label={`Animated 3D-perspective express train moving through alpine ${meta.label.toLowerCase()} with ${riskLevel} railway signal`}
    >
      {/* Warm Alpine Dawn Mist Sky */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #D5CCBC 0%, #E7DFD2 36%, #F4EFE6 62%, #DDD2C1 100%)',
        }}
      />

      {/* Soft Morning Sun Halo behind the fog */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[16%] -translate-x-1/2 w-56 h-32 rounded-full blur-2xl pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse, rgba(255,244,218,0.85) 0%, rgba(229,161,67,0.22) 50%, transparent 76%)',
        }}
      />

      {/* Distant Alpine Ridge & Viaduct Silhouettes (Sage & Taupe) */}
      <svg
        viewBox="0 0 600 130"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-[20%] h-24 w-full pointer-events-none"
        aria-hidden="true"
      >
        {/* Far ridge */}
        <path
          d="M0 130 L0 64 Q85 28 180 62 T360 44 T540 58 L600 46 L600 130 Z"
          fill="#CFC5B4"
          opacity="0.72"
        />
        {/* Mid forested sage ridge */}
        <path
          d="M0 130 L0 80 Q110 56 225 78 T455 68 L600 84 L600 130 Z"
          fill="#A9B39B"
          opacity="0.52"
        />
        {/* Viaduct arches spanning the left hillside */}
        <g fill="#B9AE9C" opacity="0.5">
          <rect x="0" y="76" width="150" height="7" />
          <path d="M12 83 L12 130 L28 130 L28 96 Q38 83 48 96 L48 130 L64 130 L64 96 Q74 83 84 96 L84 130 L100 130 L100 96 Q110 83 120 96 L120 130 L150 130 L150 83 Z" />
        </g>
        {/* Foreground embankment slope */}
        <path
          d="M0 130 L0 98 Q180 86 300 94 Q430 100 600 88 L600 130 Z"
          fill="#969E87"
          opacity="0.34"
        />
      </svg>

      {/* CSS 3D Perspective Track Bed with Timber Sleepers */}
      <div
        className="absolute inset-x-0 bottom-0 h-[56%] overflow-hidden pointer-events-none"
        style={{ perspective: '260px', perspectiveOrigin: '50% 0%' }}
      >
        {/* Scrolling gravel ballast + walnut timber sleepers */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 bottom-[-20%] w-[150%] h-[160%] ${
            reduced ? '' : 'animate-sleeper-scroll'
          }`}
          style={{
            transform: 'translateX(-50%) rotateX(68deg)',
            transformOrigin: '50% 100%',
            animationDuration: `${meta.speedSec}s`,
            backgroundImage:
              'repeating-linear-gradient(180deg, transparent 0px, transparent 19px, rgba(70,46,31,0.52) 19px, rgba(70,46,31,0.52) 28px, transparent 28px, transparent 64px)',
            backgroundSize: '46% 64px',
            backgroundRepeat: 'repeat-y',
            backgroundPositionX: '50%',
          }}
        />

        {/* Perspective Steel Rails */}
        <svg
          viewBox="0 0 420 120"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="warmRailL" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#765B47" stopOpacity="0.45" />
              <stop offset="48%" stopColor="#5A3E2B" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#3B2619" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="warmBallast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CFC4B2" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#B8A995" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          {/* Ballast shoulder */}
          <polygon points="184,8 236,8 354,120 66,120" fill="url(#warmBallast)" />
          {/* Left & Right Main Burnished Steel Rails */}
          <line x1="196" y1="8" x2="108" y2="120" stroke="url(#warmRailL)" strokeWidth="3.2" />
          <line x1="224" y1="8" x2="312" y2="120" stroke="url(#warmRailL)" strokeWidth="3.2" />
          {/* Sunlit rail top specular */}
          <line x1="196" y1="8" x2="108" y2="120" stroke="#FFFDF9" strokeOpacity="0.5" strokeWidth="1" />
          <line x1="224" y1="8" x2="312" y2="120" stroke="#FFFDF9" strokeOpacity="0.5" strokeWidth="1" />
        </svg>

        {/* Receding Overhead Catenary Gantries */}
        {!reduced &&
          [0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="absolute left-1/2 top-[2%] w-52 h-24 border-x border-t border-[#5A3E2B]/35 rounded-t-sm"
              style={{
                animation: `catenary-pass ${meta.speedSec * 2.8}s linear infinite`,
                animationDelay: `${idx * meta.speedSec * 0.93}s`,
              }}
            />
          ))}
      </div>

      {/* Golden-Amber Dual Headlight Beams cutting through morning fog (centered safely) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 top-[46%] pointer-events-none z-10"
      >
        <div
          className={`w-full h-full ${reduced ? '' : 'animate-headlight-shimmer'}`}
          style={{ transformOrigin: '50% 10%' }}
        >
          <svg viewBox="0 0 420 120" preserveAspectRatio="xMidYMin slice" className="w-full h-full">
            <defs>
              <linearGradient id="warmBeamGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF7DC" stopOpacity={fogMode === 'DENSE' ? '0.92' : '0.72'} />
                <stop offset="38%" stopColor="#F2C063" stopOpacity={fogMode === 'DENSE' ? '0.52' : '0.32'} />
                <stop offset="100%" stopColor="#F4EFE6" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="warmLampFlare" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="38%" stopColor="#FCE09B" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#D5851F" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Left beam cone */}
            <polygon points="193,14 96,120 198,120 202,14" fill="url(#warmBeamGrad)" />
            {/* Right beam cone */}
            <polygon points="227,14 324,120 222,120 218,14" fill="url(#warmBeamGrad)" />
            {/* Center warm fog wash */}
            <polygon points="210,10 132,120 288,120" fill="url(#warmBeamGrad)" opacity="0.46" />
            {/* Lamp flares aligned to locomotive nose LEDs */}
            <circle cx="192" cy="18" r="11" fill="url(#warmLampFlare)" />
            <circle cx="228" cy="18" r="11" fill="url(#warmLampFlare)" />
          </svg>
        </div>
      </div>

      {/* 3D-Styled Approaching Alpine Express Train (Espresso / Walnut / Sage / Amber Brass) */}
      <div
        className={`relative z-20 w-full h-full flex items-center justify-center pt-1 pointer-events-none ${
          reduced ? '' : 'animate-train-glide'
        }`}
      >
        <svg
          viewBox="0 0 420 190"
          className="w-[84%] max-w-[375px] h-auto drop-shadow-[0_14px_18px_rgba(59,38,25,0.32)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="locoShell" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2E1D13" />
              <stop offset="30%" stopColor="#462E1F" />
              <stop offset="50%" stopColor="#6A4832" />
              <stop offset="70%" stopColor="#462E1F" />
              <stop offset="100%" stopColor="#2E1D13" />
            </linearGradient>
            <linearGradient id="locoCreamHood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FAF7F2" />
              <stop offset="55%" stopColor="#EAE2D5" />
              <stop offset="100%" stopColor="#C9B9A3" />
            </linearGradient>
            <linearGradient id="cabGlass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2C221C" />
              <stop offset="55%" stopColor="#4B4037" />
              <stop offset="100%" stopColor="#87A96B" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id="trailingCoach" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FAF7F2" />
              <stop offset="58%" stopColor="#E4DAC9" />
              <stop offset="100%" stopColor="#462E1F" />
            </linearGradient>
          </defs>

          {/* Perspective trailing passenger coaches with warm glowing windows */}
          <g>
            <path d="M128 70 L176 46 L176 92 L128 106 Z" fill="url(#trailingCoach)" stroke="#765B47" strokeWidth="0.9" />
            <path d="M135 76 L170 59 L170 69 L135 84 Z" fill="#FBE6B8" stroke="#5A3E2B" strokeWidth="0.7" />
            <line x1="130" y1="91" x2="174" y2="73" stroke="#6B8C52" strokeWidth="2.4" />
            <line x1="130" y1="95" x2="174" y2="78" stroke="#D5851F" strokeWidth="1.2" />
            {/* Second receding carriage */}
            <path d="M98 79 L128 70 L128 106 L98 110 Z" fill="#DFD5C5" stroke="#8C7563" strokeWidth="0.8" />
            <path d="M104 83 L123 76 L123 84 L104 90 Z" fill="#F6DFA9" opacity="0.85" />
          </g>

          {/* Roof Pantograph */}
          <g stroke="#5A3E2B" strokeWidth="1.6" fill="none">
            <path d="M196 42 L210 24 L224 42" />
            <line x1="188" y1="24" x2="232" y2="24" stroke="#3B2619" strokeWidth="2.2" />
            <line x1="210" y1="24" x2="210" y2="14" stroke="#765B47" strokeDasharray="2 2" strokeWidth="1" />
          </g>

          {/* Ground Contact Shadow */}
          <ellipse cx="210" cy="127" rx="54" ry="8" fill="#3B2619" opacity="0.34" />

          {/* Main Aerodynamic Locomotive Shell */}
          <path
            d="M174 56 Q178 36 210 36 Q242 36 246 56 L253 105 Q253 119 238 121 L182 121 Q167 119 167 105 Z"
            fill="url(#locoShell)"
            stroke="#2E1D13"
            strokeWidth="1.2"
          />

          {/* Cream Upper Nose Fairing */}
          <path
            d="M179 75 L241 75 L246 107 Q210 118 174 107 Z"
            fill="url(#locoCreamHood)"
          />

          {/* Sage Green & Amber Brass Express Livery Stripes */}
          <path d="M170 89 Q210 98 250 89" fill="none" stroke="#6B8C52" strokeWidth="3.2" />
          <path d="M172 95 Q210 103 248 95" fill="none" stroke="#D5851F" strokeWidth="1.7" />
          <path d="M174 100 Q210 108 246 100" fill="none" stroke={signalColor} strokeWidth="1.2" opacity="0.9" />

          {/* Panoramic Driver Windshield */}
          <path
            d="M181 53 Q210 45 239 53 L236 73 Q210 77 184 73 Z"
            fill="url(#cabGlass)"
            stroke="#C9B9A3"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          <line x1="194" y1="56" x2="189" y2="69" stroke="#FAF7F2" strokeOpacity="0.48" strokeWidth="2.2" />
          <line x1="205" y1="54" x2="202" y2="68" stroke="#F6E3B4" strokeOpacity="0.34" strokeWidth="1.4" />

          {/* Amber Headcode Display */}
          <rect x="191" y="40" width="38" height="8" rx="3.5" fill="#2E1D13" stroke="#D5851F" strokeOpacity="0.7" strokeWidth="0.7" />
          <text
            x="210"
            y="45.8"
            textAnchor="middle"
            fill="#F6D59A"
            fontSize="4.8"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            {trainLabel}
          </text>

          {/* Top Roof High-Beam Lamp */}
          <circle cx="210" cy="37" r="3" fill="#FFF7DC" stroke="#D5851F" strokeWidth="0.8" />

          {/* Dual Halogen Main Headlights */}
          <circle cx="187" cy="100" r="5.5" fill="#3B2619" stroke="#D5851F" strokeWidth="1.1" />
          <circle cx="187" cy="100" r="3.6" fill="#FFF9E6" />
          <circle cx="233" cy="100" r="5.5" fill="#3B2619" stroke="#D5851F" strokeWidth="1.1" />
          <circle cx="233" cy="100" r="3.6" fill="#FFF9E6" />

          {/* Front Coupler & Bogie Skirt */}
          <rect x="191" y="114" width="38" height="8.5" rx="3" fill="#3B2619" stroke="#2E1D13" strokeWidth="1" />
          <circle cx="210" cy="118.2" r="2.2" fill="#8C7563" />
          <line x1="184" y1="120" x2="179" y2="128" stroke="#462E1F" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="236" y1="120" x2="241" y2="128" stroke="#462E1F" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      </div>

      {/* Trackside Walnut Railway Signal Gantry */}
      <div className="absolute right-3 top-3 z-30 flex flex-col items-center">
        <div className="rounded-xl bg-[#3B2619]/95 border border-[#765B47]/60 px-1.5 py-1.5 flex flex-col gap-1.5 shadow-md">
          {(['RED', 'ORANGE', 'YELLOW', 'GREEN'] as RiskLevel[]).map((lvl) => {
            const active = riskLevel === lvl;
            return (
              <span
                key={lvl}
                className={`block w-2.5 h-2.5 rounded-full transition-all ${
                  active ? 'animate-signal-beacon' : 'opacity-25'
                }`}
                style={{
                  backgroundColor: SIGNAL_HEX[lvl],
                  boxShadow: active ? `0 0 10px ${SIGNAL_HEX[lvl]}` : 'none',
                }}
              />
            );
          })}
        </div>
        <div className="w-1 h-8 bg-[#462E1F]/70" />
      </div>

      {/* Layered Natural Cream/Linen Fog Banks */}
      <div
        aria-hidden="true"
        className="absolute -inset-x-10 bottom-0 h-28 fog-layer-slow pointer-events-none z-20"
        style={{
          background:
            'radial-gradient(ellipse 68% 82% at 28% 100%, rgba(255,253,249,0.88), rgba(244,240,232,0.52) 56%, transparent 82%)',
          opacity: meta.hazeOpacity,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -inset-x-10 bottom-0 h-24 fog-layer-fast pointer-events-none z-20"
        style={{
          background:
            'radial-gradient(ellipse 58% 76% at 74% 100%, rgba(250,247,242,0.84), rgba(229,221,208,0.44) 56%, transparent 80%)',
          opacity: meta.hazeOpacity,
        }}
      />

      {/* Soft Morning Mist Canvas */}
      <div className="relative z-20 w-full h-full pointer-events-none">
        <MistParticleCanvas density={meta.particles} fogMode={fogMode} />
      </div>

      {/* Visibility & Signal Telemetry Chips */}
      <div className="absolute left-3 top-3 z-30 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-semibold backdrop-blur-md shadow-sm ${meta.badgeClass}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
          {meta.label}
        </span>
      </div>

      <div className="absolute left-3 bottom-2.5 right-3 z-30 flex items-center justify-between text-[10px] font-mono text-[#3B2619]">
        <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2]/90 border border-[#DDD3C4] backdrop-blur-sm">
          {routeLabel}
        </span>
        <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2]/90 border border-[#DDD3C4] backdrop-blur-sm">
          SIGNAL: <strong style={{ color: signalColor }}>{riskLevel}</strong>
        </span>
      </div>
    </div>
  );
}
