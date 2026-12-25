// =========================================
// 1. Geração do Buquê 3D em formato de cone
// (mais apertado em cima, mais aberto embaixo)
// =========================================
const bouquet = document.getElementById('bouquet');
const scene = document.getElementById('bouquet-scene');

const emojis = ['🌹', '🌷', '🌸', '❤️', '✨', '🌹', '🌸', '🌷', '✨'];
const layers = [
  { y: -135, radius: 14, count: 5, size: '24px' },
  { y: -100, radius: 30, count: 9, size: '23px' },
  { y: -62,  radius: 48, count: 13, size: '22px' },
  { y: -22,  radius: 68, count: 16, size: '21px' },
  { y: 20,   radius: 86, count: 20, size: '20px' },
  { y: 62,   radius: 102, count: 22, size: '19px' },
  { y: 104,  radius: 112, count: 24, size: '18px' }
];

layers.forEach((layer, layerIndex) => {
  for (let i = 0; i < layer.count; i++) {
    const angle = (360 / layer.count) * i + layerIndex * 11;
    const item = document.createElement('span');
    item.className = 'flower-item';
    item.textContent = emojis[(i + layerIndex * 3) % emojis.length];
    item.style.setProperty('--size', layer.size);

    item.style.transform = `
      translate(-50%, -50%)
      rotateY(${angle}deg)
      translateZ(${layer.radius}px)
      translateY(${layer.y}px)
    `;

    bouquet.appendChild(item);
  }
});

// Laço dourado/brilho discreto na base do buquê
const ribbon = document.createElement('span');
ribbon.className = 'flower-item';
ribbon.textContent = '🎀';
ribbon.style.setProperty('--size', '30px');
ribbon.style.transform = 'translate(-50%, -50%) translateY(138px) translateZ(18px)';
bouquet.appendChild(ribbon);

// Pausa no toque em dispositivos móveis
scene.addEventListener('click', () => {
  scene.classList.toggle('paused');
});

// =========================================
// 2. Efeito de Neve Leve (Canvas)
// =========================================
const canvas = document.getElementById('snow-canvas');
const ctx = canvas.getContext('2d');

let width = 0;
let height = 0;
const flakes = [];
const flakeCount = 55;

function resizeCanvas() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}

function createFlakes() {
  flakes.length = 0;
  for (let i = 0; i < flakeCount; i++) {
    flakes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.2 + 0.8,
      speedY: Math.random() * 0.7 + 0.3,
      speedX: Math.random() * 0.4 - 0.2,
      opacity: Math.random() * 0.5 + 0.25
    });
  }
}

function updateSnow() {
  ctx.clearRect(0, 0, width, height);

  for (const f of flakes) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 245, 248, ${f.opacity})`;
    ctx.fill();

    f.y += f.speedY;
    f.x += f.speedX;

    if (f.y > height) {
      f.y = -5;
      f.x = Math.random() * width;
    }
    if (f.x > width) f.x = 0;
    if (f.x < 0) f.x = width;
  }

  requestAnimationFrame(updateSnow);
}

window.addEventListener('resize', () => {
  resizeCanvas();
  createFlakes();
});

resizeCanvas();
createFlakes();
updateSnow();
