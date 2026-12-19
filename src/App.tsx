import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FogModeProvider, useFogMode } from './context/FogModeContext';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { PageSkeleton } from './components/fog/Skeleton';

// Secondary pages load on demand so the landing/checker bundle stays light.
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const JourneyBuilderPage = lazy(() =>
  import('./pages/JourneyBuilderPage').then((m) => ({ default: m.JourneyBuilderPage }))
);
const JourneyDetailPage = lazy(() =>
  import('./pages/JourneyDetailPage').then((m) => ({ default: m.JourneyDetailPage }))
);
const RiskAnalysisPage = lazy(() =>
  import('./pages/RiskAnalysisPage').then((m) => ({ default: m.RiskAnalysisPage }))
);
const RoutesPage = lazy(() =>
  import('./pages/RoutesPage').then((m) => ({ default: m.RoutesPage }))
);
const AssistantPage = lazy(() =>
  import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const LoginPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage }))
);

function PageFallback() {
  return <PageSkeleton />;
}

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { user } = useFogMode();
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <FogModeProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedShell>
                <DashboardPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/journeys/new"
            element={
              <ProtectedShell>
                <JourneyBuilderPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/journeys/:id"
            element={
              <ProtectedShell>
                <JourneyDetailPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/risk-analysis"
            element={
              <ProtectedShell>
                <RiskAnalysisPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/routes"
            element={
              <ProtectedShell>
                <RoutesPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/assistant"
            element={
              <ProtectedShell>
                <AssistantPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedShell>
                <NotificationsPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedShell>
                <SettingsPage />
              </ProtectedShell>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </FogModeProvider>
  );
}
