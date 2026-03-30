require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const routes = require('./routes');
const tablesController = require('./controllers/tables');
const { db } = require('../shared');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.TABLE_SERVICE_PORT || 3011;

app.use(cors());
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
);
app.use(morgan('dev'));
app.use(express.json());

// Middleware để đảm bảo tất cả JSON responses có charset=utf-8
app.use((req, res, next) => {
  const originalJson = res.json;
  res.json = function(data) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return originalJson.call(this, data);
  };
  next();
});

app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use('/public', express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  socket.on('join_table', (tableId) => {
    socket.join(`table_${tableId}`);
  });

  socket.on('disconnect', () => {
  });
});

app.use(routes);

setInterval(tablesController.updateTableStatusBasedOnKeys, 10000);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Đã xảy ra lỗi server' });
});

db.connect().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    const os = require('os');
    function getLocalIPAddress() {
      const interfaces = os.networkInterfaces();
      for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
          if (iface.family === 'IPv4' && !iface.internal) {
            return iface.address;
          }
        }
      }
      return 'localhost';
    }
    const localIP = getLocalIPAddress();
    console.log('Table Service đang chạy tại:');
    console.log(`  - Local:   http://localhost:${PORT}`);
    console.log(`  - Network: http://${localIP}:${PORT}`);
    console.log(`Web đặt món cho thiết bị khác: http://${localIP}:${PORT}/order?table_id=1`);
    console.log('⏰ Kiểm tra định kỳ trạng thái bàn: mỗi 10 giây');
  });
}).catch(err => {
  console.error('❌ Không thể kết nối MongoDB, table-service không khởi động:', err.message);
  process.exit(1);
});

