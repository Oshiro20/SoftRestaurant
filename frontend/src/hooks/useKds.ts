import { useState, useEffect, useCallback } from 'react';
import { cocinaApi, ComandaKdsItem } from '../api/cocinaApi';
import { useSocket } from './useSocket';

export function useKds(estacionFilter?: string) {
  const [comandas, setComandas] = useState<ComandaKdsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { subscribeEvent } = useSocket();

  const fetchKds = useCallback(async (isBackground = false) => {
    const hasToken = Boolean(localStorage.getItem('softrestaurant_token'));
    if (!hasToken) {
      if (!isBackground) setLoading(false);
      return;
    }

    if (!isBackground) setLoading(true);
    const res = await cocinaApi.getComandasKds(estacionFilter);
    if (res.status === 'success' && res.data) {
      setComandas((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(res.data)) {
          return prev;
        }
        return res.data;
      });
      setError(null);
    } else {
      if (!isBackground) setError(res.message || 'Error al cargar comandas KDS');
    }
    if (!isBackground) setLoading(false);
  }, [estacionFilter]);

  useEffect(() => {
    fetchKds(false);

    // 1. Suscripciones WebSocket en tiempo real (0ms delay instantáneo)
    const unsubPedidoNuevo = subscribeEvent('pedido:nuevo', (data: any) => {
      fetchKds(true);
    });

    const unsubPlatoListo = subscribeEvent('plato:listo', (data: any) => {
      if (data && data.detalleId) {
        setComandas((prev) =>
          prev.map((c) => (c.id === data.detalleId ? { ...c, estado: 'LISTO' as any } : c))
        );
      }
      fetchKds(true);
    });

    const unsubPlatoEstado = subscribeEvent('plato:estado_cambiado', (data: any) => {
      if (data && data.detalleId && data.nuevoEstado) {
        setComandas((prev) =>
          prev.map((c) => (c.id === data.detalleId ? { ...c, estado: data.nuevoEstado } : c))
        );
      }
      fetchKds(true);
    });

    // 2. Refresco de respaldo (polling cada 8s) por resiliencia en red WiFi
    const interval = setInterval(() => fetchKds(true), 8000);

    return () => {
      unsubPedidoNuevo();
      unsubPlatoListo();
      unsubPlatoEstado();
      clearInterval(interval);
    };
  }, [estacionFilter, fetchKds, subscribeEvent]);

  const cambiarEstado = async (detalleId: number, nuevoEstado: string) => {
    // 0ms Optimistic UI Update inmediato al hacer clic
    setComandas((prev) =>
      prev.map((c) => (c.id === detalleId ? { ...c, estado: nuevoEstado as any } : c))
    );

    const res = await cocinaApi.cambiarEstadoPlato(detalleId, nuevoEstado);
    if (res.status === 'success') {
      fetchKds(true);
      return true;
    } else {
      fetchKds(true); // Revertir si ocurre un error de red
    }
    return false;
  };

  return {
    comandas,
    loading,
    error,
    refreshKds: fetchKds,
    cambiarEstado
  };
}
