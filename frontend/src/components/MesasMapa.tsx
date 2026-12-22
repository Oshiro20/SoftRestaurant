import React, { useState, useEffect } from 'react';
import { MesaModel } from '../api/mesasApi';
import { pedidosApi } from '../api/pedidosApi';
import { adminApi } from '../api/adminApi';
import { useSocket } from '../hooks/useSocket';
import { cocinaApi } from '../api/cocinaApi';
import { MiActividadModal } from './MiActividadModal';

interface MesasMapaProps {
  mesas: MesaModel[];
  loading: boolean;
  error: string | null;
  onSelectMesa: (mesa: MesaModel) => void;
  onRefresh: () => void;
}

export const MesasMapa: React.FC<MesasMapaProps> = ({ mesas, loading, error, onSelectMesa, onRefresh }) => {
  const [mesasConPlatosListos, setMesasConPlatosListos] = useState<Record<number, boolean>>({});
  const [showMiActividad, setShowMiActividad] = useState<boolean>(false);

  // Modal Juntar Mesas
  const [modalJuntar, setModalJuntar] = useState<boolean>(false);
  const [mesaPrincipalId, setMesaPrincipalId] = useState<string>('');
  const [mesaSecundariaId, setMesaSecundariaId] = useState<string>('');
  const [juntarError, setJuntarError] = useState<string | null>(null);

  // Modal Mover Mesa
  const [modalMover, setModalMover] = useState<boolean>(false);
  const [mesaOrigenId, setMesaOrigenId] = useState<string>('');
  const [mesaDestinoId, setMesaDestinoId] = useState<string>('');
  const [moverError, setMoverError] = useState<string | null>(null);

  const { subscribeEvent } = useSocket();

  // Usuario autenticado y rol
  const userStr = localStorage.getItem('softrestaurant_user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAdminOrCashier = user && (user.rol === 'ADMINISTRADOR' || user.rol === 'CAJERO' || user.rol === 'ADMIN');

  useEffect(() => {
    // Polling fallback cada 15 segundos para asegurar datos actualizados
    const interval = setInterval(() => {
      onRefresh();
    }, 15000);

    const unsubListo = subscribeEvent('plato:listo', (data: any) => {
      if (data && data.mesaNumero) {
        setMesasConPlatosListos((prev) => ({ ...prev, [data.mesaNumero]: true }));
      }
    });

    const unsubEntregado = subscribeEvent('mesa:platos_entregados', (data: any) => {
      if (data && data.mesaId) {
        const targetMesa = mesas.find((m) => m.id === data.mesaId);
        if (targetMesa) {
          setMesasConPlatosListos((prev) => {
            const next = { ...prev };
            delete next[targetMesa.numero];
            return next;
          });
        }
      }
    });

    return () => {
      clearInterval(interval);
      unsubListo();
      unsubEntregado();
    };
  }, [mesas, subscribeEvent, onRefresh]);

  const handleEntregarPlatosDirecto = async (e: React.MouseEvent, mesaId: number, mesaNumero: number) => {
    e.stopPropagation();
    try {
      await cocinaApi.entregarPlatosDeMesa(mesaId);
      setMesasConPlatosListos((prev) => {
        const next = { ...prev };
        delete next[mesaNumero];
        return next;
      });
      onRefresh();
    } catch {
      // Handled silently
    }
  };

  const [mesasUnidasMap, setMesasUnidasMap] = useState<Record<number, number>>({});

  const handleConfirmJuntarMesas = async (e: React.FormEvent) => {
    e.preventDefault();
    setJuntarError(null);

    const m1 = parseInt(mesaPrincipalId, 10);
    const m2 = parseInt(mesaSecundariaId, 10);

    if (!m1 || !m2 || m1 === m2) {
      setJuntarError('Selecciona dos mesas válidas distintas');
      return;
    }

    const mesa1Obj = mesas.find((m) => m.id === m1);
    const mesa2Obj = mesas.find((m) => m.id === m2);

    try {
      const res = await pedidosApi.juntarMesas(m1, m2);
      if (res.status === 'success') {
        if (mesa1Obj && mesa2Obj) {
          setMesasUnidasMap((prev) => ({
            ...prev,
            [mesa1Obj.numero]: mesa2Obj.numero,
            [mesa2Obj.numero]: mesa1Obj.numero
          }));
        }
        setModalJuntar(false);
        onRefresh();
      } else {
        setJuntarError(res.message || 'No se pudieron unir las mesas');
      }
    } catch (err: any) {
      setJuntarError(err.message || 'Error al unir mesas');
    }
  };

  const handleConfirmMoverMesa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMoverError(null);

    const mOrigen = parseInt(mesaOrigenId, 10);
    const mDestino = parseInt(mesaDestinoId, 10);

    if (!mOrigen || !mDestino || mOrigen === mDestino) {
      setMoverError('Selecciona una mesa de origen y una mesa libre de destino');
      return;
    }

    try {
      const res = await pedidosApi.moverMesa(mOrigen, mDestino);
      if (res.status === 'success') {
        setModalMover(false);
        onRefresh();
      } else {
        setMoverError(res.message || 'No se pudo mover la mesa');
      }
    } catch (err: any) {
      setMoverError(err.message || 'Error al mover mesa');
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>Cargando mapa visual del salón...</div>;
  }

  if (error) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', maxWidth: '500px', margin: '2rem auto' }}>
        <h3 style={{ color: '#f87171', marginBottom: '1rem' }}>⚠️ Conexión con el Servidor Fallida</h3>
        <p style={{ color: '#94a3b8', marginBottom: '1.5rem', fontSize: '0.95rem' }}>{error}</p>
        <button className="btn btn-primary" onClick={onRefresh}>
          🔄 Intentar Reconectar
        </button>
      </div>
    );
  }

  const getGlowClass = (estado: string) => {
    switch (estado) {
      case 'LIBRE': return 'mesa-glow-libre';
      case 'PRE_OCUPADA': return 'mesa-glow-pre_ocupada';
      case 'OCUPADA': return 'mesa-glow-ocupada';
      case 'PENDIENTE_PAGO': return 'mesa-glow-pendiente_pago';
      default: return '';
    }
  };

  const getStatusText = (estado: string) => {
    switch (estado) {
      case 'LIBRE': return 'LIBRE';
      case 'PRE_OCUPADA': return 'RESERVADA / QR';
      case 'OCUPADA': return 'EN ATENCIÓN';
      case 'PENDIENTE_PAGO': return 'POR COBRAR';
      default: return estado;
    }
  };

  const totalMesas = mesas.length;
  const libresCount = mesas.filter((m) => m.estado === 'LIBRE').length;
  const ocupadasCount = mesas.filter((m) => m.estado === 'OCUPADA').length;
  const pendientePagoCount = mesas.filter((m) => m.estado === 'PENDIENTE_PAGO').length;
  const capacidadTotal = mesas.reduce((sum, m) => sum + m.capacidad, 0);

  return (
    <div>
      {/* Resumen KPI de ocupación del salón */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Mesas</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{totalMesas}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
          <div style={{ fontSize: '0.8rem', color: '#34d399' }}>Libres</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#34d399' }}>{libresCount}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderColor: 'rgba(239, 68, 68, 0.3)' }}>
          <div style={{ fontSize: '0.8rem', color: '#f87171' }}>En Atención</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f87171' }}>{ocupadasCount}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderColor: 'rgba(168, 85, 247, 0.3)' }}>
          <div style={{ fontSize: '0.8rem', color: '#c084fc' }}>Por Cobrar</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#c084fc' }}>{pendientePagoCount}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Aforo Total</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{capacidadTotal} <span style={{ fontSize: '0.8rem', fontWeight: 400 }}>sillas</span></div>
        </div>
      </div>

      <div className="section-title" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>🪑</span> Salón Principal (Mapa Figurativo de Mesas)
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          {/* Botones de gestión exclusiva para Administradores / Cajeros */}
          {isAdminOrCashier && (
            <>
              <button
                className="btn btn-outline"
                style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem', borderColor: '#ef4444', color: '#f87171' }}
                onClick={async () => {
                  if (window.confirm('¿Liberar TODAS las mesas y cancelar pedidos activos en salón?')) {
                    await adminApi.liberarTodasLasMesas();
                    setMesasUnidasMap({});
                    onRefresh();
                  }
                }}
              >
                🧹 Liberar Mesas
              </button>

              <button
                className="btn btn-outline"
                style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem', borderColor: '#818cf8', color: '#a5b4fc' }}
                onClick={async () => {
                  if (window.confirm('⚠️ ¿Reiniciar todo el sistema desde cero (Limpiar pruebas)?')) {
                    await adminApi.resetDemoData();
                    setMesasUnidasMap({});
                    onRefresh();
                  }
                }}
              >
                🔄 Reiniciar Demo
              </button>
            </>
          )}

          {/* Botón Mover Mesa */}
          <button
            className="btn btn-outline"
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem', borderColor: '#6366f1', color: '#818cf8' }}
            onClick={() => {
              setModalMover(true);
              setMoverError(null);
            }}
          >
            🚚 Mover Mesa
          </button>

          <button
            className="btn btn-outline"
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem', borderColor: '#f59e0b', color: '#fbbf24' }}
            onClick={() => {
              setModalJuntar(true);
              setJuntarError(null);
            }}
          >
            🔗 Juntar Mesas
          </button>

          <button
            className="btn btn-primary"
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}
            onClick={() => setShowMiActividad(true)}
          >
            📊 Mi Actividad (Turno Hoy)
          </button>

          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#34d399' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }}></span> Libre
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#fbbf24' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b' }}></span> Reservada
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f87171' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }}></span> Ocupada
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#c084fc' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#a855f7' }}></span> Pendiente Pago
            </span>
          </div>
        </div>
      </div>

      {showMiActividad && <MiActividadModal onClose={() => setShowMiActividad(false)} />}

      <div className="figurative-mesas-grid">
        {mesas.map((mesa) => {
          const isSquare = mesa.capacidad > 4;
          const tienePlatosListos = mesasConPlatosListos[mesa.numero];
          const esMesaUnida = Boolean(mesasUnidasMap[mesa.numero]);
          const mesaUnidaCon = mesasUnidasMap[mesa.numero];

          const numeroTexto = esMesaUnida
            ? `Mesas ${Math.min(mesa.numero, mesaUnidaCon)} + ${Math.max(mesa.numero, mesaUnidaCon)} (Unidas)`
            : `Mesa ${mesa.numero}`;

          return (
            <div
              key={mesa.id}
              className="figurative-mesa-container"
              onClick={() => onSelectMesa({ ...mesa, numeroTexto } as any)}
              style={{ position: 'relative' }}
            >
              <div
                className={`mesa-table-top ${isSquare ? 'square' : ''} ${getGlowClass(mesa.estado)}`}
                style={esMesaUnida ? { border: '2px solid #f59e0b', boxShadow: '0 0 18px rgba(245, 158, 11, 0.8)' } : undefined}
              >
                {/* Visual Chair Indicators */}
                <div className="chair-icon chair-top">🪑</div>
                <div className="chair-icon chair-bottom">🪑</div>
                {mesa.capacidad >= 4 && <div className="chair-icon chair-left">🪑</div>}
                {mesa.capacidad >= 4 && <div className="chair-icon chair-right">🪑</div>}

                {/* Table Content */}
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>
                  {mesa.capacidad} Pers.
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, margin: '0.2rem 0' }}>
                  {mesa.numero}
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {getStatusText(mesa.estado)}
                </div>

                {mesasUnidasMap[mesa.numero] && (
                  <div style={{
                    marginTop: '0.2rem',
                    background: '#f59e0b',
                    color: '#000',
                    padding: '0.1rem 0.35rem',
                    borderRadius: '4px',
                    fontSize: '0.65rem',
                    fontWeight: 800
                  }}>
                    🔗 UNIDA A MESA #{mesasUnidasMap[mesa.numero]}
                  </div>
                )}

                {/* Badge de Platos Listos para servir */}
                {tienePlatosListos && (
                  <div style={{
                    marginTop: '0.3rem',
                    background: '#10b981',
                    color: '#fff',
                    padding: '0.15rem 0.4rem',
                    borderRadius: '6px',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    animation: 'pulse 1.5s infinite',
                    boxShadow: '0 0 10px rgba(16, 185, 129, 0.8)'
                  }}>
                    🛎️ LISTO PARA SERVIR
                  </div>
                )}
              </div>

              {/* Botón de Servir Directo si hay platos listos */}
              {tienePlatosListos && (
                <button
                  onClick={(e) => handleEntregarPlatosDirecto(e, mesa.id, mesa.numero)}
                  style={{
                    position: 'absolute',
                    bottom: '-12px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 10,
                    background: '#34d399',
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '0.2rem 0.6rem',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 4px 12px rgba(52, 211, 153, 0.5)'
                  }}
                >
                  ✅ Marcar Entregados
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Juntar / Unir Mesas para Grupos Grandes */}
      {modalJuntar && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>🔗 Juntar / Unir Mesas para Grupos</h3>
              <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => setModalJuntar(false)}>✕</button>
            </div>

            {juntarError && (
              <div style={{ padding: '0.6rem', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#f87171', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                {juntarError}
              </div>
            )}

            <form onSubmit={handleConfirmJuntarMesas} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem' }}>Mesa Principal (Donde se registrará la comanda):</label>
                <select
                  className="form-input"
                  style={{ width: '100%' }}
                  value={mesaPrincipalId}
                  onChange={(e) => setMesaPrincipalId(e.target.value)}
                >
                  <option value="">-- Seleccionar Mesa Principal --</option>
                  {mesas.map((m) => (
                    <option key={m.id} value={m.id}>Mesa #{m.numero} ({m.estado === 'OCUPADA' ? 'En Atención' : m.estado})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem' }}>Mesa Secundaria a Unir:</label>
                <select
                  className="form-input"
                  style={{ width: '100%' }}
                  value={mesaSecundariaId}
                  onChange={(e) => setMesaSecundariaId(e.target.value)}
                >
                  <option value="">-- Seleccionar Mesa Secundaria --</option>
                  {mesas.filter((m) => m.id.toString() !== mesaPrincipalId).map((m) => (
                    <option key={m.id} value={m.id}>Mesa #{m.numero} ({m.estado})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModalJuntar(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>🔗 Unir Mesas</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Mover / Cambiar de Mesa a Cliente */}
      {modalMover && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>🚚 Mover / Cambiar Mesa a Cliente</h3>
              <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => setModalMover(false)}>✕</button>
            </div>

            {moverError && (
              <div style={{ padding: '0.6rem', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#f87171', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                {moverError}
              </div>
            )}

            <form onSubmit={handleConfirmMoverMesa} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem' }}>Mesa Origen (Mesa actualmente en atención):</label>
                <select
                  className="form-input"
                  style={{ width: '100%' }}
                  value={mesaOrigenId}
                  onChange={(e) => setMesaOrigenId(e.target.value)}
                >
                  <option value="">-- Seleccionar Mesa de Origen --</option>
                  {mesas.filter((m) => m.estado === 'OCUPADA' || m.estado === 'PENDIENTE_PAGO').map((m) => (
                    <option key={m.id} value={m.id}>Mesa #{m.numero} ({m.estado})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem' }}>Mesa Destino Libre:</label>
                <select
                  className="form-input"
                  style={{ width: '100%' }}
                  value={mesaDestinoId}
                  onChange={(e) => setMesaDestinoId(e.target.value)}
                >
                  <option value="">-- Seleccionar Mesa Destino Libre --</option>
                  {mesas.filter((m) => m.estado === 'LIBRE').map((m) => (
                    <option key={m.id} value={m.id}>Mesa #{m.numero} (Capacidad: {m.capacidad} pers.)</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModalMover(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>🚚 Mover Atención</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
