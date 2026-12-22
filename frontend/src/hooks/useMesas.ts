import { useState, useEffect, useCallback } from 'react';
import { mesasApi, MesaModel } from '../api/mesasApi';
import { useSocket } from './useSocket';

export function useMesas() {
  const [mesas, setMesas] = useState<MesaModel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { subscribeEvent } = useSocket();

  const fetchMesas = useCallback(async (isBackground = false) => {
    const hasToken = Boolean(localStorage.getItem('softrestaurant_token'));
    if (!hasToken) {
      if (!isBackground) setLoading(false);
      return;
    }

    if (!isBackground) {
      setLoading(true);
    }
    try {
      const res = await mesasApi.getMesas();
      if (res.status === 'success' && res.data) {
        setMesas((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(res.data)) {
            return prev;
          }
          return res.data;
        });
        setError(null);
      } else {
        if (!isBackground) {
          setError(res.message || 'Error al cargar mapa de salón');
        }
      }
    } catch (_err: any) {
      if (!isBackground) {
        setError('No se pudo conectar con el servidor local');
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchMesas(false);

    // 1. WebSocket Real-time listeners con actualización optimista (0ms delay)
    const unsubMesa = subscribeEvent('mesa:estado_cambiado', (data: any) => {
      if (data && data.mesaId && data.estado) {
        setMesas((prev) =>
          prev.map((m) => (m.id === data.mesaId ? { ...m, estado: data.estado } : m))
        );
      }
      fetchMesas(true);
    });

    const unsubPedido = subscribeEvent('pedido:nuevo', (data: any) => {
      if (data && data.mesaId) {
        setMesas((prev) =>
          prev.map((m) => (m.id === data.mesaId ? { ...m, estado: 'OCUPADA' } : m))
        );
      }
      fetchMesas(true);
    });

    const unsubEntregados = subscribeEvent('mesa:platos_entregados', () => {
      fetchMesas(true);
    });

    // 2. Backup polling
    const interval = setInterval(() => {
      fetchMesas(true);
    }, 10000);

    return () => {
      unsubMesa();
      unsubPedido();
      unsubEntregados();
      clearInterval(interval);
    };
  }, [fetchMesas, subscribeEvent]);

  const refreshMesas = useCallback(() => {
    fetchMesas(false);
  }, [fetchMesas]);

  return {
    mesas,
    loading,
    error,
    refreshMesas
  };
}
