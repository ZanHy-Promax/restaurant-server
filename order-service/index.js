require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const routes = require('./routes');
const setupSocketIO = require('./services/socket');
const { db } = require('../shared');

const app = express();
const server = http.createServer(app);
const PORT = process.env.ORDER_SERVICE_PORT || 3003;

app.set("socketio", null);

const io = setupSocketIO(server);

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

app.use(routes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message:'Server error' });
});

db.connect().then(() => {
  server.listen(PORT, () => {
    console.log(`ORDER SERVICE RUNNING http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('❌ Không thể kết nối MongoDB:', err.message);
  process.exit(1);
});
