import { io } from 'socket.io-client';
import { getConfig } from './config.js';

class SocketService {
  constructor() {
    this.socket = null;
    this.eventHandlers = new Map();
  }

  connect() {
    if (this.socket) return;
    
    const { SOCKET_URL } = getConfig();
    this.socket = io(SOCKET_URL);
    
    this.socket.on('connect', () => {
      console.log('Connected to socket gateway');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from socket');
    });

    // Register all deferred handlers
    for (const [event, handlers] of this.eventHandlers.entries()) {
      handlers.forEach(handler => this.socket.on(event, handler));
    }
  }

  on(event, callback) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(callback);
    
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (!this.eventHandlers.has(event)) return;
    
    const handlers = this.eventHandlers.get(event);
    const newHandlers = handlers.filter(h => h !== callback);
    this.eventHandlers.set(event, newHandlers);
    
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  emit(event, data) {
    if (!this.socket) return;
    this.socket.emit(event, data);
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketClient = new SocketService();
