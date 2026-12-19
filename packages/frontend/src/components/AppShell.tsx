import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { RiskLevel } from '@fogmode/shared';
import {
  Activity,
  Bell,
  Bot,
  Compass,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sliders,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFogMode } from '../context/FogModeContext';
import { DemoControlDrawer } from './DemoControlDrawer';
import {
  FogAmbientLayer,
  HolographicAlertToasts,
  RailwaySignalLamp,
  VoiceAlertToggle,
  useVoiceAlerts,
} from './RailwaySignalAlert';
import { formatRelativeAge } from './RiskBadge';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const {
    journeys,
    notifications,
    unreadCount,
    isDemoMode,
    isOffline,
    simulatedOffline,
    setSimulatedOffline,
    lastSyncedAt,
    refreshAll,
    loadingData,
    setDemoDrawerOpen,
    demoDrawerOpen,
    selectedSnapshot,
  } = useFogMode();
  const voice = useVoiceAlerts();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const riskRank: Record<RiskLevel, number> = { GREEN: 0, YELLOW: 1, ORANGE: 2, RED: 3 };
  const highestRisk: RiskLevel = journeys.reduce<RiskLevel>(
    (worst, j) =>
      riskRank[j.journey.overallRiskLevel] > riskRank[worst]
        ? j.journey.overallRiskLevel
        : worst,
    'GREEN'
  );

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/journeys/new', label: 'New Journey', icon: <PlusCircle className="w-4 h-4" /> },
    {
      to: selectedSnapshot ? `/journeys/${selectedSnapshot.journey.journeyId}` : '/dashboard',
      label: 'Live Monitor',
      icon: <Compass className="w-4 h-4" />,
    },
    { to: '/risk-analysis', label: 'Risk Engine', icon: <Activity className="w-4 h-4" /> },
    { to: '/routes', label: 'Recovery Routes', icon: <GitBranch className="w-4 h-4" /> },
    { to: '/assistant', label: 'AI Assistant', icon: <Bot className="w-4 h-4" /> },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { to: '/settings', label: 'Profile & Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-[#3B2619] relative">
      <FogAmbientLayer highestRisk={highestRisk} />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-[#DDD3C4] bg-[#F4F0E8]/95 backdrop-blur-xl relative z-10">
        <div className="p-5 border-b border-[#DDD3C4]">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#462E1F] to-[#6B8C52] flex items-center justify-center shadow-md shadow-[#3B2619]/15">
              <ShieldCheck className="w-5 h-5 text-[#FAF7F2]" />
            </div>
            <div>
              <div className="font-display font-bold tracking-tight text-[#3B2619] text-base leading-none">
                FOG MODE <span className="text-[#D5851F]">2.0</span>
              </div>
              <div className="text-[10px] font-mono text-[#765B47] mt-1 uppercase tracking-wider">
                Rail Recovery AI
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#462E1F] text-[#FAF7F2] shadow-sm shadow-[#3B2619]/20'
                    : 'text-[#5A3E2B] hover:text-[#3B2619] hover:bg-[#EAE2D5]/75'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span className="px-2 py-0.5 rounded-full bg-[#B83B3B] text-[#FFFDF9] text-[11px] font-bold">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#DDD3C4] space-y-3">
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="w-full px-3 py-2.5 rounded-xl bg-[#FBF0DD] border border-[#D5851F]/45 text-[#9B5A0E] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#F6E4C5] transition"
          >
            <Sliders className="w-4 h-4" />
            Demo Control Panel
          </button>

          <div className="flex items-center justify-between px-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#3B2619] truncate">{user?.name}</div>
              <div className="text-[11px] text-[#765B47] truncate">{user?.email}</div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-[#765B47] hover:text-[#B83B3B] hover:bg-[#EAE2D5]"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Telemetry Bar */}
        <header className="sticky top-0 z-30 border-b border-[#DDD3C4] bg-[#FAF7F2]/90 backdrop-blur-xl px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-[#EAE2D5] text-[#3B2619]"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border font-semibold ${
                isDemoMode
                  ? 'bg-[#FBF0DD] text-[#9B5A0E] border-[#D5851F]/40'
                  : 'bg-[#EBF2E4] text-[#465F33] border-[#6B8C52]/40'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {isDemoMode ? 'DEMO TELEMETRY MODE' : 'LIVE RAIL API'}
            </span>

            {journeys.length > 0 && (
              <span className="hidden md:inline-flex items-center">
                <RailwaySignalLamp level={highestRisk} label={highestRisk} />
              </span>
            )}

            {isOffline ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#FBF0DD] text-[#9B5A0E] border border-[#D5851F]/40 font-semibold">
                <WifiOff className="w-3.5 h-3.5" />
                OFFLINE FOG MODE • Cached {formatRelativeAge(lastSyncedAt ?? undefined)}
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#765B47] font-mono">
                <Wifi className="w-3.5 h-3.5 text-[#6B8C52]" />
                Synced {formatRelativeAge(lastSyncedAt ?? undefined)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <VoiceAlertToggle
              enabled={voice.enabled}
              supported={voice.supported}
              onToggle={voice.toggle}
            />

            <button
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                simulatedOffline
                  ? 'bg-[#FBF0DD] border-[#D5851F]/50 text-[#9B5A0E]'
                  : 'bg-[#FFFDF9] border-[#DDD3C4] text-[#5A3E2B] hover:border-[#CFC3B1] hover:text-[#3B2619]'
              }`}
              title="Test Offline Fog Mode caching and reconnect sync"
            >
              {simulatedOffline ? 'Go Online & Sync' : 'Simulate Offline'}
            </button>

            <button
              onClick={() => void refreshAll()}
              disabled={loadingData || isOffline}
              className="p-2 rounded-lg bg-[#FFFDF9] border border-[#DDD3C4] text-[#5A3E2B] hover:text-[#3B2619] hover:border-[#CFC3B1] disabled:opacity-40"
              title="Refresh Live Telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setDemoDrawerOpen(true)}
              className="lg:hidden px-2.5 py-1.5 rounded-lg bg-[#FBF0DD] border border-[#D5851F]/45 text-[#9B5A0E] text-xs font-semibold flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" /> Demo
            </button>
          </div>
        </header>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-[#DDD3C4] bg-[#F4F0E8] p-3 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[#3B2619] hover:bg-[#EAE2D5]"
              >
                <span className="flex items-center gap-2">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 rounded-full bg-[#B83B3B] text-[#FFFDF9] text-xs font-bold">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#B83B3B] hover:bg-[#EAE2D5] flex items-center gap-2 font-medium"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <DemoControlDrawer />
      <HolographicAlertToasts
        notifications={notifications}
        voiceEnabled={voice.enabled}
        onSpeak={(text) => void voice.announce(text)}
        avoidRightDrawer={demoDrawerOpen}
      />
    </div>
  );
}
