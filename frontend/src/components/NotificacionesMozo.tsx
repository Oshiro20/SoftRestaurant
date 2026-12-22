import React, { useState, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';

interface NotificationItem {
  id: string;
  pedidoId: number;
  mesaNumero: number;
  platoNombre: string;
  mozoNombre?: string;
  timestamp: Date;
}

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
    osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3); // G5
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch (_e) {
    // Ignorar si el usuario no ha interactuado
  }
}

export const NotificacionesMozo: React.FC = () => {
  const [notificaciones, setNotificaciones] = useState<NotificationItem[]>([]);
  const { subscribeEvent } = useSocket();

  useEffect(() => {
    const unsubscribe = subscribeEvent('plato:listo', (data: any) => {
      playNotificationChime();

      const newNotif: NotificationItem = {
        id: Math.random().toString(36).substring(2, 9),
        pedidoId: data.pedidoId,
        mesaNumero: data.mesaNumero,
        platoNombre: data.platoNombre || 'Plato',
        mozoNombre: data.mozoNombre,
        timestamp: new Date()
      };

      setNotificaciones((prev) => [newNotif, ...prev].slice(0, 5));

      // Auto desvanecer notificación tras 7 segundos
      setTimeout(() => {
        setNotificaciones((prev) => prev.filter((n) => n.id !== newNotif.id));
      }, 7000);
    });

    return () => {
      unsubscribe();
    };
  }, [subscribeEvent]);

  if (notificaciones.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '80px',
      right: '20px',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      maxWidth: '360px',
      width: '100%'
    }}>
      {notificaciones.map((n) => (
        <div
          key={n.id}
          className="glass-panel"
          style={{
            padding: '1rem 1.25rem',
            background: 'rgba(16, 185, 129, 0.9)',
            borderColor: '#34d399',
            boxShadow: '0 8px 32px rgba(16, 185, 129, 0.4)',
            color: '#ffffff',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            animation: 'fadeIn 0.3s ease'
          }}
        >
          <div>
            <div style={{ fontSize: '0.8rem', opacity: 0.9, fontWeight: 600 }}>
              🍽️ ¡PLATO LISTO PARA SERVIR!
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0.2rem 0' }}>
              Mesa {n.mesaNumero}
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>
              {n.platoNombre}
            </div>
            {n.mozoNombre && (
              <div style={{ fontSize: '0.78rem', marginTop: '0.3rem', opacity: 0.95, background: 'rgba(0,0,0,0.2)', padding: '0.15rem 0.4rem', borderRadius: '4px', display: 'inline-block' }}>
                👤 Atiende: {n.mozoNombre}
              </div>
            )}
          </div>
          <button
            onClick={() => setNotificaciones((prev) => prev.filter((it) => it.id !== n.id))}
            style={{
              background: 'none',
              border: 'none',
              color: '#fff',
              fontSize: '1.2rem',
              cursor: 'pointer',
              opacity: 0.8
            }}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
};
