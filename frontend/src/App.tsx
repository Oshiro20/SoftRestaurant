import { useState, useEffect, useCallback } from 'react';
import './styles/global.css';
import { useAuth } from './hooks/useAuth';
import { useMesas } from './hooks/useMesas';
import { Navbar } from './components/Navbar';
import { LoginPortal } from './components/LoginPortal';
import { MesasMapa } from './components/MesasMapa';
import { CocinaKdsScreen } from './components/CocinaKdsScreen';
import { CajaScreen } from './components/CajaScreen';
import { AdminDashboardScreen } from './components/AdminDashboardScreen';
import { TomarPedidoModal } from './components/TomarPedidoModal';
import { NotificacionesMozo } from './components/NotificacionesMozo';
import { MesaModel } from './api/mesasApi';

const STORAGE_ACTIVE_TAB_KEY = 'softrestaurant_active_tab';

/** Retorna la tab por defecto según el rol, o la última usada si coincide con el rol */
function getDefaultTabForRole(rol: string, savedTab: string | null): string {
  const allowedTabs: Record<string, string[]> = {
    MOZO: ['salon'],
    COCINERO: ['kds'],
    CAJERO: ['caja'],
    ADMIN: ['salon', 'kds', 'caja', 'inventario']
  };

  const allowed = allowedTabs[rol] ?? ['salon'];

  if (savedTab && allowed.includes(savedTab)) {
    return savedTab; // Restaurar la última tab usada si el rol la permite
  }

  return allowed[0]; // Default según rol
}

export default function App() {
  const { user, authStatus, isLoading, error: authError, loginWithPin, loginWithEmail, logout } = useAuth();
  const { mesas, loading: loadingMesas, error: errorMesas, refreshMesas } = useMesas();

  const [activeTab, setActiveTab] = useState<string>(() => {
    // Inicializar tab desde localStorage para evitar parpadeo al recargar
    return localStorage.getItem(STORAGE_ACTIVE_TAB_KEY) ?? 'salon';
  });
  const [selectedMesa, setSelectedMesa] = useState<MesaModel | null>(null);

  // Cuando el usuario esté disponible, sincronizar la tab al rol y refrescar mesas
  useEffect(() => {
    if (user) {
      const savedTab = localStorage.getItem(STORAGE_ACTIVE_TAB_KEY);
      const correctTab = getDefaultTabForRole(user.rol, savedTab);
      setActiveTab(correctTab);
      refreshMesas();
    }
  }, [user?.id, user?.rol, refreshMesas]);

  // Persistir la tab activa en localStorage al cambiar
  const handleSetActiveTab = useCallback((tab: string) => {
    setActiveTab(tab);
    localStorage.setItem(STORAGE_ACTIVE_TAB_KEY, tab);
  }, []);

  const handleSelectMesa = (mesa: MesaModel) => {
    setSelectedMesa(mesa);
  };

  // --- PANTALLA DE CARGA INICIAL (Validando sesión con el servidor) ---
  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1.5rem',
        background: 'var(--bg-dark)'
      }}>
        <div className="brand-title" style={{ fontSize: '2.5rem', justifyContent: 'center' }}>
          🍽️ SoftRestaurant
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: '50%',
            border: '3px solid rgba(99, 102, 241, 0.2)',
            borderTopColor: 'var(--primary)',
            animation: 'spin 0.8s linear infinite'
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
            Verificando sesión...
          </p>
        </div>
      </div>
    );
  }

  // --- PORTAL DE LOGIN (Sin sesión activa) ---
  if (authStatus === 'unauthenticated' || !user) {
    return (
      <LoginPortal
        onLoginPin={loginWithPin}
        onLoginEmail={loginWithEmail}
        error={authError}
      />
    );
  }

  const isConnected = !errorMesas;

  // --- APLICACIÓN PRINCIPAL (Sesión válida y verificada) ---
  return (
    <div className="app-layout">
      <NotificacionesMozo />
      <Navbar
        user={user}
        onLogout={logout}
        activeTab={activeTab}
        setActiveTab={handleSetActiveTab}
        isConnected={isConnected}
      />

      <main className="main-container">
        {activeTab === 'salon' && (
          <MesasMapa
            mesas={mesas}
            loading={loadingMesas}
            error={errorMesas}
            onSelectMesa={handleSelectMesa}
            onRefresh={refreshMesas}
          />
        )}

        {activeTab === 'kds' && <CocinaKdsScreen />}

        {activeTab === 'caja' && <CajaScreen />}

        {activeTab === 'inventario' && <AdminDashboardScreen />}
      </main>

      <TomarPedidoModal
        mesa={selectedMesa}
        onClose={() => setSelectedMesa(null)}
        onPedidoConfirmado={() => {
          refreshMesas();
          setSelectedMesa(null);
        }}
      />
    </div>
  );
}
