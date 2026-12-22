import React, { useState, useEffect, useCallback } from 'react';
import { cajaApi } from '../api/cajaApi';

export const CajaScreen: React.FC = () => {
  const [montoApertura, setMontoApertura] = useState<string>('100');
  const [turnoAbierto, setTurnoAbierto] = useState<boolean>(false);
  const [validandoTurno, setValidandoTurno] = useState<boolean>(true);
  const [pedidosActivos, setPedidosActivos] = useState<any[]>([]);
  const [loadingPedidos, setLoadingPedidos] = useState<boolean>(false);
  const [selectedPedido, setSelectedPedido] = useState<any | null>(null);

  const [metodo, setMetodo] = useState<string>('EFECTIVO');
  const [montoEntregado, setMontoEntregado] = useState<string>('');
  const [vueltoCalculado, setVueltoCalculado] = useState<number | null>(null);
  const [montoCierre, setMontoCierre] = useState<string>('');
  const [resultadoArqueo, setResultadoArqueo] = useState<any | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const fetchPedidosActivos = async () => {
    if (!turnoAbierto) return;
    setLoadingPedidos(true);
    try {
      const res = await cajaApi.getPedidosActivos();
      if (res.status === 'success' && res.data) {
        setPedidosActivos(res.data);
      }
    } catch (err) {
      console.error('Error fetching active orders:', err);
    } finally {
      setLoadingPedidos(false);
    }
  };


  // Al montar: consultar al servidor si el usuario ya cuenta con un turno de caja activo en la BD
  useEffect(() => {
    const validarTurnoActivo = async () => {
      setValidandoTurno(true);
      try {
        const resTurno = await cajaApi.getTurnoActivo();
        if (resTurno.status === 'success' && resTurno.data) {
          setTurnoAbierto(true);
          localStorage.setItem('softrestaurant_caja_abierta', 'true');
          const resPedidos = await cajaApi.getPedidosActivos();
          if (resPedidos.status === 'success' && resPedidos.data) {
            setPedidosActivos(resPedidos.data);
          }
        } else {
          const savedTurno = localStorage.getItem('softrestaurant_caja_abierta');
          if (savedTurno === 'true') {
            setTurnoAbierto(true);
            fetchPedidosActivos();
          }
        }
      } catch {
        const savedTurno = localStorage.getItem('softrestaurant_caja_abierta');
        if (savedTurno === 'true') {
          setTurnoAbierto(true);
        }
      } finally {
        setValidandoTurno(false);
      }
    };

    validarTurnoActivo();
  }, []);

  useEffect(() => {
    if (turnoAbierto) {
      const interval = setInterval(fetchPedidosActivos, 8000);
      return () => clearInterval(interval);
    }
  }, [turnoAbierto]);

  const handleAbrirCaja = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    try {
      const res = await cajaApi.abrirTurno(parseFloat(montoApertura));
      if (res.status === 'success') {
        setTurnoAbierto(true);
        localStorage.setItem('softrestaurant_caja_abierta', 'true');
        setMensaje('✅ Turno de caja abierto exitosamente con S/. ' + montoApertura);
        fetchPedidosActivos();
      } else {
        if (res.message?.includes('ya cuenta con un turno')) {
          setTurnoAbierto(true);
          localStorage.setItem('softrestaurant_caja_abierta', 'true');
          setMensaje('✅ Turno de caja recuperado exitosamente.');
          fetchPedidosActivos();
        } else {
          setMensaje('❌ ' + (res.message || 'Error al abrir turno'));
        }
      }
    } catch (err: any) {
      setMensaje('❌ Error de conexión al abrir turno');
    }
  };

  const handleSelectPedido = (pedido: any) => {
    setSelectedPedido(pedido);
    setVueltoCalculado(null);
    // Auto-completar monto entregado con el total
    const total = calcularTotal(pedido);
    setMontoEntregado(total.toFixed(2));
  };

  const calcularTotal = (pedido: any): number => {
    if (!pedido || !pedido.detalles) return 0;
    return pedido.detalles.reduce((sum: number, det: any) => {
      return sum + Number(det.plato.precio) * det.cantidad;
    }, 0);
  };

  const handleMontoEntregadoChange = (val: string) => {
    setMontoEntregado(val);
    if (!selectedPedido) return;
    const total = calcularTotal(selectedPedido);
    const entregado = parseFloat(val);
    if (!isNaN(entregado) && entregado >= total && metodo === 'EFECTIVO') {
      setVueltoCalculado(entregado - total);
    } else {
      setVueltoCalculado(null);
    }
  };

  const handleProcesarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPedido) return;

    setMensaje(null);
    setVueltoCalculado(null);

    const total = calcularTotal(selectedPedido);
    const entregado = parseFloat(montoEntregado);

    if (metodo === 'EFECTIVO' && (isNaN(entregado) || entregado < total)) {
      setMensaje('⚠️ El monto entregado debe ser igual o mayor al total del pedido.');
      return;
    }

    try {
      const res = await cajaApi.procesarPago(
        selectedPedido.id,
        metodo,
        metodo === 'EFECTIVO' ? entregado : total
      );

      if (res.status === 'success' && res.data) {
        setVueltoCalculado(res.data.vuelto);
        setMensaje(`🎉 ¡Pago de Mesa ${selectedPedido.mesa.numero} procesado con éxito!`);
        setSelectedPedido(null);
        setMontoEntregado('');
        fetchPedidosActivos();
      } else {
        setMensaje('❌ ' + (res.message || 'Error al procesar pago'));
      }
    } catch (err: any) {
      setMensaje('❌ Error de conexión al procesar pago');
    }
  };

  const handleCerrarCaja = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    try {
      const res = await cajaApi.cerrarTurno(parseFloat(montoCierre));
      if (res.status === 'success' && res.data) {
        setResultadoArqueo(res.data.arqueo);
        setTurnoAbierto(false);
        localStorage.removeItem('softrestaurant_caja_abierta');
        setMensaje('🔒 Turno de caja cerrado exitosamente.');
      } else {
        setMensaje('❌ ' + (res.message || 'Error al cerrar caja'));
      }
    } catch (err: any) {
      setMensaje('❌ ' + (err.message || 'Error de conexión al cerrar caja'));
    }
  };

  return (
    <div style={{ width: '100%' }}>
      {validandoTurno && (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <div style={{
            display: 'inline-block',
            width: '40px', height: '40px', borderRadius: '50%',
            border: '3px solid rgba(99, 102, 241, 0.2)',
            borderTopColor: 'var(--primary)',
            animation: 'spin 0.8s linear infinite'
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ marginTop: '1rem' }}>Verificando estado de caja...</p>
        </div>
      )}
      {!validandoTurno && (
        <>
          <div className="section-title" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>💰</span> Control de Caja, Cobros y Arqueo (Cajero)
        </div>
        {turnoAbierto && (
          <button className="btn btn-outline" style={{ minHeight: 'auto', padding: '0.4rem 1rem' }} onClick={fetchPedidosActivos}>
            🔄 Actualizar Cuentas
          </button>
        )}
      </div>

      {mensaje && (
        <div className="glass-panel" style={{
          padding: '1.25rem',
          marginBottom: '1.5rem',
          background: mensaje.includes('✅') || mensaje.includes('🎉') ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          border: `1px solid ${mensaje.includes('✅') || mensaje.includes('🎉') ? '#10b981' : '#ef4444'}`,
          borderRadius: '12px',
          fontWeight: 600
        }}>
          {mensaje}
        </div>
      )}

      {!turnoAbierto ? (
        /* CAJA CERRADA - FORMULARIO DE APERTURA */
        <div className="glass-panel" style={{ maxWidth: '480px', margin: '3rem auto', padding: '2.5rem', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</div>
          <h2>Turno de Caja Cerrado</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.95rem' }}>
            Para iniciar la facturación de comandas y cobros, registre el fondo de apertura en efectivo.
          </p>

          <form onSubmit={handleAbrirCaja} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ textAlign: 'left' }}>
              <label className="form-label">Monto de Apertura en Efectivo (S/.)</label>
              <input
                type="number"
                required
                className="form-input"
                value={montoApertura}
                onChange={(e) => setMontoApertura(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: '700' }}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg-touch" style={{ width: '100%' }}>
              🔓 Abrir Turno de Caja
            </button>
          </form>

          {resultadoArqueo && (
            <div className="glass-panel" style={{ marginTop: '2rem', padding: '1.25rem', background: 'rgba(0,0,0,0.2)', textAlign: 'left', fontSize: '0.9rem' }}>
              <h4 style={{ marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Último Cierre de Caja:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                <div><strong>Estado:</strong> {resultadoArqueo.estadoCuadre}</div>
                <div><strong>Ventas totales:</strong> S/. {resultadoArqueo.totalVentasTurno?.toFixed(2)}</div>
                <div><strong>Diferencia:</strong> S/. {resultadoArqueo.diferencia?.toFixed(2)}</div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* CAJA ABIERTA - LAYOUT SPLIT CON MESA SELECTOR */
        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr 340px', gap: '1.5rem' }}>
          
          {/* COLUMNA 1: MESAS ACTIVAS / PENDIENTES */}
          <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '75vh', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem', color: 'var(--text-muted)' }}>
              📋 Cuentas Activas
            </h3>
            {loadingPedidos && pedidosActivos.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>Cargando cuentas...</p>
            ) : pedidosActivos.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No hay mesas con pedidos pendientes de cobro.
              </div>
            ) : (
              pedidosActivos.map((pedido) => {
                const total = calcularTotal(pedido);
                const isSelected = selectedPedido?.id === pedido.id;
                return (
                  <div
                    key={pedido.id}
                    onClick={() => handleSelectPedido(pedido)}
                    className="glass-panel"
                    style={{
                      padding: '1rem',
                      cursor: 'pointer',
                      border: isSelected ? '2px solid var(--purple-cobro)' : '1px solid var(--border-glass)',
                      boxShadow: isSelected ? '0 0 15px var(--purple-cobro-glow)' : 'none',
                      background: isSelected ? 'rgba(168, 85, 247, 0.08)' : 'var(--bg-card)',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>Mesa {pedido.mesa.numero}</span>
                      <span className={`badge ${
                        pedido.estado === 'LISTO' || pedido.estado === 'ENTREGADO' ? 'badge-verde' : 'badge-azul'
                      }`}>
                        {pedido.estado}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      <span>Comanda #{pedido.id}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#fff' }}>
                        S/. {total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* COLUMNA 2: DETALLE Y COBRO */}
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {selectedPedido ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.75rem' }}>
                  <h2>Detalle Mesa {selectedPedido.mesa.numero}</h2>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Comanda #{selectedPedido.id}</span>
                </div>

                {/* Lista de Platos */}
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '35vh' }}>
                  {selectedPedido.detalles?.map((det: any) => (
                    <div key={det.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px dashed rgba(255,255,255,0.05)' }}>
                      <div>
                        <strong>{det.cantidad}x</strong> {det.plato.nombre}
                        {det.observaciones && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--warning)', marginTop: '0.2rem' }}>
                            ({det.observaciones})
                          </div>
                        )}
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>
                        S/. {(Number(det.plato.precio) * det.cantidad).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Subtotal */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.3rem', fontWeight: 800, borderTop: '1px solid var(--border-glass)', paddingTop: '1rem' }}>
                  <span>Total a Pagar:</span>
                  <span style={{ color: 'var(--purple-cobro)' }}>S/. {calcularTotal(selectedPedido).toFixed(2)}</span>
                </div>

                {/* Formulario de Pago */}
                <form onSubmit={handleProcesarPago} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label className="form-label">Método de Pago</label>
                      <select
                        className="form-input"
                        value={metodo}
                        onChange={(e) => {
                          setMetodo(e.target.value);
                          setVueltoCalculado(null);
                        }}
                      >
                        <option value="EFECTIVO">💵 Efectivo</option>
                        <option value="TARJETA">💳 Tarjeta Crédito/Débito</option>
                        <option value="YAPE">📱 Yape</option>
                        <option value="PLIN">📱 Plin</option>
                      </select>
                    </div>

                    {metodo === 'EFECTIVO' && (
                      <div>
                        <label className="form-label">Monto Entregado (S/.)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          className="form-input"
                          value={montoEntregado}
                          onChange={(e) => handleMontoEntregadoChange(e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  {metodo === 'EFECTIVO' && vueltoCalculado !== null && (
                    <div style={{
                      padding: '0.75rem',
                      background: 'rgba(16, 185, 129, 0.15)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      borderRadius: '8px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontWeight: 600 }}>Vuelto a Entregar:</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--success)' }}>
                        S/. {vueltoCalculado.toFixed(2)}
                      </span>
                    </div>
                  )}

                  <button type="submit" className="btn btn-success btn-lg-touch" style={{ width: '100%' }}>
                    ✓ Confirmar y Registrar Pago
                  </button>
                </form>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', gap: '1rem' }}>
                <span style={{ fontSize: '3rem' }}>💳</span>
                <p>Seleccione una cuenta activa de la lista de la izquierda para procesar el cobro.</p>
              </div>
            )}
          </div>

          {/* COLUMNA 3: CONTROL DE TURNO Y ARQUEO */}
          <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem', color: 'var(--text-muted)' }}>
              🔒 Cierre de Turno
            </h3>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Para cerrar el turno, ingrese el arqueo de efectivo físico contado en caja. Asegúrese de que no queden comandas abiertas.
            </p>

            <form onSubmit={handleCerrarCaja} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Efectivo Físico en Caja (S/.)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="form-input"
                  placeholder="Total contado"
                  value={montoCierre}
                  onChange={(e) => setMontoCierre(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-danger btn-lg-touch" style={{ width: '100%' }}>
                🔒 Realizar Arqueo y Cerrar
              </button>
            </form>
          </div>

        </div>
      )}
        </>
      )}
    </div>
  );
};
