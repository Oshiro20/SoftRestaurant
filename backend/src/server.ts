import http from 'http';
import { Server as SocketServer } from 'socket.io';
import { createApp, prisma } from './app';
import { config } from './shared/config';

const server = http.createServer();

const io = new SocketServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const app = createApp(prisma, io);
server.on('request', app);

io.on('connection', (socket) => {
  console.log(`Cliente conectado via WebSocket: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`Cliente desconectado: ${socket.id}`);
  });
});

server.listen(config.port, config.host, () => {
  console.log(`Servidor SoftRestaurant corriendo en http://${config.host}:${config.port}`);
});

export { server, io };
