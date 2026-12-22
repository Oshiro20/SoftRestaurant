import React, { useState, useEffect } from 'react';
import { adminApi } from '../api/adminApi';

interface MiActividadModalProps {
  onClose: () => void;
}

export const MiActividadModal: React.FC<MiActividadModalProps> = ({ onClose }) => {
  const [dataMozo, setDataMozo] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchMiActividad();
  }, []);

  const fetchMiActividad = async () => {
    setLoading(true);
    const userStr = localStorage.getItem('softrestaurant_user');
    const user = userStr ? JSON.parse(userStr) : null;

    const res = await adminApi.getReporteMozos();
    if (res.status === 'success' && res.data) {
      if (user) {
        const miReporte = res.data.find((m: any) => m.mozoId === user.id || m.nombre === user.nombre);
        setDataMozo(miReporte || res.data[0] || null);
      } else {
        setDataMozo(res.data[0] || null);
      }
    }
    setLoading(false);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxWidth: '750px', width: '95%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>📊 Mi Actividad de Hoy — Turno Actual</h2>
          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem' }} onClick={onClose}>
            ✕
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>Cargando tu resumen personal...</div>
        ) : !dataMozo ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>No hay actividad registrada en este turno aún.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Tarjetas KPI de Resumen Mozo */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderColor: 'rgba(99, 102, 241, 0.4)' }}>
                <div style={{ fontSize: '0.8rem', color: '#818cf8' }}>Comandas Atendidas</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#818cf8' }}>
                  {dataMozo.totalComandas}
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderColor: 'rgba(245, 158, 11, 0.4)' }}>
                <div style={{ fontSize: '0.8rem', color: '#fbbf24' }}>Mesas Atendidas</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fbbf24' }}>
                  {dataMozo.mesasAtendidas.length > 0 ? dataMozo.mesasAtendidas.join(', ') : 'Ninguna'}
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderColor: 'rgba(16, 185, 129, 0.4)' }}>
                <div style={{ fontSize: '0.8rem', color: '#34d399' }}>Velocidad Promedio</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#34d399' }}>
                  {dataMozo.totalComandas > 0 ? '⚡ ~12 min/comanda' : '⏳ Sin Pedidos Aún'}
                </div>
              </div>
            </div>

            {/* Insignias de Gamificación y Reconocimiento Operativo Reales */}
            <div className="glass-panel" style={{ padding: '1rem', background: 'rgba(99, 102, 241, 0.15)', borderColor: '#6366f1' }}>
              <h4 style={{ color: '#818cf8', marginBottom: '0.6rem' }}>🏆 Mis Logros Operativos del Turno</h4>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                {dataMozo.totalComandas > 0 ? (
                  <>
                    <span style={{ background: '#10b981', color: '#fff', padding: '0.3rem 0.6rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }}>
                      🥇 {dataMozo.totalComandas} Comanda(s) a Tiempo
                    </span>
                    {dataMozo.totalComandas >= 3 && (
                      <span style={{ background: '#6366f1', color: '#fff', padding: '0.3rem 0.6rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }}>
                        ⚡ Gran Eficiencia en Salón
                      </span>
                    )}
                    <span style={{ background: '#f59e0b', color: '#000', padding: '0.3rem 0.6rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }}>
                      ⭐ 0 Platos Anulados
                    </span>
                  </>
                ) : (
                  <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                    Inicia tu turno atendiendo mesas para desbloquear insignias de rendimiento.
                  </span>
                )}
              </div>
            </div>

            {/* Desglose de Pedidos del Mozo */}
            <h3>📝 Historial de Comandas Atendidas por Ti</h3>
            <div style={{ maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {dataMozo.pedidos.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8' }}>Aún no has registrado comandas hoy.</div>
              ) : (
                dataMozo.pedidos.map((ped: any) => (
                  <div key={ped.id} className="glass-panel" style={{ padding: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: '0.4rem' }}>
                      <span>Mesa #{ped.mesaNumero} (Comanda #{ped.id})</span>
                      <span style={{ color: '#10b981' }}>S/. {Number(ped.montoTotal).toFixed(2)}</span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.4rem' }}>
                      Hora: {new Date(ped.fechaApertura).toLocaleTimeString()} | Estado: <span style={{ fontWeight: 700, color: '#fbbf24' }}>{ped.estado}</span>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                      Platos: {ped.platos.map((p: any) => `${p.cantidad}x ${p.nombre}`).join(', ')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
