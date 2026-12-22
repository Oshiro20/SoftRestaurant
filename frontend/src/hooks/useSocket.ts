import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const getSocketBaseUrl = (): string => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  const hostname = window.location.hostname;
  return `http://${hostname}:3001`;
};

// Singleton de conexión de Socket.io a nivel de módulo
let globalSocket: Socket | null = null;

function getGlobalSocket(): Socket {
  if (!globalSocket) {
    const url = getSocketBaseUrl();
    globalSocket = io(url, {
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      transports: ['websocket', 'polling']
    });
  }
  return globalSocket;
}

export function useSocket() {
  const [isConnected, setIsConnected] = useState<boolean>(() => {
    const socket = getGlobalSocket();
    return socket.connected;
  });

  useEffect(() => {
    const socket = getGlobalSocket();

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    setIsConnected(socket.connected);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  const subscribeEvent = useCallback((eventName: string, callback: (data: any) => void) => {
    const socket = getGlobalSocket();
    socket.on(eventName, callback);

    return () => {
      socket.off(eventName, callback);
    };
  }, []);

  return {
    socket: getGlobalSocket(),
    isConnected,
    subscribeEvent
  };
}
