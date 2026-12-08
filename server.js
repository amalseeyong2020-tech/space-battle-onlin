const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const players = new Map();
const WORLD = { width: 900, height: 600 };

io.on("connection", (socket) => {
  players.set(socket.id, {
    id: socket.id,
    name: "นักบิน",
    x: 120 + Math.random() * 660,
    y: 100 + Math.random() * 400,
    angle: 0,
    score: 0,
    color: `hsl(${Math.floor(Math.random() * 360)}, 85%, 65%)`
  });

  socket.emit("welcome", { id: socket.id, world: WORLD });
  io.emit("players", [...players.values()]);

  socket.on("move", (data) => {
    const p = players.get(socket.id);
    if (!p || !data) return;

    // รับเฉพาะค่าตัวเลข และจำกัดตำแหน่งให้อยู่ในสนาม
    if (Number.isFinite(data.x)) p.x = Math.max(20, Math.min(WORLD.width - 20, data.x));
    if (Number.isFinite(data.y)) p.y = Math.max(20, Math.min(WORLD.height - 20, data.y));
    if (Number.isFinite(data.angle)) p.angle = data.angle;
    if (typeof data.name === "string") {
      p.name = data.name.trim().slice(0, 14) || "นักบิน";
    }
    socket.broadcast.emit("playerMoved", p);
  });

  socket.on("shoot", (data) => {
    const p = players.get(socket.id);
    if (!p || !data || !Number.isFinite(data.x) ||
        !Number.isFinite(data.y) || !Number.isFinite(data.angle)) return;

    // ส่งภาพกระสุนให้ผู้เล่นคนอื่นเห็น (กระสุนเป็นเอฟเฟกต์ในเกม)
    socket.broadcast.emit("shot", {
      id: socket.id,
      x: Math.max(0, Math.min(WORLD.width, data.x)),
      y: Math.max(0, Math.min(WORLD.height, data.y)),
      angle: data.angle
    });
  });

  socket.on("disconnect", () => {
    players.delete(socket.id);
    io.emit("players", [...players.values()]);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Space Battle Online running on port ${PORT}`);
});
