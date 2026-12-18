import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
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
import { formatRelativeAge } from './RiskBadge';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const {
    unreadCount,
    isDemoMode,
    isOffline,
    simulatedOffline,
    setSimulatedOffline,
    lastSyncedAt,
    refreshAll,
    loadingData,
    setDemoDrawerOpen,
    selectedSnapshot,
  } = useFogMode();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    <div className="min-h-screen flex bg-[#050914] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-800/80 bg-[#070D1B]/95 backdrop-blur-xl">
        <div className="p-5 border-b border-slate-800/80">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <ShieldCheck className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="font-display font-bold tracking-tight text-white text-base leading-none">
                FOG MODE <span className="text-cyan-400">2.0</span>
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-1 uppercase tracking-wider">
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
                    ? 'bg-gradient-to-r from-blue-600/25 to-cyan-500/15 text-cyan-200 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600/30 to-cyan-600/20 border border-cyan-500/35 text-cyan-200 text-xs font-semibold flex items-center justify-center gap-2 hover:from-indigo-600/40 hover:to-cyan-600/30 transition"
          >
            <Sliders className="w-4 h-4" />
            Demo Control Panel
          </button>

          <div className="flex items-center justify-between px-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-200 truncate">{user?.name}</div>
              <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Telemetry Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070D1B]/85 backdrop-blur-xl px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-slate-800/70 text-slate-200"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                isDemoMode
                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {isDemoMode ? 'DEMO TELEMETRY MODE' : 'LIVE RAIL API'}
            </span>

            {isOffline ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/35">
                <WifiOff className="w-3.5 h-3.5" />
                OFFLINE FOG MODE • Cached {formatRelativeAge(lastSyncedAt ?? undefined)}
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                Synced {formatRelativeAge(lastSyncedAt ?? undefined)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                simulatedOffline
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
              }`}
              title="Test Offline Fog Mode caching and reconnect sync"
            >
              {simulatedOffline ? 'Go Online & Sync' : 'Simulate Offline'}
            </button>

            <button
              onClick={() => void refreshAll()}
              disabled={loadingData || isOffline}
              className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white disabled:opacity-40"
              title="Refresh Live Telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setDemoDrawerOpen(true)}
              className="lg:hidden px-2.5 py-1.5 rounded-lg bg-cyan-600/20 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" /> Demo
            </button>
          </div>
        </header>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-800 bg-[#0A1120] p-3 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-xs">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded-lg text-sm text-rose-300 hover:bg-slate-800 flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <DemoControlDrawer />
    </div>
  );
}
