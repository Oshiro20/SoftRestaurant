import React, { useState, useEffect, useCallback } from 'react';
import { adminApi, AdminKpis, AdminPlato, AdminUsuario, AdminReporteData } from '../api/adminApi';
import { inventarioApi, IngredienteModel } from '../api/inventarioApi';
import { mesasApi, MesaModel } from '../api/mesasApi';
import { InventarioScreen } from './InventarioScreen';

export const AdminDashboardScreen: React.FC = () => {
  const [subTab, setSubTab] = useState<'kpis' | 'reportes' | 'inventario' | 'platos' | 'usuarios' | 'mesas' | 'empresa'>('kpis');

  // Estados de datos
  const [kpis, setKpis] = useState<AdminKpis | null>(null);
  const [reportesData, setReportesData] = useState<AdminReporteData | null>(null);
  const [platos, setPlatos] = useState<AdminPlato[]>([]);
  const [usuarios, setUsuarios] = useState<AdminUsuario[]>([]);
  const [mesas, setMesas] = useState<MesaModel[]>([]);
  const [ingredientes, setIngredientes] = useState<IngredienteModel[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'err'; text: string } | null>(null);

  // Filtro de fechas para reportes
  const [rangoTipo, setRangoTipo] = useState<'HOY' | '7DIAS' | 'MES' | 'CUSTOM'>('7DIAS');
  const [fechaInicioCustom, setFechaInicioCustom] = useState<string>('');
  const [fechaFinCustom, setFechaFinCustom] = useState<string>('');

  // Formulario de Mesa Nueva
  const [modalMesa, setModalMesa] = useState<boolean>(false);
  const [formMesaNumero, setFormMesaNumero] = useState<string>('');
  const [formMesaCapacidad, setFormMesaCapacidad] = useState<string>('4');

  // Formulario de Datos de Empresa
  const [empresaNombre, setEmpresaNombre] = useState<string>('SoftRestaurant Grill & Bar');
  const [empresaRuc, setEmpresaRuc] = useState<string>('20601234567');
  const [empresaDireccion, setEmpresaDireccion] = useState<string>('Av. Principal 123 - Centro Histórico');
  const [empresaTelefono, setEmpresaTelefono] = useState<string>('(01) 456-7890');
  const [empresaPieTicket, setEmpresaPieTicket] = useState<string>('¡Gracias por su visita! Vuelva pronto.');

  // Formularios de Platos / Usuarios / Recetas
  const [modalPlato, setModalPlato] = useState<boolean>(false);
  const [editingPlato, setEditingPlato] = useState<AdminPlato | null>(null);
  const [formPlatoNombre, setFormPlatoNombre] = useState<string>('');
  const [formPlatoPrecio, setFormPlatoPrecio] = useState<string>('30.00');
  const [formPlatoCategoria, setFormPlatoCategoria] = useState<any>('FONDOS');
  const [formPlatoEstacion, setFormPlatoEstacion] = useState<string>('cocina_caliente');

  const [modalRecetaPlato, setModalRecetaPlato] = useState<AdminPlato | null>(null);
  const [itemsReceta, setItemsReceta] = useState<Array<{ ingredienteId: number; cantidad: number; unidadMedida: string }>>([]);

  const [modalUsuario, setModalUsuario] = useState<boolean>(false);
  const [editingUsuario, setEditingUsuario] = useState<AdminUsuario | null>(null);
  const [formUserNombre, setFormUserNombre] = useState<string>('');
  const [formUserEmail, setFormUserEmail] = useState<string>('');
  const [formUserPin, setFormUserPin] = useState<string>('');
  const [formUserRol, setFormUserRol] = useState<any>('MOZO');

  // Carga ultra-resiliente con Promise.allSettled (Evita caídas si 1 solo servicio tarda)
  const [reportesMozos, setReportesMozos] = useState<any[]>([]);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setMensaje(null);

    const results = await Promise.allSettled([
      adminApi.getKpis(),
      adminApi.getPlatos(),
      adminApi.getUsuarios(),
      inventarioApi.getInventarioActual(),
      mesasApi.getMesas(),
      adminApi.getReportes(),
      adminApi.getReporteMozos()
    ]);

    if (results[0].status === 'fulfilled' && results[0].value.data) setKpis(results[0].value.data);
    if (results[1].status === 'fulfilled' && results[1].value.data) setPlatos(results[1].value.data);
    if (results[2].status === 'fulfilled' && results[2].value.data) setUsuarios(results[2].value.data);
    if (results[3].status === 'fulfilled' && Array.isArray(results[3].value)) setIngredientes(results[3].value);
    if (results[4].status === 'fulfilled' && results[4].value.data) setMesas(results[4].value.data);
    if (results[5].status === 'fulfilled' && results[5].value.data) setReportesData(results[5].value.data);
    if (results[6].status === 'fulfilled' && results[6].value.data) setReportesMozos(results[6].value.data);

    setLoading(false);
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // --- REPORTES HISTORICOS ---
  const handleCargarReporteRango = async (tipo: 'HOY' | '7DIAS' | 'MES' | 'CUSTOM') => {
    setRangoTipo(tipo);
    let inicioStr = '';
    let finStr = '';

    const ahora = new Date();
    if (tipo === 'HOY') {
      inicioStr = ahora.toISOString().split('T')[0];
    } else if (tipo === '7DIAS') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      inicioStr = d.toISOString().split('T')[0];
    } else if (tipo === 'MES') {
      const d = new Date();
      d.setDate(1);
      inicioStr = d.toISOString().split('T')[0];
    } else if (tipo === 'CUSTOM') {
      inicioStr = fechaInicioCustom;
      finStr = fechaFinCustom;
    }

    try {
      const res = await adminApi.getReportes(inicioStr, finStr);
      if (res.status === 'success' && res.data) {
        setReportesData(res.data);
      }
    } catch {
      setMensaje({ tipo: 'err', text: 'Error al actualizar rango de reportes' });
    }
  };

  const handleExportarCsv = () => {
    if (!reportesData) return;

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'RANKING DE PLATOS MAS VENDIDOS\n';
    csvContent += 'Plato,Cantidad Vendida,Total Recaudado (S/.)\n';
    reportesData.rankingPlatos.forEach((p) => {
      csvContent += `"${p.nombre}",${p.cantidad},${p.totalRecaudado.toFixed(2)}\n`;
    });

    csvContent += '\nVENTAS POR MOZO\n';
    csvContent += 'Mozo,Comandas Atendidas,Total Vendido (S/.)\n';
    reportesData.ventasPorMozo.forEach((m) => {
      csvContent += `"${m.nombre}",${m.comandasCount},${m.totalVendido.toFixed(2)}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reporte_softrestaurant_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- HANDLERS DE MESAS ---
  const handleSaveMesa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    const num = parseInt(formMesaNumero, 10);
    const cap = parseInt(formMesaCapacidad, 10);

    if (isNaN(num) || num <= 0 || isNaN(cap) || cap <= 0) {
      setMensaje({ tipo: 'err', text: 'Ingrese un número de mesa y capacidad válidos' });
      return;
    }

    try {
      const res = await adminApi.crearMesa(num, cap);
      if (res.status === 'success') {
        setMensaje({ tipo: 'ok', text: `🎉 Mesa N° ${num} creada correctamente.` });
        setModalMesa(false);
        cargarDatos();
      } else {
        setMensaje({ tipo: 'err', text: res.message || 'Error al crear mesa' });
      }
    } catch (err: any) {
      setMensaje({ tipo: 'err', text: err.message || 'Error al crear mesa' });
    }
  };

  const handleToggleEstadoMesa = async (m: MesaModel) => {
    try {
      const nuevoEstado = m.estado === 'MANTENIMIENTO' ? 'LIBRE' : 'MANTENIMIENTO';
      await adminApi.updateMesa(m.id, { estado: nuevoEstado });
      cargarDatos();
    } catch {
      setMensaje({ tipo: 'err', text: 'Error al actualizar estado de la mesa' });
    }
  };

  const handleDeleteMesa = async (id: number) => {
    if (!window.confirm('¿Está seguro de eliminar esta mesa del salón?')) return;
    try {
      const res = await adminApi.deleteMesa(id);
      if (res.status === 'success') {
        setMensaje({ tipo: 'ok', text: 'Mesa eliminada correctamente.' });
        cargarDatos();
      } else {
        setMensaje({ tipo: 'err', text: res.message || 'No se pudo eliminar la mesa' });
      }
    } catch (err: any) {
      setMensaje({ tipo: 'err', text: err.message || 'No se pudo eliminar la mesa' });
    }
  };

  // --- HANDLERS DE PLATOS / USUARIOS ---
  const handleOpenNuevoPlato = () => {
    setEditingPlato(null);
    setFormPlatoNombre('');
    setFormPlatoPrecio('28.00');
    setFormPlatoCategoria('FONDOS');
    setFormPlatoEstacion('cocina_caliente');
    setModalPlato(true);
  };

  const handleOpenEditPlato = (p: AdminPlato) => {
    setEditingPlato(p);
    setFormPlatoNombre(p.nombre);
    setFormPlatoPrecio(p.precio.toString());
    setFormPlatoCategoria(p.categoria);
    setFormPlatoEstacion(p.estacion);
    setModalPlato(true);
  };

  const handleSavePlato = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    const precio = parseFloat(formPlatoPrecio);
    if (!formPlatoNombre || isNaN(precio) || precio <= 0) {
      setMensaje({ tipo: 'err', text: 'Nombre válido y precio mayor a 0 requeridos' });
      return;
    }

    try {
      if (editingPlato) {
        await adminApi.updatePlato(editingPlato.id, {
          nombre: formPlatoNombre,
          precio,
          categoria: formPlatoCategoria,
          estacion: formPlatoEstacion
        });
        setMensaje({ tipo: 'ok', text: `✅ Plato "${formPlatoNombre}" actualizado.` });
      } else {
        await adminApi.createPlato({
          nombre: formPlatoNombre,
          precio,
          categoria: formPlatoCategoria,
          estacion: formPlatoEstacion,
          disponible: true
        });
        setMensaje({ tipo: 'ok', text: `🎉 Plato "${formPlatoNombre}" registrado.` });
      }
      setModalPlato(false);
      cargarDatos();
    } catch {
      setMensaje({ tipo: 'err', text: 'Error al guardar el plato' });
    }
  };

  const handleToggleDisponible = async (p: AdminPlato) => {
    try {
      await adminApi.updatePlato(p.id, { disponible: !p.disponible });
      cargarDatos();
    } catch {
      setMensaje({ tipo: 'err', text: 'Error al cambiar disponibilidad' });
    }
  };

  const handleOpenReceta = (p: AdminPlato) => {
    setModalRecetaPlato(p);
    if (p.recetas && p.recetas.length > 0) {
      setItemsReceta(p.recetas.map((r) => ({
        ingredienteId: r.ingredienteId,
        cantidad: Number(r.cantidad),
        unidadMedida: r.unidadMedida
      })));
    } else {
      setItemsReceta([]);
    }
  };

  const handleAddInsumoReceta = () => {
    if (ingredientes.length === 0) return;
    const ing = ingredientes[0];
    setItemsReceta((prev) => [
      ...prev,
      { ingredienteId: ing.id, cantidad: 0.1, unidadMedida: ing.unidadMedida }
    ]);
  };

  const handleRemoveInsumoReceta = (index: number) => {
    setItemsReceta((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveReceta = async () => {
    if (!modalRecetaPlato) return;
    try {
      await adminApi.guardarReceta(modalRecetaPlato.id, itemsReceta);
      setMensaje({ tipo: 'ok', text: `✅ Receta guardada para ${modalRecetaPlato.nombre}` });
      setModalRecetaPlato(null);
      cargarDatos();
    } catch {
      setMensaje({ tipo: 'err', text: 'Error al guardar la receta' });
    }
  };

  const handleOpenNuevoUsuario = () => {
    setEditingUsuario(null);
    setFormUserNombre('');
    setFormUserEmail('');
    setFormUserPin('');
    setFormUserRol('MOZO');
    setModalUsuario(true);
  };

  const handleOpenEditUsuario = (u: AdminUsuario) => {
    setEditingUsuario(u);
    setFormUserNombre(u.nombre);
    setFormUserEmail(u.email);
    setFormUserPin(u.pinCode || '');
    setFormUserRol(u.rol);
    setModalUsuario(true);
  };

  const handleSaveUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    if (!formUserNombre || !formUserEmail) {
      setMensaje({ tipo: 'err', text: 'Nombre y Email son requeridos' });
      return;
    }

    try {
      if (editingUsuario) {
        await adminApi.updateUsuario(editingUsuario.id, {
          nombre: formUserNombre,
          email: formUserEmail,
          pinCode: formUserPin || undefined,
          rol: formUserRol
        });
        setMensaje({ tipo: 'ok', text: `✅ Empleado ${formUserNombre} actualizado.` });
      } else {
        await adminApi.createUsuario({
          nombre: formUserNombre,
          email: formUserEmail,
          pinCode: formUserPin || undefined,
          rol: formUserRol
        });
        setMensaje({ tipo: 'ok', text: `🎉 Empleado ${formUserNombre} registrado.` });
      }
      setModalUsuario(false);
      cargarDatos();
    } catch (err: any) {
      setMensaje({ tipo: 'err', text: err.message || 'Error al guardar usuario' });
    }
  };

  const menuNavItems = [
    { id: 'kpis', label: '📊 Resumen KPIs', desc: 'Métricas del día y estado general' },
    { id: 'reportes', label: '📈 Reportes BI', desc: 'Ventas, ranking de platos y mozos' },
    { id: 'inventario', label: '📦 Control Inventario', desc: 'Stock de insumos, kárdex y mermas' },
    { id: 'platos', label: '🍲 Menú & Recetas', desc: 'Carta de platos y fichas técnicas' },
    { id: 'usuarios', label: '👥 Personal & PINes', desc: 'Directorio de empleados y roles' },
    { id: 'mesas', label: '🪑 Mesas & Salón', desc: 'Configuración del plano de mesas' },
    { id: 'empresa', label: '🏪 Empresa & Ticket', desc: 'Datos fiscales y pie de comprobante' }
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '1.5rem', minHeight: '82vh' }}>
      {/* SIDEBAR NAVEGACIÓN IZQUIERDA (Estilo Dashboard Administrativo Pro) */}
      <aside className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', height: 'fit-content' }}>
        <div style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-glass)' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)' }}>
            ⚙️ Panel Admin
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            SoftRestaurant Executive
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {menuNavItems.map((item) => {
            const isActive = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id as any)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: isActive ? '1px solid var(--primary)' : '1px solid transparent',
                  background: isActive ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  color: isActive ? '#fff' : 'var(--text-muted)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: isActive ? 'var(--primary)' : '#fff' }}>
                  {item.label}
                </span>
                <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>{item.desc}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* CANVAS PRINCIPAL DERECHO DE DATOS Y ANALÍTICA */}
      <main style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {mensaje && (
          <div className="glass-panel" style={{
            padding: '1rem',
            background: mensaje.tipo === 'ok' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
            border: `1px solid ${mensaje.tipo === 'ok' ? '#10b981' : '#ef4444'}`,
            borderRadius: '12px',
            fontWeight: 600
          }}>
            {mensaje.text}
          </div>
        )}

        {loading ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            Cargando datos del panel administrativo...
          </div>
        ) : (
          <>
            {/* SUB-TAB 1: KPIS DEL DÍA */}
            {subTab === 'kpis' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>📊 Indicadores del Día (KPIs)</h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
                  <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>💰 Ventas de Hoy</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#10b981', marginTop: '0.4rem' }}>
                      S/. {(kpis?.ventasHoy || 0).toFixed(2)}
                    </div>
                  </div>
                  <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>📋 Comandas del Día</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '0.4rem' }}>
                      {kpis?.comandasHoyCount || 0}
                    </div>
                  </div>
                  <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>🪑 Ocupación del Salón</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#a855f7', marginTop: '0.4rem' }}>
                      {kpis?.tasaOcupacion || 0}% <span style={{ fontSize: '0.8rem', fontWeight: 400 }}>({kpis?.mesasOcupadas || 0}/{kpis?.totalMesas || 0} mesas)</span>
                    </div>
                  </div>
                  <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>⚠️ Insumos Críticos</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: 800, color: (kpis?.ingredientesCriticosCount || 0) > 0 ? '#ef4444' : '#10b981', marginTop: '0.4rem' }}>
                      {kpis?.ingredientesCriticosCount || 0}
                    </div>
                  </div>
                </div>

                {/* Lista de Insumos Críticos */}
                {kpis?.ingredientesCriticos && kpis.ingredientesCriticos.length > 0 && (
                  <div className="glass-panel" style={{ padding: '1.25rem' }}>
                    <h4 style={{ color: '#ef4444', marginBottom: '0.75rem' }}>🚨 Insumos por debajo del Stock Mínimo</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                      {kpis.ingredientesCriticos.map((ing) => (
                        <div key={ing.id} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', padding: '0.75rem', borderRadius: '8px' }}>
                          <div style={{ fontWeight: 700 }}>{ing.nombre}</div>
                          <div style={{ fontSize: '0.8rem', color: '#fca5a5' }}>
                            Stock: {ing.stockActual} / Mínimo: {ing.stockMinimo} {ing.unidadMedida}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 2: REPORTES HISTORICOS Y BI */}
            {subTab === 'reportes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>📈 Business Intelligence & Reportes</h3>
                  
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className={`btn ${rangoTipo === 'HOY' ? 'btn-primary' : 'btn-outline'}`} onClick={() => handleCargarReporteRango('HOY')}>Hoy</button>
                    <button className={`btn ${rangoTipo === '7DIAS' ? 'btn-primary' : 'btn-outline'}`} onClick={() => handleCargarReporteRango('7DIAS')}>Últimos 7 Días</button>
                    <button className={`btn ${rangoTipo === 'MES' ? 'btn-primary' : 'btn-outline'}`} onClick={() => handleCargarReporteRango('MES')}>Este Mes</button>
                  </div>
                </div>

                <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Exportar reporte de ventas acumulado en CSV/Excel
                  </span>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button className="btn btn-success" onClick={handleExportarCsv}>
                      📥 Exportar a Excel / CSV
                    </button>
                    <button className="btn btn-outline" onClick={() => window.print()}>
                      🖨️ Imprimir
                    </button>
                  </div>
                </div>

                {reportesData && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
                      <div className="glass-panel" style={{ padding: '1.25rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Recaudado</div>
                        <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981' }}>S/. {reportesData.totalVentas.toFixed(2)}</div>
                      </div>
                      <div className="glass-panel" style={{ padding: '1.25rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>N° Transacciones</div>
                        <div style={{ fontSize: '2rem', fontWeight: 800 }}>{reportesData.totalPagosCount}</div>
                      </div>
                      <div className="glass-panel" style={{ padding: '1.25rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Ticket Promedio</div>
                        <div style={{ fontSize: '2rem', fontWeight: 800, color: '#6366f1' }}>S/. {reportesData.ticketPromedio.toFixed(2)}</div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                      <div className="glass-panel" style={{ padding: '1.25rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>🏆 Ranking de Platos Más Vendidos</h4>
                        {reportesData.rankingPlatos.length === 0 ? (
                          <p style={{ color: 'var(--text-muted)' }}>No hay ventas registradas en este período.</p>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {reportesData.rankingPlatos.map((p, idx) => (
                              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                                <div>
                                  <span style={{ fontWeight: 800, marginRight: '0.5rem', color: 'var(--text-muted)' }}>#{idx + 1}</span>
                                  <span style={{ fontWeight: 700 }}>{p.nombre}</span>
                                </div>
                                <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                                  <div style={{ fontWeight: 700, color: '#10b981' }}>{p.cantidad} und.</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>S/. {p.totalRecaudado.toFixed(2)}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="glass-panel" style={{ padding: '1.25rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: '#a855f7' }}>👔 Rendimiento y Trazabilidad por Mozo</h4>
                        {reportesMozos.length === 0 ? (
                          <p style={{ color: 'var(--text-muted)' }}>No hay ventas asociadas a mozos en este período.</p>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            {reportesMozos.map((m) => (
                              <div key={m.mozoId} style={{ background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '8px', borderLeft: '4px solid #a855f7' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>👤 {m.nombre} (PIN: {m.pinCode || 'N/A'})</div>
                                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#c084fc', fontSize: '1.05rem' }}>
                                    S/. {Number(m.totalVendido).toFixed(2)}
                                  </div>
                                </div>

                                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.4rem' }}>
                                  <span>📦 Comandas: <strong>{m.totalComandas}</strong></span>
                                  <span>🪑 Mesas: <strong>{m.mesasAtendidas.length > 0 ? m.mesasAtendidas.join(', ') : 'Ninguna'}</strong></span>
                                  <span>🎟️ Ticket Prom: <strong>S/. {Number(m.ticketPromedio).toFixed(2)}</strong></span>
                                </div>

                                {m.pedidos && m.pedidos.length > 0 && (
                                  <div style={{ fontSize: '0.75rem', color: '#cbd5e1', fontStyle: 'italic', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: '0.3rem' }}>
                                    Última mesa: Mesa #{m.pedidos[0].mesaNumero} ({m.pedidos[0].platosCount} platos) - S/. {Number(m.pedidos[0].montoTotal).toFixed(2)}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* SUB-TAB CONTROL DE INVENTARIO */}
            {subTab === 'inventario' && <InventarioScreen />}

            {/* SUB-TAB 3: MENÚ Y PLATOS */}
            {subTab === 'platos' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>🍲 Catálogo de Platos ({platos.length})</h3>
                  <button className="btn btn-primary" onClick={handleOpenNuevoPlato}>
                    ➕ Registrar Nuevo Plato
                  </button>
                </div>

                <div className="glass-panel" style={{ overflowX: 'auto', padding: '1rem' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        <th style={{ padding: '0.75rem' }}>ID</th>
                        <th style={{ padding: '0.75rem' }}>Plato / Nombre</th>
                        <th style={{ padding: '0.75rem' }}>Categoría</th>
                        <th style={{ padding: '0.75rem' }}>Precio</th>
                        <th style={{ padding: '0.75rem' }}>Estación</th>
                        <th style={{ padding: '0.75rem' }}>Receta Insumos</th>
                        <th style={{ padding: '0.75rem' }}>Estado</th>
                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {platos.map((p) => (
                        <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '0.75rem', fontFamily: 'var(--font-mono)' }}>#{p.id}</td>
                          <td style={{ padding: '0.75rem', fontWeight: 700 }}>{p.nombre}</td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'rgba(99, 102, 241, 0.2)', fontSize: '0.75rem', fontWeight: 700 }}>
                              {p.categoria}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#10b981' }}>
                            S/. {Number(p.precio).toFixed(2)}
                          </td>
                          <td style={{ padding: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{p.estacion}</td>
                          <td style={{ padding: '0.75rem' }}>
                            <button className="btn btn-outline" style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }} onClick={() => handleOpenReceta(p)}>
                              📖 Ficha ({p.recetas?.length || 0} insumos)
                            </button>
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            <button
                              onClick={() => handleToggleDisponible(p)}
                              style={{
                                border: 'none',
                                padding: '0.25rem 0.6rem',
                                borderRadius: '20px',
                                cursor: 'pointer',
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                background: p.disponible ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                color: p.disponible ? '#10b981' : '#ef4444'
                              }}
                            >
                              {p.disponible ? 'DISPONIBLE' : 'AGOTADO'}
                            </button>
                          </td>
                          <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                            <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => handleOpenEditPlato(p)}>
                              ✏️ Editar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-TAB 4: PERSONAL Y PINES */}
            {subTab === 'usuarios' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>👥 Directorio de Personal ({usuarios.length})</h3>
                  <button className="btn btn-primary" onClick={handleOpenNuevoUsuario}>
                    ➕ Registrar Empleado
                  </button>
                </div>

                <div className="glass-panel" style={{ overflowX: 'auto', padding: '1rem' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        <th style={{ padding: '0.75rem' }}>ID</th>
                        <th style={{ padding: '0.75rem' }}>Empleado</th>
                        <th style={{ padding: '0.75rem' }}>Email / Usuario</th>
                        <th style={{ padding: '0.75rem' }}>Rol</th>
                        <th style={{ padding: '0.75rem' }}>PIN Acceso</th>
                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usuarios.map((u) => (
                        <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '0.75rem', fontFamily: 'var(--font-mono)' }}>#{u.id}</td>
                          <td style={{ padding: '0.75rem', fontWeight: 700 }}>{u.nombre}</td>
                          <td style={{ padding: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{u.email}</td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700, fontSize: '0.75rem', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8' }}>
                              {u.rol}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                            {u.pinCode ? `🔢 ${u.pinCode}` : '—'}
                          </td>
                          <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                            <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => handleOpenEditUsuario(u)}>
                              ✏️ Editar / PIN
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-TAB 5: MESAS Y SALON */}
            {subTab === 'mesas' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>🪑 Configuración de Mesas del Salón ({mesas.length})</h3>
                  <button className="btn btn-primary" onClick={() => setModalMesa(true)}>
                    ➕ Registrar Nueva Mesa
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
                  {mesas.map((m) => (
                    <div key={m.id} className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '1.3rem', fontWeight: 800 }}>Mesa {m.numero}</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: m.estado === 'LIBRE' ? '#10b981' : m.estado === 'MANTENIMIENTO' ? '#ef4444' : '#f59e0b' }}>
                          {m.estado}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Capacidad: <strong>{m.capacidad} personas</strong>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                        <button className="btn btn-outline" style={{ flex: 1, fontSize: '0.75rem', padding: '0.3rem' }} onClick={() => handleToggleEstadoMesa(m)}>
                          {m.estado === 'MANTENIMIENTO' ? 'Activar' : 'Mantenimiento'}
                        </button>
                        <button className="btn btn-danger" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }} onClick={() => handleDeleteMesa(m.id)}>
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUB-TAB 6: EMPRESA Y TICKET */}
            {subTab === 'empresa' && (
              <div style={{ maxWidth: '650px' }}>
                <div className="glass-panel" style={{ padding: '2rem' }}>
                  <h3 style={{ marginBottom: '1.5rem' }}>🏪 Datos del Restaurante y Ticketera</h3>
                  <form onSubmit={(e) => { e.preventDefault(); setMensaje({ tipo: 'ok', text: '✅ Datos de empresa guardados correctamente.' }); }} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div>
                      <label className="form-label">Nombre Comercial del Restaurante</label>
                      <input type="text" className="form-input" value={empresaNombre} onChange={(e) => setEmpresaNombre(e.target.value)} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label className="form-label">RUC</label>
                        <input type="text" className="form-input" value={empresaRuc} onChange={(e) => setEmpresaRuc(e.target.value)} />
                      </div>
                      <div>
                        <label className="form-label">Teléfono</label>
                        <input type="text" className="form-input" value={empresaTelefono} onChange={(e) => setEmpresaTelefono(e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <label className="form-label">Dirección del Establecimiento</label>
                      <input type="text" className="form-input" value={empresaDireccion} onChange={(e) => setEmpresaDireccion(e.target.value)} />
                    </div>
                    <div>
                      <label className="form-label">Frase para el pie del Ticket / Boleta</label>
                      <input type="text" className="form-input" value={empresaPieTicket} onChange={(e) => setEmpresaPieTicket(e.target.value)} />
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg-touch" style={{ width: '100%', marginTop: '1rem' }}>
                      💾 Guardar Configuración de Empresa
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODALES */}
      {modalMesa && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '400px', width: '90%' }}>
            <h3>Registrar Nueva Mesa</h3>
            <form onSubmit={handleSaveMesa} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <label className="form-label">Número de Mesa</label>
                <input type="number" required className="form-input" value={formMesaNumero} onChange={(e) => setFormMesaNumero(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Capacidad de Sillas</label>
                <input type="number" required className="form-input" value={formMesaCapacidad} onChange={(e) => setFormMesaCapacidad(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModalMesa(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Crear Mesa</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalPlato && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', width: '90%' }}>
            <h3>{editingPlato ? 'Editar Plato' : 'Registrar Nuevo Plato'}</h3>
            <form onSubmit={handleSavePlato} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <label className="form-label">Nombre del Plato</label>
                <input type="text" required className="form-input" value={formPlatoNombre} onChange={(e) => setFormPlatoNombre(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Precio (S/.)</label>
                  <input type="number" step="0.50" required className="form-input" value={formPlatoPrecio} onChange={(e) => setFormPlatoPrecio(e.target.value)} />
                </div>
                <div>
                  <label className="form-label">Categoría</label>
                  <select className="form-input" value={formPlatoCategoria} onChange={(e) => setFormPlatoCategoria(e.target.value)}>
                    <option value="ENTRADAS">ENTRADAS</option>
                    <option value="FONDOS">FONDOS</option>
                    <option value="BEBIDAS">BEBIDAS</option>
                    <option value="POSTRES">POSTRES</option>
                    <option value="OTROS">OTROS</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Estación de Cocina</label>
                <select className="form-input" value={formPlatoEstacion} onChange={(e) => setFormPlatoEstacion(e.target.value)}>
                  <option value="cocina_caliente">🔥 Cocina Caliente</option>
                  <option value="cocina_fria">🥗 Cocina Fría</option>
                  <option value="parrilla">🥩 Parrilla</option>
                  <option value="bar">🍹 Bar / Bebidas</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModalPlato(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Guardar Plato</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalRecetaPlato && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '600px', width: '90%' }}>
            <h3>📖 Ficha Técnica / Receta: {modalRecetaPlato.nombre}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
              Insumos que se descontarán automáticamente del inventario por comanda.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '50vh', overflowY: 'auto' }}>
              {itemsReceta.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'rgba(0,0,0,0.3)', padding: '0.5rem', borderRadius: '8px' }}>
                  <select className="form-input" style={{ flex: 2 }} value={item.ingredienteId} onChange={(e) => {
                    const id = parseInt(e.target.value, 10);
                    const ing = ingredientes.find((i) => i.id === id);
                    setItemsReceta((prev) => prev.map((it, i) => i === idx ? { ...it, ingredienteId: id, unidadMedida: ing?.unidadMedida || it.unidadMedida } : it));
                  }}>
                    {ingredientes.map((ing) => (
                      <option key={ing.id} value={ing.id}>{ing.nombre} ({ing.unidadMedida})</option>
                    ))}
                  </select>
                  <input type="number" step="0.01" className="form-input" style={{ flex: 1 }} value={item.cantidad} onChange={(e) => {
                    const qty = parseFloat(e.target.value) || 0;
                    setItemsReceta((prev) => prev.map((it, i) => i === idx ? { ...it, cantidad: qty } : it));
                  }} />
                  <button className="btn btn-danger" style={{ padding: '0.4rem 0.6rem' }} onClick={() => handleRemoveInsumoReceta(idx)}>✕</button>
                </div>
              ))}
            </div>
            <button className="btn btn-outline" style={{ marginTop: '0.75rem', width: '100%' }} onClick={handleAddInsumoReceta}>➕ Añadir Insumo</button>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModalRecetaPlato(null)}>Cancelar</button>
              <button className="btn btn-success" style={{ flex: 1 }} onClick={handleSaveReceta}>💾 Guardar Receta</button>
            </div>
          </div>
        </div>
      )}

      {modalUsuario && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', width: '90%' }}>
            <h3>{editingUsuario ? 'Editar Empleado / PIN' : 'Registrar Empleado'}</h3>
            <form onSubmit={handleSaveUsuario} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <label className="form-label">Nombre Completo</label>
                <input type="text" required className="form-input" value={formUserNombre} onChange={(e) => setFormUserNombre(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Email / Usuario</label>
                <input type="email" required className="form-input" value={formUserEmail} onChange={(e) => setFormUserEmail(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">Rol de Sistema</label>
                  <select className="form-input" value={formUserRol} onChange={(e) => setFormUserRol(e.target.value)}>
                    <option value="MOZO">MOZO</option>
                    <option value="COCINERO">COCINERO</option>
                    <option value="CAJERO">CAJERO</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">PIN (4-6 Dígitos)</label>
                  <input type="text" maxLength={6} className="form-input" placeholder="Ej. 1234" value={formUserPin} onChange={(e) => setFormUserPin(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setModalUsuario(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Guardar Personal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
