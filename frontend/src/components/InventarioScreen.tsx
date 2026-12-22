import React, { useState, useEffect } from 'react';
import { inventarioApi, IngredienteModel } from '../api/inventarioApi';

export const InventarioScreen: React.FC = () => {
  const [ingredientes, setIngredientes] = useState<IngredienteModel[]>([]);
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeSubTab, setActiveSubTab] = useState<'stock' | 'kardex'>('stock');
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'err'; text: string } | null>(null);

  // Estados de Modales
  const [modalCompra, setModalCompra] = useState<boolean>(false);
  const [modalMerma, setModalMerma] = useState<boolean>(false);
  const [selectedIngrediente, setSelectedIngrediente] = useState<IngredienteModel | null>(null);
  const [cantidadInput, setCantidadInput] = useState<string>('');
  const [motivoInput, setMotivoInput] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [listIng, listMov] = await Promise.all([
        inventarioApi.getInventarioActual(),
        inventarioApi.getMovimientosKardex()
      ]);
      setIngredientes(listIng);
      setMovimientos(listMov);
    } catch (err: any) {
      setMensaje({ tipo: 'err', text: err.message || 'Error al cargar inventario' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleOpenCompra = (ing?: IngredienteModel) => {
    setSelectedIngrediente(ing || ingredientes[0] || null);
    setCantidadInput('');
    setMotivoInput('Compra de reabastecimiento de almacén');
    setModalCompra(true);
  };

  const handleOpenMerma = (ing?: IngredienteModel) => {
    setSelectedIngrediente(ing || ingredientes[0] || null);
    setCantidadInput('');
    setMotivoInput('');
    setModalMerma(true);
  };

  const handleSaveCompra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIngrediente || !cantidadInput || parseFloat(cantidadInput) <= 0) {
      setMensaje({ tipo: 'err', text: 'Ingrese una cantidad válida mayor a 0' });
      return;
    }
    setSubmitting(true);
    try {
      await inventarioApi.registrarCompra(selectedIngrediente.id, parseFloat(cantidadInput), motivoInput);
      setMensaje({ tipo: 'ok', text: `✅ Stock de ${selectedIngrediente.nombre} incrementado en +${cantidadInput} ${selectedIngrediente.unidadMedida}` });
      setModalCompra(false);
      cargarDatos();
    } catch (err: any) {
      setMensaje({ tipo: 'err', text: err.message || 'Error al registrar compra' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveMerma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIngrediente || !cantidadInput || parseFloat(cantidadInput) <= 0) {
      setMensaje({ tipo: 'err', text: 'Ingrese una cantidad válida mayor a 0' });
      return;
    }
    if (!motivoInput.trim()) {
      setMensaje({ tipo: 'err', text: 'El motivo de la merma es obligatorio' });
      return;
    }
    setSubmitting(true);
    try {
      await inventarioApi.registrarMerma(selectedIngrediente.id, parseFloat(cantidadInput), motivoInput);
      setMensaje({ tipo: 'ok', text: `⚠️ Merma registrada: -${cantidadInput} ${selectedIngrediente.unidadMedida} de ${selectedIngrediente.nombre}` });
      setModalMerma(false);
      cargarDatos();
    } catch (err: any) {
      setMensaje({ tipo: 'err', text: err.message || 'Error al registrar merma' });
    } finally {
      setSubmitting(false);
    }
  };

  const criticosCount = ingredientes.filter((i) => i.alerta?.nivel === 'CRITICO' || i.alerta?.nivel === 'BAJO').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Banner / KPIs Header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div className="glass-panel" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Insumos en Almacén</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{ingredientes.length} <span style={{ fontSize: '0.85rem', fontWeight: 400 }}>ítems</span></div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem 1.25rem', borderColor: criticosCount > 0 ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.3)' }}>
          <div style={{ fontSize: '0.8rem', color: criticosCount > 0 ? '#f87171' : '#34d399' }}>Insumos por Agotarse</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: criticosCount > 0 ? '#f87171' : '#34d399' }}>
            {criticosCount} <span style={{ fontSize: '0.85rem', fontWeight: 400 }}>alertas</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" style={{ height: '42px', padding: '0 1.2rem' }} onClick={() => handleOpenCompra()}>
            📥 Ingreso / Compra
          </button>

          <button className="btn btn-outline" style={{ height: '42px', padding: '0 1.2rem', borderColor: '#ef4444', color: '#f87171' }} onClick={() => handleOpenMerma()}>
            🗑️ Registrar Merma
          </button>
        </div>
      </div>

      {mensaje && (
        <div className="glass-panel" style={{
          padding: '0.85rem 1.25rem',
          background: mensaje.tipo === 'ok' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          borderColor: mensaje.tipo === 'ok' ? '#10b981' : '#ef4444',
          color: mensaje.tipo === 'ok' ? '#34d399' : '#f87171',
          borderRadius: '10px',
          fontWeight: 600
        }}>
          {mensaje.text}
        </div>
      )}

      {/* Navegación SubPestañas */}
      <div style={{ display: 'flex', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', gap: '1rem' }}>
        <button
          onClick={() => setActiveSubTab('stock')}
          style={{
            padding: '0.65rem 1rem',
            background: 'none',
            border: 'none',
            borderBottom: activeSubTab === 'stock' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeSubTab === 'stock' ? '#fff' : 'var(--text-muted)',
            fontWeight: activeSubTab === 'stock' ? 700 : 500,
            cursor: 'pointer',
            fontSize: '0.95rem'
          }}
        >
          📦 Control de Insumos & Stock
        </button>
        <button
          onClick={() => setActiveSubTab('kardex')}
          style={{
            padding: '0.65rem 1rem',
            background: 'none',
            border: 'none',
            borderBottom: activeSubTab === 'kardex' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeSubTab === 'kardex' ? '#fff' : 'var(--text-muted)',
            fontWeight: activeSubTab === 'kardex' ? 700 : 500,
            cursor: 'pointer',
            fontSize: '0.95rem'
          }}
        >
          📜 Kárdex Histórico de Movimientos ({movimientos.length})
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando datos de inventario...</div>
      ) : activeSubTab === 'stock' ? (
        /* TAB 1: CONTROL DE STOCK */
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <th style={{ padding: '0.75rem' }}>ID</th>
                <th style={{ padding: '0.75rem' }}>Insumo / Nombre</th>
                <th style={{ padding: '0.75rem' }}>Unidad</th>
                <th style={{ padding: '0.75rem' }}>Stock Actual</th>
                <th style={{ padding: '0.75rem' }}>Stock Mínimo</th>
                <th style={{ padding: '0.75rem' }}>Estado Alerta</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ingredientes.map((ing) => {
                const nivel = ing.alerta?.nivel || 'OK';
                const isDanger = nivel === 'CRITICO' || nivel === 'BAJO';
                return (
                  <tr key={ing.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem' }}>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>#{ing.id}</td>
                    <td style={{ padding: '0.75rem', fontWeight: 700 }}>{ing.nombre}</td>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>{ing.unidadMedida}</td>
                    <td style={{ padding: '0.75rem', fontWeight: 800, color: isDanger ? '#f87171' : '#34d399', fontSize: '1rem' }}>
                      {Number(ing.stockActual).toFixed(2)}
                    </td>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>{Number(ing.stockMinimo).toFixed(2)}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.2rem 0.5rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: isDanger ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                        color: isDanger ? '#f87171' : '#34d399',
                        border: `1px solid ${isDanger ? '#ef4444' : '#10b981'}`
                      }}>
                        {nivel === 'OK' ? '✅ NORMAL' : `⚠️ ${nivel}`}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                        <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.78rem' }} onClick={() => handleOpenCompra(ing)}>
                          + Compra
                        </button>
                        <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.78rem', borderColor: '#ef4444', color: '#f87171' }} onClick={() => handleOpenMerma(ing)}>
                          - Merma
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* TAB 2: KÁRDEX DE MOVIMIENTOS */
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <th style={{ padding: '0.75rem' }}>Fecha / Hora</th>
                <th style={{ padding: '0.75rem' }}>Tipo Movimiento</th>
                <th style={{ padding: '0.75rem' }}>Insumo</th>
                <th style={{ padding: '0.75rem' }}>Cantidad</th>
                <th style={{ padding: '0.75rem' }}>Motivo / Detalle</th>
                <th style={{ padding: '0.75rem' }}>Usuario</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.map((m) => {
                const isEntrada = m.tipo === 'COMPRA' || m.tipo === 'ENTRADA' || m.tipo === 'AJUSTE_POSITIVO';
                return (
                  <tr key={m.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.88rem' }}>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(m.fecha).toLocaleString('es-PE')}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.15rem 0.45rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: isEntrada ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        color: isEntrada ? '#34d399' : '#f87171',
                        border: `1px solid ${isEntrada ? '#10b981' : '#ef4444'}`
                      }}>
                        {m.tipo}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', fontWeight: 700 }}>
                      {m.ingrediente?.nombre || `Insumo #${m.ingredienteId}`}
                    </td>
                    <td style={{ padding: '0.75rem', fontWeight: 800, color: isEntrada ? '#34d399' : '#f87171' }}>
                      {isEntrada ? '+' : '-'}{Number(m.cantidad).toFixed(2)} {m.ingrediente?.unidadMedida}
                    </td>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>{m.motivo || 'N/A'}</td>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>{m.usuario?.nombre || 'Sistema'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL REGISTRAR COMPRA */}
      {modalCompra && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>📥 Registrar Ingreso de Compra</h3>
              <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => setModalCompra(false)}>✕</button>
            </div>
            <form onSubmit={handleSaveCompra} style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Seleccionar Insumo</label>
                <select
                  className="form-input"
                  style={{ width: '100%', marginTop: '0.3rem' }}
                  value={selectedIngrediente?.id || ''}
                  onChange={(e) => {
                    const found = ingredientes.find((i) => i.id === parseInt(e.target.value, 10));
                    setSelectedIngrediente(found || null);
                  }}
                >
                  {ingredientes.map((i) => (
                    <option key={i.id} value={i.id}>{i.nombre} ({i.unidadMedida})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Cantidad Comprada ({selectedIngrediente?.unidadMedida})</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  style={{ width: '100%', marginTop: '0.3rem' }}
                  value={cantidadInput}
                  onChange={(e) => setCantidadInput(e.target.value)}
                  placeholder="ej. 10.5"
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Motivo / Referencia de Factura</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ width: '100%', marginTop: '0.3rem' }}
                  value={motivoInput}
                  onChange={(e) => setMotivoInput(e.target.value)}
                  placeholder="ej. Factura F001-492 Proveedor Pesquera"
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalCompra(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Guardando...' : '📥 Confirmar Compra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR MERMA */}
      {modalMerma && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ color: '#f87171' }}>🗑️ Registrar Merma / Egreso</h3>
              <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem' }} onClick={() => setModalMerma(false)}>✕</button>
            </div>
            <form onSubmit={handleSaveMerma} style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Seleccionar Insumo</label>
                <select
                  className="form-input"
                  style={{ width: '100%', marginTop: '0.3rem' }}
                  value={selectedIngrediente?.id || ''}
                  onChange={(e) => {
                    const found = ingredientes.find((i) => i.id === parseInt(e.target.value, 10));
                    setSelectedIngrediente(found || null);
                  }}
                >
                  {ingredientes.map((i) => (
                    <option key={i.id} value={i.id}>{i.nombre} ({i.unidadMedida}) - Stock: {Number(i.stockActual).toFixed(2)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Cantidad Desperdiciada ({selectedIngrediente?.unidadMedida})</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  style={{ width: '100%', marginTop: '0.3rem' }}
                  value={cantidadInput}
                  onChange={(e) => setCantidadInput(e.target.value)}
                  placeholder="ej. 1.2"
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Motivo Obligatorio (RN06)</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ width: '100%', marginTop: '0.3rem' }}
                  value={motivoInput}
                  onChange={(e) => setMotivoInput(e.target.value)}
                  placeholder="ej. Insumo vencido / empaque roto"
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalMerma(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} disabled={submitting}>
                  {submitting ? 'Guardando...' : '🗑️ Confirmar Merma'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
