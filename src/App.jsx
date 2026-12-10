import { useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { BASE_PATH } from '@/lib/basePath';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import ThemeProvider from './components/ThemeProvider';
import Welcome from './pages/Welcome';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Home from './pages/Home';
import EmergencyActive from './pages/EmergencyActive';
import EmergencyRespond from './pages/EmergencyRespond';
import History from './pages/History';
import Benefits from './pages/Benefits';
import BenefitDetail from './pages/BenefitDetail';
import Profile from './pages/Profile';
import Verification from './pages/Verification';
import LeaderPanel from './pages/LeaderPanel';
import RegionalAlertCreate from './pages/RegionalAlertCreate';
import RegionalAlertDetail from './pages/RegionalAlertDetail';
import RegionalAlerts from './pages/RegionalAlerts';
import Alerts from './pages/Alerts';
import AlertCreate from './pages/AlertCreate';
import AlertDetail from './pages/AlertDetail';
import Admin from './pages/Admin';
import AdminUserDetail from './pages/AdminUserDetail';
import ReportPage from './pages/ReportPage';
import Notifications from './pages/Notifications';
import SettingsPage from './pages/Settings';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import RatingPage from './pages/RatingPage';
import EditProfile from './pages/EditProfile';
import NotificationPermission from './pages/NotificationPermission';
import { nativePushSupported, registerNativePush } from '@/lib/nativePush';
import ApprovalGate from '@/components/ApprovalGate';
import PublicPage from '@/components/PublicPage';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // No aplicativo nativo, usa exclusivamente FCM/PushNotifications.
  // Não há Web Push, Service Worker ou PushManager no app.
  useEffect(() => {
    if (isLoadingPublicSettings || isLoadingAuth || authError) return;
    if (!nativePushSupported()) return;
    registerNativePush().catch(() => {});
  }, [isLoadingPublicSettings, isLoadingAuth, authError]);

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'auth_required') { navigateToLogin(); return null; }
  }

  return (
    <Routes>
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      {/* Abrem sem login: o link da Política de Privacidade vai na ficha da Google Play. */}
      <Route element={<PublicPage />}>
        <Route path="/privacidade" element={<Privacy />} />
        <Route path="/termos" element={<Terms />} />
      </Route>
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<ApprovalGate />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/emergencia/:id" element={<EmergencyActive />} />
          <Route path="/emergencia/:id/responder" element={<EmergencyRespond />} />
          <Route path="/historico" element={<History />} />
          <Route path="/beneficios" element={<Benefits />} />
          <Route path="/beneficio/:id" element={<BenefitDetail />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/verificacao" element={<Verification />} />
          <Route path="/lider" element={<LeaderPanel />} />
          <Route path="/lider/novo-alerta" element={<RegionalAlertCreate />} />
          <Route path="/alertas" element={<RegionalAlerts />} />
          <Route path="/alerta/:id" element={<RegionalAlertDetail />} />
          <Route path="/alertas-proximidade" element={<Alerts />} />
          <Route path="/alerta-proximidade/novo" element={<AlertCreate />} />
          <Route path="/alerta-proximidade/:id" element={<AlertDetail />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/usuario/:id" element={<AdminUserDetail />} />
          <Route path="/denunciar" element={<ReportPage />} />
          <Route path="/notificacoes" element={<Notifications />} />
          <Route path="/config" element={<SettingsPage />} />
          <Route path="/avaliar/:id" element={<RatingPage />} />
          <Route path="/perfil/editar" element={<EditProfile />} />
          <Route path="/notificacoes-permissao" element={<NotificationPermission />} />
        </Route>
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router basename={BASE_PATH || undefined}>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App
