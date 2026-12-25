// =========================================================================
// 1. MOTOR 3D ASCII - BUQUÊ MATEMÁTICO REAL
// =========================================================================
const asciiPre = document.getElementById('ascii-bouquet');
const wrapper = document.getElementById('ascii-wrapper');
const fpsCounter = document.getElementById('fps-counter');

// Estrutura de partículas 3D para formar o buquê
let particles = [];

// Definição das cores em ANSI/CSS RGB
const PALETTE = {
  red: '#ff3355',
  rose: '#ff6699',
  pink: '#ff88aa',
  purple: '#b854ff',
  yellow: '#ffcc00',
  orange: '#ff8800',
  green: '#33cc55',
  darkGreen: '#228833',
  lightGreen: '#66ff88',
  stem: '#3a7d44',
  ribbon: '#ff2a6d',
  gold: '#ffd700',
  white: '#ffffff',
  bg: '#000000'
};

// Gerador de pontos 3D formando o buquê (Flores, Folhas, Papel, Caule, Laço)
function generateBouquet3D() {
  const pts = [];

  // AUX: Adiciona esfera/cúpula de flor
  function addFlower(cx, cy, cz, radius, colorName, chars, density = 140) {
    for (let i = 0; i < density; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      
      const r = radius * (0.8 + Math.random() * 0.25);
      const x = cx + r * Math.sin(phi) * Math.cos(theta);
      const y = cy + r * Math.sin(phi) * Math.sin(theta) * 0.9;
      const z = cz + r * Math.cos(phi);
      
      const char = chars[Math.floor(Math.random() * chars.length)];
      pts.push({ x, y, z, char, color: PALETTE[colorName], type: 'flower' });
    }
  }

  // AUX: Adiciona folha plana/curvada
  function addLeaf(cx, cy, cz, rx, ry, rz, angle, colorName, chars, count = 40) {
    for (let i = 0; i < count; i++) {
      const t = Math.random() * Math.PI;
      const w = (Math.random() - 0.5) * 2;
      const lx = Math.sin(t) * rx * w;
      const ly = (1 - Math.cos(t)) * ry * 0.5;
      const lz = (Math.random() - 0.5) * rz;

      // rotação básica da folha
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const rx_rot = lx * cosA - ly * sinA;
      const ry_rot = lx * sinA + ly * cosA;

      pts.push({
        x: cx + rx_rot,
        y: cy + ry_rot,
        z: cz + lz,
        char: chars[Math.floor(Math.random() * chars.length)],
        color: PALETTE[colorName],
        type: 'leaf'
      });
    }
  }

  // 1. FLORES PRINCIPAIS (Topo do buquê, em arco)
  // Flor Central Vermelha (Rosa principal)
  addFlower(0, -65, 0, 30, 'red', ['@', '#', '8', 'M', '%', 'W'], 260);
  addFlower(0, -78, 5, 20, 'rose', ['*', '%', '#', '@'], 120);

  // Flor Superior Esquerda (Tulipa/Rosa Rosa)
  addFlower(-32, -58, 22, 22, 'rose', ['#', '*', '%', '@', 'O'], 180);
  // Flor Superior Direita (Tulipa/Rosa Vermelha)
  addFlower(34, -56, 20, 22, 'red', ['@', '#', 'W', '%', '*'], 180);

  // Flor Amarela (Girassol / Crisântemo Esquerda)
  addFlower(-55, -40, -10, 24, 'yellow', ['*', 'O', '#', '8', 'w'], 190);
  // Flor Lilás/Roxa (Direita)
  addFlower(56, -38, -12, 23, 'purple', ['%', 'W', '#', 'M', '*'], 190);

  // Mini-flores adicionais para preenchimento
  addFlower(-22, -35, 30, 16, 'pink', ['*', '@', '#'], 90);
  addFlower(24, -34, 32, 16, 'orange', ['*', '#', 'O'], 90);
  addFlower(0, -32, 40, 14, 'yellow', ['+', '*', 'x'], 60);

  // 2. FOLHAS VERDES (Dispersas ao redor e abaixo das flores)
  addLeaf(-58, -15, 15, 22, 26, 12, -0.4, 'green', ['w', 'v', 'm', ';', '#'], 85);
  addLeaf(58, -15, 15, 22, 26, 12, 0.4, 'green', ['w', 'v', 'm', ';', '#'], 85);
  addLeaf(-35, -20, 35, 18, 20, 10, -0.2, 'lightGreen', ['m', 'v', ';', 's'], 65);
  addLeaf(35, -20, 35, 18, 20, 10, 0.2, 'lightGreen', ['m', 'v', ';', 's'], 65);
  addLeaf(-15, -15, 45, 14, 18, 8, 0.1, 'darkGreen', ['v', ';', 'w'], 50);
  addLeaf(15, -15, 45, 14, 18, 8, -0.1, 'darkGreen', ['v', ';', 'w'], 50);

  // 3. ENVOLTÓRIO / PAPEL DO BUQUÊ (Formato cônico que segura as flores)
  // Formato de cone aberto embaixo e que envolve o meio
  for (let y = -25; y < 65; y += 3) {
    const factor = (y - (-25)) / (65 - (-25)); // 0 a 1
    const radius = 62 * (1.0 - factor * 0.65); // mais largo em cima, mais estreito embaixo
    const count = Math.floor(radius * 1.5);
    
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      
      // Abre a frente para vermos os caules e flores, ou cria padrão rendado
      let char = '.';
      if (y > 15) char = ':';
      if (y > 35) char = ';';
      if (i % 3 === 0) char = '/';
      if (i % 3 === 1) char = '\\';
      if (i % 3 === 2) char = '|';

      pts.push({
        x, y, z,
        char,
        color: PALETTE.white,
        type: 'wrap',
        opacity: 0.5
      });
    }
  }

  // 4. CAULES (Feixes verticais descendo)
  for (let y = 30; y < 140; y += 4) {
    const spread = Math.max(4, 14 - (y - 30) * 0.08);
    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r = Math.random() * spread;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      
      pts.push({
        x, y, z,
        char: '|',
        color: PALETTE.stem,
        type: 'stem'
      });
    }
  }

  // 5. LAÇO DE FITA (No meio do feixe)
  const ribbonY = 62;
  const ribbonChars = ['#', '@', 'X', '=', '%'];
  // Nó central
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const r = 12 + Math.random() * 5;
    pts.push({
      x: Math.cos(theta) * r,
      y: ribbonY + (Math.random() - 0.5) * 8,
      z: Math.sin(theta) * r + 10,
      char: 'X',
      color: PALETTE.ribbon,
      type: 'ribbon'
    });
  }
  // Laços laterais (orelhas)
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 70; i++) {
      const t = (i / 70) * Math.PI * 2;
      const rx = side * (18 + Math.sin(t) * 16);
      const ry = ribbonY + Math.cos(t) * 12;
      const rz = Math.sin(t) * 6 + 12;
      pts.push({
        x: rx, y: ry, z: rz,
        char: ribbonChars[i % ribbonChars.length],
        color: PALETTE.ribbon,
        type: 'ribbon'
      });
    }
  }
  // Pontas caídas da fita
  for (let i = 0; i < 45; i++) {
    const t = i / 45;
    const side = i % 2 === 0 ? -1 : 1;
    pts.push({
      x: side * (8 + t * 15) + (Math.random() - 0.5) * 4,
      y: ribbonY + 8 + t * 42,
      z: 14 + (Math.random() - 0.5) * 4,
      char: 's',
      color: PALETTE.ribbon,
      type: 'ribbon'
    });
  }

  return pts;
}

