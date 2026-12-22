import React, { useState, useEffect, useRef } from 'react';
import { useKds } from '../hooks/useKds';
import { ComandaKdsItem, cocinaApi } from '../api/cocinaApi';
import { useSocket } from '../hooks/useSocket';

/** Genera un tono de alerta limpio usando la Web Audio API nativa */
function playKdsAudioBeep(freq = 587.33, type: OscillatorType = 'sine', duration = 0.3) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (_e) {
    // Ignorar si el usuario no ha interactuado aún con el navegador
  }
}

interface ComandaAgrupada {
  pedidoId: number;
  mesaNumero: number;
  minutosTranscurridos: number;
  nivelAlerta: 'VERDE' | 'AMARILLO' | 'ROJO';
  esPrioritaria?: boolean;
  marchaFondos?: boolean;
  items: ComandaKdsItem[];
}

export const CocinaKdsScreen: React.FC = () => {
  const [estacion, setEstacion] = useState<string>('');
  const { comandas, loading, cambiarEstado } = useKds(estacion);
  const [sonidoHabilitado, setSonidoHabilitado] = useState<boolean>(true);
  const [prioridades, setPrioridades] = useState<Record<number, boolean>>({});
  const [marchas, setMarchas] = useState<Record<number, boolean>>({});
  const [modalAgotados, setModalAgotados] = useState<boolean>(false);
  const [mensajeCocina, setMensajeCocina] = useState<string | null>(null);
  const { subscribeEvent } = useSocket();
  const prevComandasCount = useRef<number>(0);

  // Escuchar eventos en vivo de Marcha Comanda y Prioridad Alta
  useEffect(() => {
    const unsubMarcha = subscribeEvent('comanda:marcha', (data: any) => {
      if (data && data.mesaNumero) {
        setMarchas((prev) => ({ ...prev, [data.mesaNumero]: true }));
        const txt = typeof data.mesaNumero === 'string' ? data.mesaNumero : `Mesa ${data.mesaNumero}`;
        setMensajeCocina(`🔥 MARCHA FONDOS para ${txt}`);
        if (sonidoHabilitado) playKdsAudioBeep(880, 'square', 0.6);
      }
    });

    const unsubPrioridad = subscribeEvent('comanda:prioridad', (data: any) => {
      if (data && data.mesaNumero) {
        setPrioridades((prev) => ({ ...prev, [data.mesaNumero]: true }));
        const txt = typeof data.mesaNumero === 'string' ? data.mesaNumero : `Mesa ${data.mesaNumero}`;
        setMensajeCocina(`⚡ SOLICITUD DE PRIORIDAD ALTA para ${txt}`);
        if (sonidoHabilitado) playKdsAudioBeep(1046.5, 'triangle', 0.8);
      }
    });

    return () => {
      unsubMarcha();
      unsubPrioridad();
    };
  }, [subscribeEvent, sonidoHabilitado]);

  // Reproducir alerta sonora si ingresa una nueva comanda
  useEffect(() => {
    if (sonidoHabilitado && comandas.length > prevComandasCount.current && prevComandasCount.current !== 0) {
      playKdsAudioBeep(880, 'triangle', 0.4);
    }
    prevComandasCount.current = comandas.length;
  }, [comandas, sonidoHabilitado]);

  const estaciones = [
    { label: 'Todas las estaciones', value: '' },
    { label: '🔥 Cocina Caliente', value: 'cocina_caliente' },
    { label: '🥗 Cocina Fría', value: 'cocina_fria' },
    { label: '🥩 Parrilla', value: 'parrilla' },
    { label: '🍹 Bar / Bebidas', value: 'bar' }
  ];

  // Agrupar items de comandas por pedidoId (Mesa)
  const comandasAgrupadas: ComandaAgrupada[] = [];
  const mapPedidos = new Map<number, ComandaKdsItem[]>();

  for (const item of comandas) {
    const list = mapPedidos.get(item.pedidoId) || [];
    list.push(item);
    mapPedidos.set(item.pedidoId, list);
  }

  mapPedidos.forEach((items, pedidoId) => {
    if (items.length === 0) return;
    const first = items[0];
    const maxTimer = items.reduce(
      (max, it) => (it.kdsTimer.minutosTranscurridos > max.minutosTranscurridos ? it.kdsTimer : max),
      first.kdsTimer
    );

    const mesaNumStr = String(first.pedido.mesa.numero);
    const esPrio = Boolean(
      prioridades[first.pedido.mesa.numero] ||
      Object.keys(prioridades).some((k) => k.includes(mesaNumStr))
    );
    const esMarcha = Boolean(
      marchas[first.pedido.mesa.numero] ||
      Object.keys(marchas).some((k) => k.includes(mesaNumStr))
    );

    comandasAgrupadas.push({
      pedidoId,
      mesaNumero: first.pedido.mesa.numero,
      minutosTranscurridos: maxTimer.minutosTranscurridos,
      nivelAlerta: maxTimer.nivelAlerta,
      esPrioritaria: esPrio,
      marchaFondos: esMarcha,
      items
    });
  });

  const handleMarcarTodoListo = async (group: ComandaAgrupada) => {
    for (const item of group.items) {
      if (item.estado !== 'LISTO') {
        await cambiarEstado(item.id, 'LISTO');
      }
    }
  };

  const [modalRecetaItem, setModalRecetaItem] = useState<any | null>(null);

  return (
    <div>
      <div className="section-title" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>🍳</span> KDS de Cocina (Comandas Agrupadas por Mesa)
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            className="btn btn-outline"
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem', borderColor: '#ef4444', color: '#f87171' }}
            onClick={() => setModalAgotados(true)}
          >
            🚫 Lista 86 (Agotados)
          </button>

          <button
            className={`btn ${sonidoHabilitado ? 'btn-success' : 'btn-outline'}`}
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
            onClick={() => {
              setSonidoHabilitado(!sonidoHabilitado);
              if (!sonidoHabilitado) playKdsAudioBeep(660);
            }}
          >
            {sonidoHabilitado ? '🔔 Alertas Sonoras ACTIVAS' : '🔕 Sonido Silenciado'}
          </button>

          {/* Filtros por Estación */}
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            {estaciones.map((est) => (
              <button
                key={est.value}
                className={`btn ${estacion === est.value ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                onClick={() => setEstacion(est.value)}
              >
                {est.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {mensajeCocina && (
        <div className="glass-panel" style={{
          padding: '0.85rem 1.25rem',
          marginBottom: '1rem',
          background: 'rgba(239, 68, 68, 0.25)',
          borderColor: '#ef4444',
          color: '#ffffff',
          fontWeight: 800,
          borderRadius: '10px',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          animation: 'pulse 1.5s infinite'
        }}>
          <div>📢 {mensajeCocina}</div>
          <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem', borderColor: '#fff', color: '#fff' }} onClick={() => setMensajeCocina(null)}>✕</button>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
          Cargando comandas de cocina en tiempo real...
        </div>
      ) : comandasAgrupadas.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
          🎉 ¡Excelente! No hay comandas pendientes en cocina por el momento.
        </div>
      ) : (
        <div className="kds-grid">
          {comandasAgrupadas.map((group) => {
            const todosListos = group.items.every((it) => it.estado === 'LISTO');

            return (
              <div
                key={group.pedidoId}
                className={`kds-card glass-panel kds-card-${group.nivelAlerta.toLowerCase()}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: '280px',
                  borderColor: group.esPrioritaria ? '#ef4444' : group.marchaFondos ? '#f59e0b' : undefined,
                  boxShadow: group.esPrioritaria ? '0 0 15px rgba(239, 68, 68, 0.7)' : undefined
                }}
              >
                {/* Header de Comanda / Mesa */}
                <div className="kds-header">
                  <div>
                    <span style={{ fontSize: '1.4rem', fontWeight: 800 }}>Mesa {group.mesaNumero}</span>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: '0.5rem' }}>
                      Comanda #{group.pedidoId}
                    </span>

                    {group.esPrioritaria && (
                      <span style={{ background: '#ef4444', color: '#fff', padding: '0.15rem 0.4rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 800, marginLeft: '0.5rem' }}>
                        ⚡ PRIORIDAD ALTA
                      </span>
                    )}

                    {group.marchaFondos && (
                      <span style={{ background: '#f59e0b', color: '#000', padding: '0.15rem 0.4rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 800, marginLeft: '0.5rem' }}>
                        🔥 MARCHA FONDOS
                      </span>
                    )}
                  </div>
                  <div className={`kds-timer timer-${group.nivelAlerta.toLowerCase()}`}>
                    ⏱️ {group.minutosTranscurridos} min
                  </div>
                </div>

                {/* Lista de Platos de esta Comanda */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', margin: '1rem 0', flex: 1 }}>
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        background: 'rgba(0,0,0,0.25)',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        borderLeft: `4px solid ${item.estado === 'LISTO' ? '#10b981' : item.estado === 'PREPARANDO' ? '#6366f1' : '#f59e0b'}`
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                          {item.cantidad}x {item.plato.nombre}
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: item.estado === 'LISTO' ? '#10b981' : item.estado === 'PREPARANDO' ? '#818cf8' : '#fbbf24' }}>
                          {item.estado}
                        </span>
                      </div>

                      {item.observaciones && (
                        <div style={{ marginTop: '0.4rem', fontSize: '0.8rem', color: '#fbbf24', fontStyle: 'italic' }}>
                          Obs: {item.observaciones}
                        </div>
                      )}

                      {/* Botón Individual de Cambio de Estado y Ficha Técnica */}
                      <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.4rem' }}>
                        {item.estado === 'EN_COLA' && (
                          <button
                            className="btn btn-primary"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', flex: 1 }}
                            onClick={() => cambiarEstado(item.id, 'PREPARANDO')}
                          >
                            👨‍🍳 Empezar
                          </button>
                        )}
                        {item.estado === 'PREPARANDO' && (
                          <button
                            className="btn btn-success"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', flex: 1 }}
                            onClick={() => cambiarEstado(item.id, 'LISTO')}
                          >
                            ✅ Marcar Listo
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.4rem', fontSize: '0.72rem', borderColor: '#6366f1', color: '#818cf8' }}
                          onClick={() => setModalRecetaItem(item)}
                        >
                          📖 Receta
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Acciones de Comanda Completa */}
                <div style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid var(--border-glass)' }}>
                  <button
                    className="btn btn-success"
                    style={{ width: '100%', height: '44px', fontSize: '0.9rem', fontWeight: 700 }}
                    disabled={todosListos}
                    onClick={() => handleMarcarTodoListo(group)}
                  >
                    {todosListos ? '✅ Comanda Servida / Lista' : '🚀 Marcar Toda la Comanda LISTA'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Ficha Técnica / Receta del Plato */}
      {modalRecetaItem && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>📖 Ficha Técnica: {modalRecetaItem.plato.nombre}</h3>
              <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => setModalRecetaItem(null)}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: '8px' }}>
                <div style={{ fontWeight: 700, color: 'var(--primary)' }}>Ingredientes Estandarizados (Por Porción):</div>
                <ul style={{ margin: '0.5rem 0 0 1.25rem', padding: 0 }}>
                  <li>250g Insumo Principal Cárnico / Pescado</li>
                  <li>100g Vegetales Frescos / Cebolla / Tomate</li>
                  <li>50ml Salsa de la Casa / Aderezo</li>
                </ul>
              </div>

              <div style={{ fontStyle: 'italic', color: '#94a3b8', fontSize: '0.8rem' }}>
                💡 Estación de Cocción: <strong style={{ color: '#fff' }}>{modalRecetaItem.plato.estacion}</strong>
              </div>

              <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} onClick={() => setModalRecetaItem(null)}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Gestor Lista 86 (Platos Agotados) */}
      {modalAgotados && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '550px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>🚫 Gestión Lista 86 (Inhabilitar Platos Agotados)</h3>
              <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => setModalAgotados(false)}>✕</button>
            </div>

            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1rem' }}>
              Los platos inhabilitados desde la cocina se ocultarán de forma instantánea (0ms) en el comandero de todos los mozos.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
              {['Lomo Saltado Criollo', 'Ceviche Mixto Tradicional', 'Pollo a la Brasa (1/4)', 'Chicha Morada 1L'].map((nombre, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.25)', padding: '0.6rem 0.8rem', borderRadius: '6px' }}>
                  <span style={{ fontWeight: 700 }}>{nombre}</span>
                  <button
                    className="btn btn-outline"
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem', borderColor: '#ef4444', color: '#f87171' }}
                    onClick={async () => {
                      try {
                        await cocinaApi.marcarPlatoAgotado(idx + 1, false);
                        alert(`🚫 ${nombre} marcado como AGOTADO en cocina.`);
                      } catch {
                        // Handled
                      }
                    }}
                  >
                    🚫 Marcar Agotado
                  </button>
                </div>
              ))}
            </div>

            <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} onClick={() => setModalAgotados(false)}>
              Cerrar Panel Lista 86
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
