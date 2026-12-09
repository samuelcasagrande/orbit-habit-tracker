import React from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OrbitProvider, useOrbit } from './context/OrbitContext';
import { LoginScreen } from './screens/LoginScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { NewHabitScreen } from './screens/NewHabitScreen';
import { StoreScreen } from './screens/StoreScreen';
import { VouchersScreen } from './screens/VouchersScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { CLAY_ASSETS } from './assets/clay';

const FullscreenLoader: React.FC = () => (
  <div className="min-h-dvh bg-surface gemini-top-glow flex flex-col items-center justify-center gap-gutter-md">
    <div className="h-16 w-16 rounded-xl bg-surface-container border border-intelecto/30 p-1 animate-pulse">
      <img src={CLAY_ASSETS.orbitEmblem} alt="Orbit" className="h-full w-full rounded-lg object-cover" />
    </div>
    <span className="font-label text-label-sm text-on-surface-variant">Orbit</span>
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactElement; allowIncompleteOnboarding?: boolean }> = ({
  children,
  allowIncompleteOnboarding = false,
}) => {
  const { isCloudMode, session, loading } = useAuth();
  const { profile, isHydratingCloud } = useOrbit();
  const location = useLocation();

  if (!isCloudMode) {
    return children;
  }

  if (loading || (session && isHydratingCloud)) {
    return <FullscreenLoader />;
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowIncompleteOnboarding && profile.onboardingCompleted === false) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginScreen />} />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute allowIncompleteOnboarding>
            <OnboardingScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <HomeScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/novo-habito"
        element={
          <ProtectedRoute>
            <NewHabitScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/editar-habito/:habitId"
        element={
          <ProtectedRoute>
            <NewHabitScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/loja"
        element={
          <ProtectedRoute>
            <StoreScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vales"
        element={
          <ProtectedRoute>
            <VouchersScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/perfil"
        element={
          <ProtectedRoute>
            <ProfileScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/configuracoes"
        element={
          <ProtectedRoute>
            <SettingsScreen />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <OrbitProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </OrbitProvider>
    </AuthProvider>
  );
};

export default App;
