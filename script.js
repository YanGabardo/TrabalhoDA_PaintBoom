const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const L = canvas.width;
const A = canvas.height;
const GRAVIDADE = 0.5;

// Camada de tinta
const canvasTinta = document.createElement("canvas");
canvasTinta.width = L;
canvasTinta.height = A;
const ct = canvasTinta.getContext("2d");

// Cenário
const chao = { x: 0, y: A - 60, width: L, height: 60 };

const plataformas = [
    { x: 150, y: A - 200, width: 220, height: 20 },
    { x: 550, y: A - 280, width: 220, height: 20 },
    { x: 350, y: A - 380, width: 180, height: 20 },
    { x: 850, y: A - 220, width: 200, height: 20 },
    { x: 100, y: A - 400, width: 160, height: 20 },
    { x: 720, y: A - 420, width: 180, height: 20 },
];

// Jogadores
const j1 = {
    x: 120, y: 200,
    raio: 18,
    cor: "#3498db",
    dx: 0, dy: 0,
    velocidade: 5,
    pulos: 0,
    id: 1
};

const j2 = {
    x: 350, y: 200,
    raio: 18,
    cor: "#2ecc71",
    dx: 0, dy: 0,
    velocidade: 5,
    pulos: 0,
    id: 2
};

// Bombas
const bombas = [];
let temporizadorBomba = 0;

// Tempo de jogo
const TEMPO_TOTAL = 45;
let tempoRestante = TEMPO_TOTAL;
let jogoAtivo = true;
let ultimoSegundo = Date.now();

function atualizarTimer() {
    if (!jogoAtivo) return;

    const agora = Date.now();
    if (agora - ultimoSegundo >= 1000) {
        ultimoSegundo = agora;
        tempoRestante--;

        const elTimer = document.getElementById("timer");
        elTimer.textContent = tempoRestante;

        if (tempoRestante <= 10) {
            elTimer.classList.add("urgente");
        }

        if (tempoRestante <= 0) {
            encerrarJogo();
        }
    }
}

function encerrarJogo() {
    jogoAtivo = false;
    const s = contarTinta();

    const titulo = document.getElementById("titulo-fim");
    const resultado = document.getElementById("resultado-fim");

    if (s.j1 > s.j2) {
        titulo.textContent = "🔵 Jogador 1 Venceu!";
        resultado.textContent = "P1: " + s.j1 + "%  ×  P2: " + s.j2 + "%";
    } else if (s.j2 > s.j1) {
        titulo.textContent = "🟢 Jogador 2 Venceu!";
        resultado.textContent = "P1: " + s.j1 + "%  ×  P2: " + s.j2 + "%";
    } else {
        titulo.textContent = "🎨 Empate!";
        resultado.textContent = "P1: " + s.j1 + "%  ×  P2: " + s.j2 + "%";
    }

    document.getElementById("tela-fim").classList.add("visivel");
}

function reiniciarJogo() {
    // Limpa a tinta
    ct.clearRect(0, 0, L, A);

    // Reseta jogadores
    j1.x = 120; j1.y = 200; j1.dx = 0; j1.dy = 0; j1.pulos = 0;
    j2.x = 350; j2.y = 200; j2.dx = 0; j2.dy = 0; j2.pulos = 0;

    // Reseta bombas
    bombas.length = 0;
    temporizadorBomba = 0;
    explosoes.length = 0;

    // Reseta timer
    tempoRestante = TEMPO_TOTAL;
    ultimoSegundo = Date.now();
    jogoAtivo = true;

    const elTimer = document.getElementById("timer");
    elTimer.textContent = TEMPO_TOTAL;
    elTimer.classList.remove("urgente");

    document.getElementById("s1").textContent = "🔵 P1: 0%";
    document.getElementById("s2").textContent = "🟢 P2: 0%";
    document.getElementById("tela-fim").classList.remove("visivel");
}

function gerarBomba() {
    const margem = 80;
    bombas.push({
        x: margem + Math.random() * (L - margem * 2),
        y: margem + Math.random() * (A - chao.height - margem * 2),
        raio: 14
    });
}

function atualizarBombas() {
    if (!jogoAtivo) return;

    temporizadorBomba++;
    if (temporizadorBomba > 150) {
        temporizadorBomba = 0;
        gerarBomba();
    }

    for (let i = bombas.length - 1; i >= 0; i--) {
        const b = bombas[i];

        [j1, j2].forEach(jogador => {
            const dx = jogador.x - b.x;
            const dy = jogador.y - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < jogador.raio + b.raio) {
                explodirBomba(b, jogador);
                bombas.splice(i, 1);
            }
        });
    }
}

function explodirBomba(bomba, jogador) {
    const r = 130 + Math.random() * 60;

    const grad = ct.createRadialGradient(bomba.x, bomba.y, 0, bomba.x, bomba.y, r);
    grad.addColorStop(0, jogador.cor);
    grad.addColorStop(1, jogador.cor + "00");
    ct.globalAlpha = 0.9;
    ct.fillStyle = grad;
    ct.beginPath();
    ct.arc(bomba.x, bomba.y, r, 0, Math.PI * 2);
    ct.fill();
    ct.globalAlpha = 1;

    for (let i = 0; i < 22; i++) {
        const angulo = Math.random() * Math.PI * 2;
        const dist = 20 + Math.random() * r * 0.85;
        const pr = 5 + Math.random() * 12;
        ct.globalAlpha = 0.5 + Math.random() * 0.4;
        ct.fillStyle = jogador.cor;
        ct.beginPath();
        ct.arc(
            bomba.x + Math.cos(angulo) * dist,
            bomba.y + Math.sin(angulo) * dist,
            pr, 0, Math.PI * 2
        );
        ct.fill();
    }
    ct.globalAlpha = 1;

    explosoes.push({
        x: bomba.x, y: bomba.y,
        r, cor: jogador.cor,
        vida: 30, vidaMax: 30
    });
}

