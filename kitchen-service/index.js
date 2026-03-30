require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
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

const PORT = process.env.KITCHEN_SERVICE_PORT || 3004;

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
  socket.on('join_kitchen', () => {
    socket.join('kitchen');
  });

  socket.on('disconnect', () => {
  });
});

app.use(routes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Đã xảy ra lỗi server' });
});

db.connect().then(() => {
  server.listen(PORT, () => {
    console.log(`Kitchen Service đang chạy tại http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('❌ Không thể kết nối MongoDB:', err.message);
  process.exit(1);
});

