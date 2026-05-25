const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const W = canvas.width;
const H = canvas.height;
const GRAVITY = 0.5;

// === PAINT LAYER ===
const paintCanvas = document.createElement("canvas");
paintCanvas.width = W;
paintCanvas.height = H;
const pc = paintCanvas.getContext("2d");

// === CENÁRIO ===
const ground = { x: 0, y: H - 60, width: W, height: 60 };

const platforms = [
    { x: 150, y: H - 200, width: 220, height: 20 },
    { x: 550, y: H - 280, width: 220, height: 20 },
    { x: 350, y: H - 380, width: 180, height: 20 },
    { x: 850, y: H - 220, width: 200, height: 20 },
    { x: 100, y: H - 400, width: 160, height: 20 },
    { x: 720, y: H - 420, width: 180, height: 20 },
];

// === JOGADORES ===
const p1 = {
    x: 120, y: 200,
    radius: 18,
    color: "#3498db",
    dx: 0, dy: 0,
    speed: 5,
    jumps: 0,
    id: 1
};

const p2 = {
    x: 350, y: 200,
    radius: 18,
    color: "#2ecc71",
    dx: 0, dy: 0,
    speed: 5,
    jumps: 0,
    id: 2
};

// === BOMBAS ===
const bombs = [];
let bombTimer = 0;

function spawnBomb() {
    const margin = 80;
    bombs.push({
        x: margin + Math.random() * (W - margin * 2),
        y: margin + Math.random() * (H - ground.height - margin * 2),
        radius: 14
    });
}

function updateBombs() {
    bombTimer++;
    if (bombTimer > 150) {
        bombTimer = 0;
        spawnBomb();
    }

    for (let i = bombs.length - 1; i >= 0; i--) {
        const b = bombs[i];

        [p1, p2].forEach(player => {
            const dx = player.x - b.x;
            const dy = player.y - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < player.radius + b.radius) {
                explodeBomb(b, player);
                bombs.splice(i, 1);
            }
        });
    }
}

function explodeBomb(bomb, player) {
    const r = 130 + Math.random() * 60;

    // Círculo principal de tinta
    const grad = pc.createRadialGradient(bomb.x, bomb.y, 0, bomb.x, bomb.y, r);
    grad.addColorStop(0, player.color);
    grad.addColorStop(1, player.color + "00");
    pc.globalAlpha = 0.9;
    pc.fillStyle = grad;
    pc.beginPath();
    pc.arc(bomb.x, bomb.y, r, 0, Math.PI * 2);
    pc.fill();
    pc.globalAlpha = 1;

    // Respingos
    for (let i = 0; i < 22; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 20 + Math.random() * r * 0.85;
        const pr = 5 + Math.random() * 12;
        pc.globalAlpha = 0.5 + Math.random() * 0.4;
        pc.fillStyle = player.color;
        pc.beginPath();
        pc.arc(
            bomb.x + Math.cos(angle) * dist,
            bomb.y + Math.sin(angle) * dist,
            pr, 0, Math.PI * 2
        );
        pc.fill();
    }
    pc.globalAlpha = 1;

    // Flash visual
    explosions.push({
        x: bomb.x, y: bomb.y,
        r, color: player.color,
        life: 30, maxLife: 30
    });
}

// === EXPLOSÕES VISUAIS ===
const explosions = [];

