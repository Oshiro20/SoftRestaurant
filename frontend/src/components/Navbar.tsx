import React from 'react';
import { UserSession } from '../api/authApi';

interface NavbarProps {
  user: UserSession | null;
  onLogout: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isConnected?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  onLogout,
  activeTab,
  setActiveTab,
  isConnected = true
}) => {
  const isMozo = user?.rol === 'MOZO';
  const isCocinero = user?.rol === 'COCINERO';
  const isCajero = user?.rol === 'CAJERO';
  const isAdmin = user?.rol === 'ADMIN';

  return (
    <header className="header-nav">
      {/* Zona 1: Logo con indicador de conexión */}
      <div className="brand-title">
        <span>🍽️</span> 
        SoftRestaurant
        <span 
          style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: isConnected ? '#10b981' : '#ef4444',
            display: 'inline-block',
            marginLeft: '0.4rem',
            boxShadow: isConnected ? '0 0 8px #10b981' : '0 0 8px #ef4444'
          }}
          title={isConnected ? 'Conectado al Servidor' : 'Sin Conexión con el Servidor'}
        ></span>
      </div>

      {/* Zona 2: Tabs de Navegación por Módulo (RBAC) */}
      {user && (
        <nav style={{ display: 'flex', gap: '0.5rem' }}>
          {(isMozo || isAdmin) && (
            <button
              className={`btn ${activeTab === 'salon' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('salon')}
            >
              🪑 Salón / Mesas
            </button>
          )}

          {(isCocinero || isAdmin) && (
            <button
              className={`btn ${activeTab === 'kds' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('kds')}
            >
              🍳 Cocina (KDS)
            </button>
          )}

          {(isCajero || isAdmin) && (
            <button
              className={`btn ${activeTab === 'caja' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('caja')}
            >
              💰 Caja / Cobros
            </button>
          )}

          {isAdmin && (
            <button
              className={`btn ${activeTab === 'inventario' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('inventario')}
            >
              ⚙️ Admin & Inventario
            </button>
          )}
        </nav>
      )}

      {/* Zona 3: Badge del Usuario */}
      <div>
        {user ? (
          <div className="user-badge">
            <span className="badge-role">{user.rol}</span>
            <span style={{ fontWeight: 600 }}>{user.nombre}</span>
            <button
              className="btn btn-outline"
              style={{ 
                padding: '0.25rem 0.65rem', 
                fontSize: '0.85rem',
                minHeight: 'auto',
                marginLeft: '0.5rem'
              }}
              onClick={onLogout}
            >
              Salir
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
};