// Explosões
const explosoes = [];

function desenharExplosoes() {
    for (let i = explosoes.length - 1; i >= 0; i--) {
        const e = explosoes[i];
        const prog = e.vida / e.vidaMax;
        c.globalAlpha = prog * 0.55;
        const g = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * (1.1 - prog * 0.1));
        g.addColorStop(0, "#fff");
        g.addColorStop(0.3, e.cor);
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(e.x, e.y, e.r * (1.1 - prog * 0.1), 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
        e.vida--;
        if (e.vida <= 0) explosoes.splice(i, 1);
    }
}

// Entrada de teclado
const teclas = {};

addEventListener("keydown", e => {
    teclas[e.key] = true;
    if (e.key === "w" && j1.pulos < 2 && jogoAtivo) { j1.dy = -11; j1.pulos++; }
    if (e.key === "ArrowUp" && j2.pulos < 2 && jogoAtivo) { j2.dy = -11; j2.pulos++; }
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
});

addEventListener("keyup", e => { teclas[e.key] = false; });

// Movimento
function moverJogadores() {
    if (!jogoAtivo) return;

    if (teclas["a"]) j1.dx = -j1.velocidade;
    else if (teclas["d"]) j1.dx = j1.velocidade;
    else j1.dx = 0;

    if (teclas["ArrowLeft"]) j2.dx = -j2.velocidade;
    else if (teclas["ArrowRight"]) j2.dx = j2.velocidade;
    else j2.dx = 0;
}

// Colisão
function verificarColisao(jogador, obj) {
    const base = jogador.y + jogador.raio;
    if (
        base <= obj.y + jogador.dy &&
        base + jogador.dy >= obj.y &&
        jogador.x + jogador.raio > obj.x &&
        jogador.x - jogador.raio < obj.x + obj.width
    ) {
        jogador.dy = 0;
        jogador.y = obj.y - jogador.raio;
        jogador.pulos = 0;
    }
}

// Física
function aplicarFisica(jogador) {
    if (!jogoAtivo) return;

    jogador.dy += GRAVIDADE;
    jogador.x += jogador.dx;
    jogador.y += jogador.dy;

    verificarColisao(jogador, chao);
    plataformas.forEach(p => verificarColisao(jogador, p));

    if (jogador.x - jogador.raio < 0) jogador.x = jogador.raio;
    if (jogador.x + jogador.raio > L) jogador.x = L - jogador.raio;
    if (jogador.y - jogador.raio < 0) { jogador.y = jogador.raio; jogador.dy = 0; }

    // Rastro de tinta
    ct.globalAlpha = 0.65;
    ct.fillStyle = jogador.cor;
    ct.beginPath();
    ct.arc(jogador.x, jogador.y, jogador.raio * 0.55, 0, Math.PI * 2);
    ct.fill();
    ct.globalAlpha = 1;
}

// Desenhar bombas
function desenharBombas() {
    bombas.forEach(b => {
        c.beginPath();
        c.arc(b.x, b.y, b.raio, 0, Math.PI * 2);
        c.fillStyle = "#888";
        c.fill();
    });
}

// Desenhar jogador
function desenharJogador(jogador) {
    c.beginPath();
    c.arc(jogador.x, jogador.y, jogador.raio, 0, Math.PI * 2);
    c.fillStyle = jogador.cor;
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = 3;
    c.stroke();
}

// Desenhar cenário
function desenharCenario() {
    c.fillStyle = "#1a1a1a";
    c.fillRect(0, 0, L, A);

    c.strokeStyle = "rgba(255,255,255,0.03)";
    c.lineWidth = 1;
    for (let x = 0; x < L; x += 60) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, A); c.stroke();
    }
    for (let y = 0; y < A; y += 60) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(L, y); c.stroke();
    }

    c.drawImage(canvasTinta, 0, 0);

    c.fillStyle = "#2e2e2e";
    c.fillRect(chao.x, chao.y, chao.width, chao.height);
    c.fillStyle = "#444";
    c.fillRect(chao.x, chao.y, chao.width, 5);

    plataformas.forEach(p => {
        c.fillStyle = "#333";
        c.fillRect(p.x, p.y, p.width, p.height);
        c.fillStyle = "#555";
        c.fillRect(p.x, p.y, p.width, 5);
    });
}

// Placar
let temporizadorPlacar = 0;

function contarTinta() {
    const dados = ct.getImageData(0, 0, L, A).data;
    let px1 = 0, px2 = 0;
    for (let i = 0; i < dados.length; i += 16) {
        if (dados[i] > 80 && dados[i + 2] > 150) px1++;
        else if (dados[i + 1] > 150 && dados[i + 2] < 80) px2++;
    }
    const total = px1 + px2 || 1;
    return {
        j1: Math.round(px1 / total * 100),
        j2: Math.round(px2 / total * 100)
    };
}

function atualizarPlacar() {
    if (!jogoAtivo) return;
    temporizadorPlacar++;
    if (temporizadorPlacar > 60) {
        temporizadorPlacar = 0;
        const s = contarTinta();
        document.getElementById("s1").textContent = "🔵 P1: " + s.j1 + "%";
        document.getElementById("s2").textContent = "🟢 P2: " + s.j2 + "%";
    }
}

// Loop principal
function animar() {
    requestAnimationFrame(animar);
    desenharCenario();
    moverJogadores();
    aplicarFisica(j1);
    aplicarFisica(j2);
    atualizarBombas();
    desenharExplosoes();
    desenharBombas();
    desenharJogador(j1);
    desenharJogador(j2);
    atualizarPlacar();
    atualizarTimer();
}

animar();