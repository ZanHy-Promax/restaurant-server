require('dotenv').config({ path: '../.env' });
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const socketIo = require('socket.io');
const routes = require('./routes');
const { db } = require('../shared');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use(cors());
app.use(helmet());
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

io.on('connection', (socket) => {
  console.log('💰 Payment Service: Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('💰 Payment Service: Client disconnected:', socket.id);
  });
});

app.use(routes);

const PORT = process.env.PAYMENT_SERVICE_PORT || 3008;

db.connect().then(() => {
  server.listen(PORT, () => {
    console.log(`Payment Service chạy tại http://localhost:${PORT}`);
    console.log(`Socket.IO server đang lắng nghe tại http://localhost:${PORT}/socket.io/`);
  });
}).catch(err => {
  console.error('❌ Không thể kết nối MongoDB:', err.message);
  process.exit(1);
});

