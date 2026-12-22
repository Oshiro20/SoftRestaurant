import React, { useState, useEffect } from 'react';
import { MesaModel } from '../api/mesasApi';
import { pedidosApi, PlatoModel } from '../api/pedidosApi';
import { cocinaApi } from '../api/cocinaApi';
import { apiRequest } from '../api/apiClient';

interface TomarPedidoModalProps {
  mesa: MesaModel | null;
  onClose: () => void;
  onPedidoConfirmado: () => void;
}

interface ItemCarrito {
  plato: PlatoModel;
  cantidad: number;
  observaciones: string;
}

export const TomarPedidoModal: React.FC<TomarPedidoModalProps> = ({
  mesa,
  onClose,
  onPedidoConfirmado
}) => {
  const [platos, setPlatos] = useState<PlatoModel[]>([]);
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [loadingPlatos, setLoadingPlatos] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('TODOS');
  const [busqueda, setBusqueda] = useState<string>('');

  const [pedidoExistente, setPedidoExistente] = useState<any | null>(null);
  const [clienteNombre, setClienteNombre] = useState<string>('');
  const [clienteTelefono, setClienteTelefono] = useState<string>('');

  useEffect(() => {
    if (mesa) {
      fetchPlatos();
      fetchPedidoExistente();
    }
  }, [mesa]);

  const fetchPedidoExistente = async () => {
    if (!mesa) return;
    try {
      const res = await pedidosApi.getPedidoActivoPorMesa(mesa.id);
      if (res.status === 'success' && res.data) {
        setPedidoExistente(res.data);
        if (res.data.clienteNombre) setClienteNombre(res.data.clienteNombre);
      }
    } catch {
      // Ignorar si no hay pedido previo
    }
  };

  const fetchPlatos = async () => {
    setLoadingPlatos(true);
    const res = await apiRequest<PlatoModel[]>('/platos');
    if (res.status === 'success' && res.data) {
      setPlatos(res.data);
    } else {
      setPlatos([
        { id: 1, nombre: 'Lomo Saltado Criollo', precio: 38.0, categoria: 'FONDOS', disponible: true, estacion: 'cocina_caliente' },
        { id: 2, nombre: 'Ceviche Mixto Tradicional', precio: 42.0, categoria: 'ENTRADAS', disponible: true, estacion: 'cocina_fria' },
        { id: 3, nombre: 'Jarra Chicha Morada (1L)', precio: 15.0, categoria: 'BEBIDAS', disponible: true, estacion: 'bar' }
      ]);
    }
    setLoadingPlatos(false);
  };

  if (!mesa) return null;

  const handleAgregarAlCarrito = (plato: PlatoModel) => {
    if (!plato.disponible) return;

    setCarrito((prev) => {
      const existe = prev.find((item) => item.plato.id === plato.id);
      if (existe) {
        return prev.map((item) =>
          item.plato.id === plato.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [...prev, { plato, cantidad: 1, observaciones: '' }];
    });
  };

  const handleModificarCantidad = (platoId: number, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.plato.id === platoId) {
            const nuevaCantidad = item.cantidad + delta;
            return nuevaCantidad > 0 ? { ...item, cantidad: nuevaCantidad } : null;
          }
          return item;
        })
        .filter(Boolean) as ItemCarrito[]
    );
  };

  const handleObservacionChange = (platoId: number, obs: string) => {
    setCarrito((prev) =>
      prev.map((item) => (item.plato.id === platoId ? { ...item, observaciones: obs } : item))
    );
  };

  const handleAddObsTag = (platoId: number, tag: string) => {
    setCarrito((prev) =>
      prev.map((item) => {
        if (item.plato.id === platoId) {
          const obsActual = item.observaciones ? item.observaciones + ', ' + tag : tag;
          return { ...item, observaciones: obsActual };
        }
        return item;
      })
    );
  };

  const handleAnularDetalle = async (detalleId: number) => {
    if (!window.confirm('¿Deseas anular este plato de la comanda?')) return;
    try {
      await pedidosApi.anularDetalle(detalleId, 'Anulado por mozo antes de servirse');
      setSuccessMessage('✅ Plato anulado correctamente');
      fetchPedidoExistente();
    } catch {
      setError('No se pudo anular el plato');
    }
  };

  const totalCalculado = carrito.reduce(
    (sum, item) => sum + item.plato.precio * item.cantidad,
    0
  );

  const totalExistente = pedidoExistente && pedidoExistente.detalles
    ? pedidoExistente.detalles
        .filter((d: any) => d.estado !== 'CANCELADO')
        .reduce((sum: number, d: any) => sum + Number(d.plato ? d.plato.precio : 0) * d.cantidad, 0)
    : 0;

  const totalGeneral = totalExistente + totalCalculado;

  const handleEnviarACocina = async () => {
    if (carrito.length === 0) return;
    setSubmitting(true);
    setError(null);

    try {
      let pedidoId: number;

      if (pedidoExistente) {
        pedidoId = pedidoExistente.id;
        // Si la mesa ya tiene pedido activo, solo agregamos cada nuevo plato
        for (const item of carrito) {
          await pedidosApi.agregarPlato(pedidoId, item.plato.id, item.cantidad, item.observaciones);
        }
        // Solo llamamos confirmarPedido si el estado era BORRADOR
        if (pedidoExistente.estado === 'BORRADOR') {
          await pedidosApi.confirmarPedido(pedidoId);
        }
      } else {
        // Crear nuevo pedido
        const resPedido = await pedidosApi.crearPedido(mesa.id, 'MOZO', clienteNombre || undefined, clienteTelefono || undefined);
        if (resPedido.status !== 'success' || !resPedido.data) {
          throw new Error(resPedido.message || 'Error al crear pedido');
        }
        pedidoId = resPedido.data.id;

        for (const item of carrito) {
          await pedidosApi.agregarPlato(pedidoId, item.plato.id, item.cantidad, item.observaciones);
        }
        await pedidosApi.confirmarPedido(pedidoId);
      }

      setSuccessMessage(`✅ ¡Comanda enviada con éxito a Cocina KDS (${(mesa as any).numeroTexto || `Mesa ${mesa.numero}`})!`);
      setTimeout(() => {
        onPedidoConfirmado();
        onClose();
      }, 2500);
    } catch (err: any) {
      setError(err.message || 'Error al enviar comanda');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxWidth: '850px', width: '95%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem' }}>📝 Tomar Pedido - {(mesa as any).numeroTexto || `Mesa ${mesa.numero}`}</h2>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Capacidad: {mesa.capacidad} personas</div>
          </div>
          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem' }} onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Campo para registrar Nombre del Cliente */}
        {!pedidoExistente && (
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', background: 'rgba(255,255,255,0.03)', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.2rem' }}>👤 Nombre del Cliente (Opcional):</label>
              <input
                type="text"
                placeholder="Ej. Familia Rodríguez / Sr. Pérez"
                className="form-input"
                style={{ width: '100%', padding: '0.35rem 0.6rem', fontSize: '0.85rem' }}
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
              />
            </div>
            <div style={{ width: '160px' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.2rem' }}>📞 Teléfono / Ref:</label>
              <input
                type="text"
                placeholder="Ej. 987654321"
                className="form-input"
                style={{ width: '100%', padding: '0.35rem 0.6rem', fontSize: '0.85rem' }}
                value={clienteTelefono}
                onChange={(e) => setClienteTelefono(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && (
          <div style={{ padding: '0.75rem', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', borderRadius: '8px', color: '#f87171', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        {successMessage && (
          <div style={{ padding: '0.85rem', background: 'rgba(16, 185, 129, 0.25)', border: '1px solid #10b981', borderRadius: '8px', color: '#34d399', fontWeight: 700, textAlign: 'center', marginBottom: '1rem' }}>
            {successMessage}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem', maxHeight: '68vh', overflowY: 'auto' }}>
          {/* Menu de Platos */}
          <div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ color: '#94a3b8', fontSize: '0.95rem' }}>Catálogo de Platos</h3>
                <input
                  type="text"
                  placeholder="🔍 Buscar plato..."
                  className="form-input"
                  style={{ width: '160px', padding: '0.3rem 0.6rem', fontSize: '0.85rem' }}
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>

              {/* Pestañas Horizontales de Categorías */}
              <div style={{ display: 'flex', gap: '0.35rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
                {['TODOS', 'ENTRADAS', 'FONDOS', 'BEBIDAS', 'POSTRES'].map((cat) => (
                  <button
                    key={cat}
                    className={`btn ${categoriaFiltro === cat ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                    onClick={() => setCategoriaFiltro(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {loadingPlatos ? (
              <div>Cargando menú...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {platos
                  .filter((p) => {
                    const matchCat = categoriaFiltro === 'TODOS' || p.categoria === categoriaFiltro;
                    const matchSearch = p.nombre.toLowerCase().includes(busqueda.toLowerCase());
                    return matchCat && matchSearch;
                  })
                  .map((plato) => (
                  <div
                    key={plato.id}
                    className="glass-panel"
                    style={{
                      padding: '0.75rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      opacity: plato.disponible ? 1 : 0.5,
                      cursor: plato.disponible ? 'pointer' : 'not-allowed'
                    }}
                    onClick={() => handleAgregarAlCarrito(plato)}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700 }}>{plato.nombre}</div>
                      <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                        S/. {Number(plato.precio).toFixed(2)} | <span style={{ color: 'var(--primary)' }}>{plato.categoria}</span>
                      </div>
                    </div>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                      disabled={!plato.disponible}
                    >
                      + Agregar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Carrito de Comanda */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Lista de Platos ya Registrados previamente */}
            {pedidoExistente && pedidoExistente.detalles && pedidoExistente.detalles.length > 0 && (
              <div style={{ marginBottom: '1rem', background: 'rgba(0,0,0,0.25)', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <h4 style={{ color: '#818cf8', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                  📜 Platos ya Pedidos (En Producción / Servidos):
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: '130px', overflowY: 'auto' }}>
                  {pedidoExistente.detalles.map((det: any) => (
                    <div key={det.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#cbd5e1' }}>
                      <span>{det.cantidad}x {det.plato ? det.plato.nombre : `Plato #${det.platoId}`}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: det.estado === 'LISTO' ? '#10b981' : det.estado === 'PREPARANDO' ? '#818cf8' : det.estado === 'CANCELADO' ? '#ef4444' : '#fbbf24' }}>
                          {det.estado}
                        </span>
                        {det.estado === 'EN_COLA' && (
                          <button
                            type="button"
                            title="Anular este plato"
                            style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#f87171', borderRadius: '4px', padding: '0.1rem 0.3rem', fontSize: '0.65rem', cursor: 'pointer' }}
                            onClick={() => handleAnularDetalle(det.id)}
                          >
                            🗑️ Anular
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <h3 style={{ marginBottom: '0.75rem', color: '#94a3b8', fontSize: '0.95rem' }}>
              {pedidoExistente ? '➕ Nuevos Platos por Agregar (Adición)' : 'Comanda de Mesa'}
            </h3>

            {carrito.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', border: '1px dashed var(--border-glass)', borderRadius: '8px' }}>
                Selecciona platos del menú para armar la comanda.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
                {carrito.map((item) => (
                  <div key={item.plato.id} className="glass-panel" style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                      <span>{item.plato.nombre}</span>
                      <span>S/. {(item.plato.precio * item.cantidad).toFixed(2)}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                      <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => handleModificarCantidad(item.plato.id, -1)}>-</button>
                      <span style={{ fontWeight: 700 }}>{item.cantidad}</span>
                      <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => handleModificarCantidad(item.plato.id, 1)}>+</button>

                      <input
                        type="text"
                        placeholder="Obs: ej. Sin sal, bien cocido"
                        value={item.observaciones}
                        onChange={(e) => handleObservacionChange(item.plato.id, e.target.value)}
                        style={{ flex: 1, padding: '0.4rem', borderRadius: '4px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.8rem' }}
                      />
                    </div>

                    {/* Tags Rápidos de Observaciones */}
                    <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                      {['Sin sal', 'Sin cebolla', 'Bien cocido', 'Llevar'].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: '#cbd5e1', borderRadius: '12px', padding: '0.1rem 0.4rem', fontSize: '0.65rem', cursor: 'pointer' }}
                          onClick={() => handleAddObsTag(item.plato.id, tag)}
                        >
                          + {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-glass)' }}>
              {/* Botones de Operaciones Mozo (Marcha Fondos / Prioridad) */}
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ flex: 1, padding: '0.35rem', fontSize: '0.78rem', borderColor: '#f59e0b', color: '#fbbf24', opacity: (!pedidoExistente && carrito.length === 0) ? 0.4 : 1 }}
                  disabled={!pedidoExistente && carrito.length === 0}
                  onClick={async () => {
                    try {
                      const mesaTxt = (mesa as any).numeroTexto || `Mesa ${mesa.numero}`;
                      await cocinaApi.marchaComanda(mesa.id, mesaTxt);
                      setSuccessMessage(`🔥 Señal de Marcha Fondos enviada a Cocina para ${mesaTxt}`);
                    } catch {
                      setError('No se pudo enviar señal de marcha');
                    }
                  }}
                >
                  🔥 Marchar Fondos
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ flex: 1, padding: '0.35rem', fontSize: '0.78rem', borderColor: '#ef4444', color: '#f87171', opacity: (!pedidoExistente && carrito.length === 0) ? 0.4 : 1 }}
                  disabled={!pedidoExistente && carrito.length === 0}
                  onClick={async () => {
                    try {
                      const mesaTxt = (mesa as any).numeroTexto || `Mesa ${mesa.numero}`;
                      await cocinaApi.solicitarPrioridad(mesa.id, mesaTxt);
                      setSuccessMessage(`⚡ Alerta de Prioridad Alta enviada a Cocina para ${mesaTxt}`);
                    } catch {
                      setError('No se pudo solicitar prioridad');
                    }
                  }}
                >
                  ⚡ Prioridad Alta
                </button>
              </div>

              {/* Desglose de Totales */}
              {totalExistente > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.2rem' }}>
                  <span>Subtotal Anterior:</span>
                  <span>S/. {totalExistente.toFixed(2)}</span>
                </div>
              )}
              {totalCalculado > 0 && totalExistente > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#a5b4fc', marginBottom: '0.2rem' }}>
                  <span>Nuevos platos (Adición):</span>
                  <span>S/. {totalCalculado.toFixed(2)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.75rem' }}>
                <span>Total Comanda:</span>
                <span style={{ color: '#10b981' }}>S/. {totalGeneral.toFixed(2)}</span>
              </div>

              {carrito.length === 0 && (
                <div style={{ textAlign: 'center', fontSize: '0.72rem', color: '#64748b', marginBottom: '0.4rem' }}>
                  ℹ️ Agrega al menos un plato del menú para poder enviar a Cocina
                </div>
              )}

              <button
                className="btn btn-success"
                style={{ width: '100%', height: '50px', fontSize: '1rem' }}
                disabled={carrito.length === 0 || submitting}
                onClick={handleEnviarACocina}
              >
                {submitting ? 'Enviando a Cocina...' : '🚀 Confirmar y Enviar a Cocina KDS'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
