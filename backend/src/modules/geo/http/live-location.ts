import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { env } from '../../../shared/config/env.js';

interface ActiveUser {
  id: string;
  lat: number;
  lng: number;
  heading: number | null;
  updatedAt: number;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}
function validLatLng(lat: number, lng: number) {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function attachLiveLocation(server: HttpServer) {
  const allowed = env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean);
  const io = new Server(server, {
    cors: { origin: allowed, credentials: true },
    pingTimeout: 20000,
  });
  const activeUsers = new Map<string, ActiveUser>();

  io.on('connection', (socket) => {
    socket.emit('users:snapshot', Array.from(activeUsers.values()));

    socket.on('location:update', (payload: any = {}) => {
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);
      const heading = isFiniteNumber(Number(payload.heading)) ? Number(payload.heading) : null;
      if (!isFiniteNumber(lat) || !isFiniteNumber(lng) || !validLatLng(lat, lng)) return;
      const user: ActiveUser = { id: socket.id, lat, lng, heading, updatedAt: Date.now() };
      activeUsers.set(socket.id, user);
      socket.broadcast.emit('user:location', user);
      socket.emit('user:self', { id: socket.id });
    });

    socket.on('disconnect', () => {
      activeUsers.delete(socket.id);
      socket.broadcast.emit('user:offline', { id: socket.id });
    });
  });

  return { io, activeUsers };
}