particles = generateBouquet3D();

// Configurações de exibição do ASCII adaptativo
let cols = 68;
let rows = 46;
let charWidth = 6.2;
let charHeight = 11.2;

function adjustGridResolution() {
  const w = wrapper.clientWidth;
  if (w < 360) {
    cols = 48;
    rows = 38;
    asciiPre.style.fontSize = '7px';
    charWidth = 4.4;
    charHeight = 7.6;
  } else if (w < 440) {
    cols = 56;
    rows = 42;
    asciiPre.style.fontSize = '8.5px';
    charWidth = 5.2;
    charHeight = 9.0;
  } else {
    cols = 68;
    rows = 46;
    asciiPre.style.fontSize = '10px';
    charWidth = 6.0;
    charHeight = 10.5;
  }
}

window.addEventListener('resize', adjustGridResolution);
adjustGridResolution();

let angleY = 0;
let targetSpeed = 0.022;
let currentSpeed = 0.022;
let isPaused = false;

// Pausa no Hover/Toque
wrapper.addEventListener('mouseenter', () => targetSpeed = 0.002);
wrapper.addEventListener('mouseleave', () => targetSpeed = 0.022);
wrapper.addEventListener('touchstart', () => {
  isPaused = !isPaused;
  targetSpeed = isPaused ? 0.001 : 0.022;
});

let lastTime = performance.now();
let frames = 0;

// Loop de renderização 3D -> ASCII
function render3D() {
  currentSpeed += (targetSpeed - currentSpeed) * 0.1;
  angleY += currentSpeed;

  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);

  // Buffer de grade ASCII
  const gridChar = Array.from({ length: rows }, () => Array(cols).fill(' '));
  const gridColor = Array.from({ length: rows }, () => Array(cols).fill(''));
  const zBuffer = Array.from({ length: rows }, () => Array(cols).fill(-Infinity));

  const scaleX = cols / 150;
  const scaleY = rows / 260;

  const centerX = cols / 2;
  const centerY = rows / 2 + 1;

  for (let p of particles) {
    // Rotação em torno do eixo Y (
