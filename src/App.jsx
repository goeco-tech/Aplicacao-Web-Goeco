import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';

import AppLayout from '@/components/layout/AppLayout';
import Home from '@/pages/Home';
import Community from '@/pages/Community';
import Gamification from '@/pages/Gamification';
import Marketplace from '@/pages/Marketplace';
import ProductDetail from '@/pages/ProductDetail';
import MapPage from '@/pages/MapPage';
import Messages from '@/pages/Messages';
import ConectarLixeira from '@/pages/ConectarLixeira';
import Profile from '@/pages/Profile';
import Notifications from '@/pages/Notifications';
import PublicProfile from '@/pages/PublicProfile';
import EcoAssistant from '@/pages/EcoAssistant';
import ImpactDashboard from '@/pages/ImpactDashboard';
import ChatBot from '@/components/ChatBot';
import Login from '@/pages/Login';
import Admin from '@/pages/Admin';
import Descarte from '@/pages/Descarte';
import ConfirmarDescarte from '@/pages/ConfirmarDescarte';
import SimuladorLixeira from '@/pages/SimuladorLixeira';

// Liga o tema Aurora (src/aurora.css) em toda rota menos /login, que mantém o
// visual original. A classe vai no <html> porque os portais do Radix (menus,
// diálogos, toasts) são renderizados fora da árvore do layout.
const ThemeScope = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const ativo = pathname !== '/login';
    document.documentElement.classList.toggle('eco-app', ativo);
    return () => document.documentElement.classList.remove('eco-app');
  }, [pathname]);
  return null;
};

const AuthenticatedApp = () => {
  const { isLoadingAuth, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <span className="text-white font-space font-bold text-sm">GO</span>
          </div>
          <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Guarda o destino (ex.: /conectar#<token do QR da lixeira>) para voltar a ele depois
    // do login: quem escaneia o QR da lixeira sem estar logado não pode se perder.
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}${location.hash}` }} />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/comunidade" element={<Community />} />
        <Route path="/gamificacao" element={<Gamification />} />
        <Route path="/negociacao" element={<Marketplace />} />
        <Route path="/negociacao/:id" element={<ProductDetail />} />
        <Route path="/mapa" element={<MapPage />} />
        <Route path="/descarte" element={<Descarte />} />
        <Route path="/confirmar" element={<ConfirmarDescarte />} />
        <Route path="/lixeira" element={<SimuladorLixeira />} />
        <Route path="/conectar" element={<ConectarLixeira />} />
        <Route path="/mensagens" element={<Messages />} />
        <Route path="/qrcode" element={<ConectarLixeira />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="/notificacoes" element={<Notifications />} />
        <Route path="/usuario" element={<PublicProfile />} />
        <Route path="/assistente" element={<EcoAssistant />} />
        <Route path="/impacto" element={<ImpactDashboard />} />
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ThemeScope />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/*" element={<AuthenticatedApp />} />
          </Routes>
          <ChatBot />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
