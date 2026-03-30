const { io: orderSocketClient } = require('socket.io-client');
const { io: kitchenSocketClient } = require('socket.io-client');
const { io: tableSocketClient } = require('socket.io-client');
const { io: paymentSocketClient } = require('socket.io-client');

class SocketManager {
  constructor(io) {
    this.io = io;
    this.orderSocket = orderSocketClient('http://localhost:3003', {
      transports: ['websocket', 'polling']
    });
    this.kitchenSocket = kitchenSocketClient('http://localhost:3004', {
      transports: ['websocket', 'polling']
    });
    this.tableSocket = tableSocketClient('http://localhost:3011', {
      transports: ['websocket', 'polling']
    });
    this.paymentSocket = paymentSocketClient('http://localhost:3008', {
      transports: ['websocket', 'polling']
    });
    
    this.setupClientConnections();
    this.setupServiceConnections();
  }

  setupClientConnections() {
    this.io.on('connection', (clientSocket) => {
      console.log('🔌 Client connected to Gateway:', clientSocket.id);

      clientSocket.on('join_table', (tableId) => {
        clientSocket.join(`table_${tableId}`);
        console.log(`📱 Client ${clientSocket.id} joined table_${tableId}`);
      });

      clientSocket.on('leave_table', (tableId) => {
        clientSocket.leave(`table_${tableId}`);
        console.log(`📱 Client ${clientSocket.id} left table_${tableId}`);
      });

      clientSocket.on('join_kitchen', () => {
        clientSocket.join('kitchen');
        console.log(`👨‍🍳 Client ${clientSocket.id} joined kitchen`);
      });

      clientSocket.on('join_cashier', () => {
        clientSocket.join('cashier');
        console.log(`💰 Client ${clientSocket.id} joined cashier`);
      });

      clientSocket.on('disconnect', () => {
        console.log('🔌 Client disconnected from Gateway:', clientSocket.id);
      });
    });
  }

  setupServiceConnections() {
    this.orderSocket.on('connect', () => {
      console.log('✅ Connected to Order Service socket.io');
    });

    this.orderSocket.on('new_order', (data) => {
      if (data.table_id) {
        this.io.to(`table_${data.table_id}`).emit('new_order', data);
      }
      this.io.to('kitchen').emit('new_order', data);
      this.io.emit('new_order', data);
    });

    this.orderSocket.on('order_status_updated', (data) => {
      if (data.table_id) {
        this.io.to(`table_${data.table_id}`).emit('order_status_updated', data);
      }
      this.io.emit('order_status_updated', data);
      if (data.status === 'Yêu cầu thanh toán') {
        this.io.to('cashier').emit('payment_request', data);
      }
    });

    this.kitchenSocket.on('connect', () => {
      console.log('✅ Connected to Kitchen Service socket.io');
    });

    this.kitchenSocket.on('queue_status_updated', (data) => {
      this.io.to('kitchen').emit('queue_status_updated', data);
    });

    this.kitchenSocket.on('new_order_items', (data) => {
      this.io.to('kitchen').emit('new_order_items', data);
    });

    this.kitchenSocket.on('completed_items_cleared', (data) => {
      this.io.to('kitchen').emit('completed_items_cleared', data);
    });

    this.kitchenSocket.on('queue_item_delivered', (data) => {
      this.io.to('kitchen').emit('queue_item_delivered', data);
      this.io.to(`table_${data.table_id}`).emit('order_item_delivered', data);
    });

    this.kitchenSocket.on('order_status_updated', (data) => {
      if (data.table_id) {
        this.io.to(`table_${data.table_id}`).emit('order_status_updated', data);
      }
      this.io.emit('order_status_updated', data);
    });

    this.tableSocket.on('connect', () => {
      console.log('✅ Connected to Table Service socket.io');
    });

    this.tableSocket.on('order_created', (data) => {
      this.io.to(`table_${data.table_id}`).emit('order_created', data);
      this.io.to('kitchen').emit('new_order', data);
    });

    this.tableSocket.on('buffet_order_created', (data) => {
      this.io.to(`table_${data.table_id}`).emit('buffet_order_created', data);
    });

    this.tableSocket.on('buffet_food_added', (data) => {
      this.io.to(`table_${data.table_id}`).emit('buffet_food_added', data);
      this.io.to('kitchen').emit('new_order_items', data);
    });

    this.paymentSocket.on('connect', () => {
      console.log('✅ Connected to Payment Service socket.io');
    });

    this.paymentSocket.on('payment_request', (data) => {
      this.io.to('cashier').emit('payment_request', data);
    });

    this.paymentSocket.on('payment_completed', (data) => {
      if (data.table_id) {
        this.io.to(`table_${data.table_id}`).emit('payment_completed', data);
      }
      this.io.emit('payment_completed', data);
      this.io.to('cashier').emit('payment_completed', data);
    });

    [this.orderSocket, this.kitchenSocket, this.tableSocket, this.paymentSocket].forEach((socket, index) => {
      const serviceNames = ['Order', 'Kitchen', 'Table', 'Payment'];
      socket.on('connect_error', (err) => {
        console.error(`❌ Failed to connect to ${serviceNames[index]} Service socket.io:`, err.message);
      });
      socket.on('disconnect', () => {
        console.warn(`⚠️ Disconnected from ${serviceNames[index]} Service socket.io`);
      });
    });
  }
}

module.exports = SocketManager;

