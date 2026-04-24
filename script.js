/* ══════════════════════════════════════════════════════════════
   ALEXA.SYS — VOX BIRTHDAY PROTOCOL
   script.js — Interactividad, animaciones y efectos
   ══════════════════════════════════════════════════════════════ */

'use strict';

/* ── Referencias DOM ── */
const bootScreen    = document.getElementById('boot-screen');
const mainPage      = document.getElementById('mainPage');
const progressBar   = document.getElementById('progressBar');
const progressText  = document.getElementById('progressText');
const welcomeMsg    = document.getElementById('welcomeMsg');
const bgMusic       = document.getElementById('bgMusic');
const musicBtn      = document.getElementById('musicBtn');
const musicIcon     = document.getElementById('musicIcon');
const musicLabel    = document.getElementById('musicLabel');
const dynamicMsg    = document.getElementById('dynamicMessage');
const partyBtn      = document.getElementById('partyBtn');
const canvas        = document.getElementById('particleCanvas');
const ctx           = canvas ? canvas.getContext('2d') : null;

/* ── Estado de la app ── */
let partyMode    = false;
let musicPlaying = false;
let msgIndex     = 0;
let particles    = [];

/* ══════════════════════════════════════════════════════════════
   1. 🖥️  SECUENCIA DE BOOT
   ══════════════════════════════════════════════════════════════ */

/** Retraso tipo promesa */
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runBootSequence() {
  // 1. Mostrar líneas de terminal una por una
  const lines = ['tLine1','tLine2','tLine3','tLine4'];
  for (let i = 0; i < lines.length; i++) {
    await wait(600 + i * 500);
    const el = document.getElementById(lines[i]);
    if (el) el.classList.add('visible');
  }

  // 2. Animar barra de progreso
  await wait(200);
  await animateProgress();

  // 3. Mostrar mensaje de bienvenida
  await wait(400);
  if (welcomeMsg) welcomeMsg.classList.add('show');

  // 4. Efecto de encendido (flicker) y transición
  await wait(1200);
  await tvTurnOn();
}

