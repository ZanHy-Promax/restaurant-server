import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { getConfig } from '../services/config';

let socketInstance = null;

const getSocket = () => {
  if (!socketInstance) {
    const config = getConfig();
    socketInstance = io(config.API_URL.replace('/api', ''), {
      path: '/socket.io/',
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('🔗 Đã kết nối Socket.IO: ', socketInstance.id);
      socketInstance.emit('join_kitchen');
      socketInstance.emit('join_cashier');
    });

    socketInstance.on('disconnect', () => {
      console.log('⚠️ Đã ngắt kết nối Socket.IO');
    });
  }
  return socketInstance;
};

export const useSocket = (eventsMap) => {
  useEffect(() => {
    const socket = getSocket();
    
    // Register events
    Object.keys(eventsMap).forEach((event) => {
      socket.on(event, eventsMap[event]);
    });

    return () => {
      Object.keys(eventsMap).forEach((event) => {
        socket.off(event, eventsMap[event]);
      });
    };
  }, [eventsMap]);
};

export default getSocket;