function drawExplosions() {
    for (let i = explosions.length - 1; i >= 0; i--) {
        const e = explosions[i];
        const prog = e.life / e.maxLife;
        c.globalAlpha = prog * 0.55;
        const g = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * (1.1 - prog * 0.1));
        g.addColorStop(0, "#fff");
        g.addColorStop(0.3, e.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(e.x, e.y, e.r * (1.1 - prog * 0.1), 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
        e.life--;
        if (e.life <= 0) explosions.splice(i, 1);
    }
}

// === INPUT ===
const keys = {};

addEventListener("keydown", e => {
    keys[e.key] = true;
    if (e.key === "w" && p1.jumps < 2) { p1.dy = -11; p1.jumps++; }
    if (e.key === "ArrowUp" && p2.jumps < 2) { p2.dy = -11; p2.jumps++; }
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
});

addEventListener("keyup", e => { keys[e.key] = false; });

// === MOVIMENTO ===
function movement() {
    if (keys["a"]) p1.dx = -p1.speed;
    else if (keys["d"]) p1.dx = p1.speed;
    else p1.dx = 0;

    if (keys["ArrowLeft"]) p2.dx = -p2.speed;
    else if (keys["ArrowRight"]) p2.dx = p2.speed;
    else p2.dx = 0;
}

// === FÍSICA ===
function collision(player, obj) {
    const bottom = player.y + player.radius;
    if (
        bottom <= obj.y + player.dy &&
        bottom + player.dy >= obj.y &&
        player.x + player.radius > obj.x &&
        player.x - player.radius < obj.x + obj.width
    ) {
        player.dy = 0;
        player.y = obj.y - player.radius;
        player.jumps = 0;
    }
}

function physics(player) {
    player.dy += GRAVITY;
    player.x += player.dx;
    player.y += player.dy;

    collision(player, ground);
    platforms.forEach(p => collision(player, p));

    if (player.x - player.radius < 0) player.x = player.radius;
    if (player.x + player.radius > W) player.x = W - player.radius;
    if (player.y - player.radius < 0) { player.y = player.radius; player.dy = 0; }

    // Rastro de tinta
    pc.globalAlpha = 0.65;
    pc.fillStyle = player.color;
    pc.beginPath();
    pc.arc(player.x, player.y, player.radius * 0.55, 0, Math.PI * 2);
    pc.fill();
    pc.globalAlpha = 1;
}

// === DESENHO ===
function drawBombs() {
    bombs.forEach(b => {
        c.beginPath();
        c.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        c.fillStyle = "#888";
        c.fill();
    });
}

function drawPlayer(player) {
    c.beginPath();
    c.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    c.fillStyle = player.color;
    c.fill();
}

function drawScenario() {
    c.fillStyle = "#1a1a1a";
    c.fillRect(0, 0, W, H);

    // Grade sutil
    c.strokeStyle = "rgba(255,255,255,0.03)";
    c.lineWidth = 1;
    for (let x = 0; x < W; x += 60) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    }
    for (let y = 0; y < H; y += 60) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }

    // Camada de tinta
    c.drawImage(paintCanvas, 0, 0);

    // Chão
    c.fillStyle = "#2e2e2e";
    c.fillRect(ground.x, ground.y, ground.width, ground.height);
    c.fillStyle = "#444";
    c.fillRect(ground.x, ground.y, ground.width, 5);

    // Plataformas
    platforms.forEach(p => {
        c.fillStyle = "#333";
        c.fillRect(p.x, p.y, p.width, p.height);
        c.fillStyle = "#555";
        c.fillRect(p.x, p.y, p.width, 5);
    });
}

// === PLACAR ===
let scoreTimer = 0;

function countPaint() {
    const data = pc.getImageData(0, 0, W, H).data;
    let p1px = 0, p2px = 0;
    for (let i = 0; i < data.length; i += 16) {
        if (data[i] > 80 && data[i + 2] > 150) p1px++;
        else if (data[i + 1] > 150 && data[i + 2] < 80) p2px++;
    }
    const total = p1px + p2px || 1;
    return {
        p1: Math.round(p1px / total * 100),
        p2: Math.round(p2px / total * 100)
    };
}

function updateScore() {
    scoreTimer++;
    if (scoreTimer > 60) {
        scoreTimer = 0;
        const s = countPaint();
        document.getElementById("s1").textContent = "🔵 P1: " + s.p1 + "%";
        document.getElementById("s2").textContent = "🟢 P2: " + s.p2 + "%";
    }
}

// === LOOP PRINCIPAL ===
function animate() {
    requestAnimationFrame(animate);
    drawScenario();
    movement();
    physics(p1);
    physics(p2);
    updateBombs();
    drawExplosions();
    drawBombs();
    drawPlayer(p1);
    drawPlayer(p2);
    updateScore();
}

animate();