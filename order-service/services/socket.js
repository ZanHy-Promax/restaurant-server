const socketIo = require('socket.io');

function setupSocketIO(server) {
  const io = socketIo(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join_table", tableId => socket.join(`table_${tableId}`));
    socket.on("leave_table", tableId => socket.leave(`table_${tableId}`));
    socket.on("disconnect", () => console.log("Client disconnected:", socket.id));
  });

  return io;
}

module.exports = setupSocketIO;

