import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Bot,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Radar,
  RefreshCw,
  Route,
  Settings,
  Sliders,
  TrainFront,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import { formatRelativeAge } from './RiskBadges';
import { DemoControlDrawer } from './DemoControlDrawer';
import StatusMark from './react-bits/StatusMark';
import { isDemoMode } from '../lib/demoMode';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    logout,
    unreadCount,
    isOffline,
    simulatedOffline,
    setSimulatedOffline,
    lastSyncedAt,
    refreshAll,
    setDemoDrawerOpen,
    selectedSnapshot,
    dataMode,
    setDataMode,
    liveQuota,
    liveSyncing,
    syncLiveJourney
  } = useFogMode();

  const demoMode = isDemoMode();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/journeys/new', label: 'New Journey', icon: <PlusCircle className="w-4 h-4" /> },
    {
      to: selectedSnapshot ? `/journeys/${selectedSnapshot.journey.journeyId}` : '/dashboard',
      label: 'Live Monitor',
      icon: <Radar className="w-4 h-4" />
    },
    { to: '/risk-analysis', label: 'Risk Engine', icon: <Activity className="w-4 h-4" /> },
    { to: '/routes', label: 'Recovery Routes', icon: <Route className="w-4 h-4" /> },
    { to: '/assistant', label: 'AI Assistant', icon: <Bot className="w-4 h-4" /> },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadCount > 0 ? unreadCount : undefined
    },
    { to: '/settings', label: 'Profile & Settings', icon: <Settings className="w-4 h-4" /> }
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#EEF2F7] text-[#0E2238]">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-[#1B3A5C]/12 bg-[#F8FAFC]/90 backdrop-blur-xl">
        <div className="p-5 border-b border-[#1B3A5C]/10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1B3A5C] flex items-center justify-center shadow-md shadow-[#1B3A5C]/20">
              <TrainFront className="w-5 h-5 text-[#F8FAFC]" />
            </div>
            <div>
              <div className="font-display font-bold tracking-tight text-[#0E2238] text-base leading-none">
                FOG MODE{' '}
                <span className="bg-[#D97706] text-[#F8FAFC] px-1.5 py-0.5 rounded text-xs">
                  2.0
                </span>
              </div>
              <div className="text-[10px] font-mono text-[#1B3A5C]/65 mt-1 uppercase tracking-wider">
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
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#0D9488] text-[#F8FAFC] shadow-sm shadow-[#0D9488]/30'
                    : 'text-[#1B3A5C]/75 hover:text-[#0E2238] hover:bg-[#E6EDF6]'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span className="px-2 py-0.5 rounded-full bg-[#D97706] text-[#F8FAFC] text-[11px] font-bold">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#1B3A5C]/10 space-y-3">
          {demoMode && (
            <button
              onClick={() => setDemoDrawerOpen(true)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1B3A5C] text-[#F8FAFC] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#0E2238] transition shadow-md shadow-[#1B3A5C]/15"
            >
              <Sliders className="w-4 h-4 text-[#D97706]" />
              Demo Control Panel
            </button>
          )}

          <div className="flex items-center justify-between px-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#0E2238] truncate">
                {demoMode ? (user?.name ?? 'Guest') : 'FOG MODE'}
              </div>
              <div className="text-[11px] text-[#1B3A5C]/60 truncate">
                {demoMode ? (user?.email ?? 'demo@fogmode.ai') : 'Live connection protection'}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-[#1B3A5C]/65 hover:text-rose-700 hover:bg-[#E6EDF6]"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#1B3A5C]/10 bg-[#F8FAFC]/85 backdrop-blur-xl px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-[#E6EDF6] text-[#0E2238]"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              onClick={() => demoMode && setDataMode(dataMode === 'DEMO' ? 'LIVE_IRCTC' : 'DEMO')}
              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition ${
                dataMode === 'LIVE_IRCTC'
                  ? 'bg-[#D97706]/18 text-[#92400E] border-[#D97706]/50'
                  : 'bg-[#0D9488]/18 text-[#115E59] border-[#0D9488]/45'
              }`}
              title="Toggle between Demo Simulator and cached/live IRCTC RapidAPI telemetry"
            >
              <StatusMark
                status={isOffline ? 'pending' : 'running'}
                size={14}
                color={dataMode === 'LIVE_IRCTC' ? '#D97706' : '#0D9488'}
                doneColor="#0D9488"
              />
              {demoMode ? (dataMode === 'LIVE_IRCTC' ? 'IRCTC LIVE FEED' : 'DEMO TELEMETRY MODE') : 'LIVE TRAIN FEED'}
            </button>

            <button
              onClick={() => void syncLiveJourney()}
              disabled={isOffline || liveSyncing}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1B3A5C] hover:bg-[#0E2238] text-[#F8FAFC] text-[11px] font-mono font-semibold transition disabled:opacity-45"
              title="Manual sync protects your monthly RapidAPI call limit"
            >
              <RefreshCw className={`w-3 h-3 ${liveSyncing ? 'animate-spin' : ''}`} />
              {liveSyncing ? 'Syncing IRCTC...' : 'Sync IRCTC Now'}
              {liveQuota?.remaining !== undefined && (
                <span className="ml-1 px-1.5 py-0.2 rounded bg-[#D97706] text-[#F8FAFC] text-[10px]">
                  {liveQuota.remaining}/{liveQuota.limit ?? 10}
                </span>
              )}
            </button>

            {isOffline ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#D97706]/18 text-[#92400E] border border-[#D97706]/45">
                <WifiOff className="w-3.5 h-3.5" />
                OFFLINE FOG MODE • Cached {formatRelativeAge(lastSyncedAt)}
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#1B3A5C]/70 font-mono">
                <Wifi className="w-3.5 h-3.5 text-[#0F766E]" />
                Synced {formatRelativeAge(lastSyncedAt)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {demoMode && (
            <button
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                simulatedOffline
                  ? 'bg-[#D97706]/20 border-[#D97706]/45 text-[#92400E]'
                  : 'bg-[#EEF2F7] border-[#1B3A5C]/15 text-[#0E2238] hover:bg-[#DCE6F2]'
              }`}
            >
              {simulatedOffline ? 'Go Online & Sync' : 'Simulate Offline'}
            </button>
            )}
            <button
              onClick={refreshAll}
              disabled={isOffline}
              className="p-2 rounded-lg bg-[#EEF2F7] border border-[#1B3A5C]/15 text-[#0E2238] hover:bg-[#DCE6F2] disabled:opacity-40"
              title="Refresh Live Telemetry"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            {demoMode && (
              <button
                onClick={() => setDemoDrawerOpen(true)}
                className="lg:hidden px-3 py-1.5 rounded-lg bg-[#D97706] text-[#F8FAFC] text-xs font-bold flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5" /> Demo
              </button>
            )}
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-[#1B3A5C]/10 bg-[#F8FAFC] p-3 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-[#0E2238] hover:bg-[#E6EDF6]"
              >
                <span className="flex items-center gap-2">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 rounded-full bg-[#D97706] text-[#F8FAFC] text-xs font-bold">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {demoMode && <DemoControlDrawer />}
    </div>
  );
}