async function animateProgress() {
  return new Promise(resolve => {
    let pct = 0;
    const step = () => {
      pct += Math.random() * 3 + 1;
      if (pct >= 100) pct = 100;
      if (progressBar)  progressBar.style.width  = pct + '%';
      if (progressText) progressText.textContent = Math.round(pct) + '%';
      if (pct < 100) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

async function tvTurnOn() {
  // Flicker rápido tipo TV encendiéndose
  const flickers = [0, 1, 0, 1, 0, 1, 0.5, 1, 0.3, 1, 0, 1];
  for (const op of flickers) {
    if (bootScreen) bootScreen.style.opacity = op;
    await wait(60);
  }
  // Fade out final
  if (bootScreen) bootScreen.classList.add('fade-out');
  await wait(900);
  // Mostrar página principal
  if (mainPage) {
    mainPage.classList.remove('hidden');
    initMainPage();
  }
}

/* ══════════════════════════════════════════════════════════════
   2. 🌐  INICIALIZAR PÁGINA PRINCIPAL
   ══════════════════════════════════════════════════════════════ */

function initMainPage() {
  setupCanvas();
  startParticles();
  setupScrollObserver();
  addInterferenceOverlay();
  createStaticNoise();   // también usada en el boot
}

/* ══════════════════════════════════════════════════════════════
   3. ✨  PARTÍCULAS FLOTANTES (canvas)
   ══════════════════════════════════════════════════════════════ */

function setupCanvas() {
  if (!canvas) return;
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}

class Particle {
  constructor() {
    this.reset(true);
  }

  reset(init = false) {
    this.x    = Math.random() * (canvas ? canvas.width  : window.innerWidth);
    this.y    = init
      ? Math.random() * (canvas ? canvas.height : window.innerHeight)
      : (canvas ? canvas.height : window.innerHeight) + 10;
    this.size = Math.random() * 2.5 + 0.5;
    this.speedY = -(Math.random() * 0.6 + 0.2);
    this.speedX = (Math.random() - 0.5) * 0.3;
    this.life   = 1;
    this.decay  = Math.random() * 0.003 + 0.001;
    // Colores neón al azar
    const colors = [
      'rgba(255,0,85,',
      'rgba(0,207,255,',
      'rgba(162,0,255,',
      'rgba(0,255,224,',
      'rgba(255,45,120,',
    ];
    this.color = colors[Math.floor(Math.random() * colors.length)];
  }

  update() {
    this.x    += this.speedX;
    this.y    += this.speedY;
    this.life -= this.decay;
    if (this.life <= 0 || this.y < -10) this.reset();
  }

  draw() {
    if (!ctx) return;
    ctx.save();
    ctx.globalAlpha = this.life * 0.8;
    ctx.fillStyle   = this.color + this.life + ')';
    ctx.shadowColor = this.color + '1)';
    ctx.shadowBlur  = this.size * 4;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function startParticles() {
  if (!canvas || !ctx) return;

  // Crear partículas iniciales
  const count = Math.min(120, Math.floor(window.innerWidth / 10));
  for (let i = 0; i < count; i++) particles.push(new Particle());

  animateParticles();
}

function animateParticles() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => { p.update(); p.draw(); });

  // En modo fiesta, más partículas y más rápidas
  if (partyMode) {
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = `hsl(${Date.now() / 30 % 360}, 100%, 50%)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  requestAnimationFrame(animateParticles);
}

/* ══════════════════════════════════════════════════════════════
   4. 👁️  SCROLL OBSERVER — Reveal de secciones
   ══════════════════════════════════════════════════════════════ */

function setupScrollObserver() {
  const sections = document.querySelectorAll('.section');
  if (!sections.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target); // solo una vez
      }
    });
  }, { threshold: 0.12 });

  sections.forEach(sec => observer.observe(sec));
}

/* ══════════════════════════════════════════════════════════════
   5. 💬  MENSAJES DINÁMICOS
   ══════════════════════════════════════════════════════════════ */

const messages = [
  'Hoy es tu día Alexa 💖',
  '¡El universo celebra contigo! ✨',
  'Eres absolutamente increíble, Alexa 🌟',
  'Que este año sea el mejor de todos 🎂',
  '¡Feliz cumpleaños desde el infierno con amor! 💜',
  'Tu existencia ilumina cada pantalla 🖥️',
  'Sistema de amor: ACTIVADO ❤️‍🔥',
  '¡Sigue siendo tan tú como siempre! 👑',
  'VOX.SYS te desea un cumpleaños épico 🎉',
  '¡La señal de tu cumpleaños llega a todo el universo! 📡',
];

function nextMessage() {
  if (!dynamicMsg) return;
  msgIndex = (msgIndex + 1) % messages.length;

  // Fade out → cambiar texto → fade in
  dynamicMsg.style.opacity = '0';
  setTimeout(() => {
    dynamicMsg.textContent = messages[msgIndex];
    dynamicMsg.style.opacity = '1';
  }, 300);
}

/* ══════════════════════════════════════════════════════════════
   6. 🎉  MODO FIESTA
   ══════════════════════════════════════════════════════════════ */

function togglePartyMode() {
  partyMode = !partyMode;
  document.body.classList.toggle('party-mode', partyMode);

  // Actualizar botón
  if (partyBtn) {
    const label = partyBtn.querySelector('.btn-label');
    const icon  = partyBtn.querySelector('.btn-icon');
    if (partyMode) {
      label.textContent = 'DESACTIVAR MODO FIESTA';
      icon.textContent  = '🎊';
      partyBtn.style.borderColor = 'var(--neon-purple)';
      partyBtn.style.boxShadow   = '0 0 25px var(--neon-purple)';
    } else {
      label.textContent = 'ACTIVAR MODO FIESTA';
      icon.textContent  = '🎉';
      partyBtn.style.borderColor = '';
      partyBtn.style.boxShadow   = '';
    }
  }

  // En modo fiesta: más partículas
  if (partyMode) {
    for (let i = 0; i < 60; i++) particles.push(new Particle());
    triggerGlitch();
  } else {
    // Reducir partículas al extra
    particles = particles.slice(0, 120);
  }
}

/* ══════════════════════════════════════════════════════════════
   7. 🎵  MÚSICA
   ══════════════════════════════════════════════════════════════ */

function toggleMusic() {
  if (!bgMusic) return;

  if (!musicPlaying) {
    bgMusic.play().then(() => {
      musicPlaying = true;
      if (musicIcon)  musicIcon.textContent  = '🔊';
      if (musicLabel) musicLabel.textContent = 'PAUSAR MÚSICA';
      musicBtn.style.borderColor = 'var(--neon-teal)';
      musicBtn.style.boxShadow   = '0 0 20px var(--neon-teal)';
    }).catch(() => {
      // Sin archivo de audio — aviso amigable en consola
      console.info('[VOX.SYS] Coloca tu música en audio/birthday.mp3');
    });
  } else {
    bgMusic.pause();
    musicPlaying = false;
    if (musicIcon)  musicIcon.textContent  = '🔇';
    if (musicLabel) musicLabel.textContent = 'REPRODUCIR MÚSICA';
    musicBtn.style.borderColor = '';
    musicBtn.style.boxShadow   = '';
  }
}

/* ══════════════════════════════════════════════════════════════
   8. ⚡  INTERFERENCIA / GLITCH INTENSO
   ══════════════════════════════════════════════════════════════ */

function addInterferenceOverlay() {
  const overlay = document.createElement('div');
  overlay.className = 'interference-overlay';
  overlay.id = 'interferenceOverlay';
  document.body.appendChild(overlay);
}

function triggerGlitch() {
  const overlay = document.getElementById('interferenceOverlay');
  if (overlay) {
    overlay.classList.remove('active');
    // Forzar reflow para reiniciar animación
    void overlay.offsetWidth;
    overlay.classList.add('active');
    setTimeout(() => overlay.classList.remove('active'), 1300);
  }

  // Glitch temporal en el título
  const hero = document.getElementById('heroSection');
  if (hero) {
    hero.classList.add('glitch-intense');
    setTimeout(() => hero.classList.remove('glitch-intense'), 1200);
  }

  // Sonido de glitch (opcional)
  const glitchSound = document.getElementById('glitchSound');
  if (glitchSound) {
    glitchSound.currentTime = 0;
    glitchSound.play().catch(() => {});
  }
}

/* ══════════════════════════════════════════════════════════════
   9. 📺  RUIDO ESTÁTICO (boot + fondo)
   ══════════════════════════════════════════════════════════════ */

function createStaticNoise() {
  const el = document.getElementById('staticNoise');
  if (!el) return;

  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width  = 256;
  noiseCanvas.height = 256;
  const nc = noiseCanvas.getContext('2d');

  function drawNoise() {
    const img = nc.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const val = Math.random() > 0.5 ? 255 : 0;
      img.data[i]   = val;
      img.data[i+1] = val;
      img.data[i+2] = val;
      img.data[i+3] = 30; // muy transparente
    }
    nc.putImageData(img, 0, 0);
    el.style.backgroundImage = `url(${noiseCanvas.toDataURL()})`;
    requestAnimationFrame(drawNoise);
  }
  drawNoise();
}

/* ══════════════════════════════════════════════════════════════
   10. 🚀  ARRANQUE
   ══════════════════════════════════════════════════════════════ */

// Iniciar ruido estático del boot inmediatamente
createStaticNoise();

// Arrancar la secuencia de boot cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  runBootSequence();
});

// Exponer funciones globales al HTML (onclick)
window.nextMessage   = nextMessage;
window.togglePartyMode = togglePartyMode;
window.toggleMusic   = toggleMusic;
window.triggerGlitch = triggerGlitch;