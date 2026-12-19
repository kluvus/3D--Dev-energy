import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BRANDS, DRINKS } from './data.js';

// ============================================================
// 1. ПРОЦЕДУРНЫЙ АУДИОДВИЖОК (Web Audio API)
// ============================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.fizzSource = null;
    this.fizzGain = null;
    this.bubbleTimer = null;
    this.isFizzing = false;
  }

  ensureContext() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.7;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this.createNoiseBuffer(2.0);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
    }
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.04);
    }
  }

  playClick() {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playSwitch() {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.8;
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.12);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.24);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.26);
    }

    const osc = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    g2.gain.setValueAtTime(0.18, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g2);
    g2.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playCanOpen() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;

    // 1. Металлический щелчок ключа (Clack + Ring)
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(2200, now);
    clickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.035);
    clickGain.gain.setValueAtTime(0.35, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    clickOsc.connect(clickGain);
    clickGain.connect(this.masterGain);
    clickOsc.start(now);
    clickOsc.stop(now + 0.05);

    const pingOsc = this.ctx.createOscillator();
    const pingGain = this.ctx.createGain();
    pingOsc.type = 'sine';
    pingOsc.frequency.setValueAtTime(3400, now + 0.015);
    pingOsc.frequency.exponentialRampToValueAtTime(2800, now + 0.12);
    pingGain.gain.setValueAtTime(0.12, now + 0.015);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    pingOsc.connect(pingGain);
    pingGain.connect(this.masterGain);
    pingOsc.start(now + 0.015);
    pingOsc.stop(now + 0.14);

    // 2. Пшик газов (Psshhh!)
    if (this.noiseBuffer) {
      const hiss = this.ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, now + 0.04);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(5800, now + 0.04);
      bp.frequency.exponentialRampToValueAtTime(2600, now + 0.65);

      const hissGain = this.ctx.createGain();
      hissGain.gain.setValueAtTime(0.001, now + 0.03);
      hissGain.gain.linearRampToValueAtTime(0.55, now + 0.08);
      hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

      hiss.connect(hp);
      hp.connect(bp);
      bp.connect(hissGain);
      hissGain.connect(this.masterGain);
      hiss.start(now + 0.03);
      hiss.stop(now + 0.75);
    }
  }

  playCanClose() {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  startFizzLoop() {
    if (!this.ensureContext() || this.isFizzing) return;
    this.isFizzing = true;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      this.fizzSource = this.ctx.createBufferSource();
      this.fizzSource.buffer = this.noiseBuffer;
      this.fizzSource.loop = true;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3400;

      this.fizzGain = this.ctx.createGain();
      this.fizzGain.gain.setValueAtTime(0.001, now);
      this.fizzGain.gain.linearRampToValueAtTime(0.075, now + 0.5);

      this.fizzSource.connect(hp);
      hp.connect(this.fizzGain);
      this.fizzGain.connect(this.masterGain);
      this.fizzSource.start(now);
    }

    const scheduleBubble = () => {
      if (!this.isFizzing) return;
      this.triggerBubblePop();
      const nextMs = 95 + Math.random() * 210;
      this.bubbleTimer = setTimeout(scheduleBubble, nextMs);
    };
    this.bubbleTimer = setTimeout(scheduleBubble, 180);
  }

  triggerBubblePop(intensity = 1.0) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 320 + Math.random() * 680;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.55 + Math.random() * 0.45), now + 0.055);

    const vol = Math.min(0.11, (0.025 + Math.random() * 0.035) * intensity);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  stopFizzLoop() {
    this.isFizzing = false;
    if (this.bubbleTimer) {
      clearTimeout(this.bubbleTimer);
      this.bubbleTimer = null;
    }
    if (this.fizzGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.fizzGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
    if (this.fizzSource) {
      const src = this.fizzSource;
      this.fizzSource = null;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {}
      }, 250);
    }
  }
}

// ============================================================
// 2. ПРОЦЕДУРНАЯ ГЕНЕРАЦИЯ ЭТИКЕТКИ (HTML5 Canvas)
// ============================================================
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function adjustHex(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = v => Math.max(0, Math.min(255, v));
  return `rgb(${clamp(r + amount)}, ${clamp(g + amount)}, ${clamp(b + amount)})`;
}

function drawPattern(ctx, W, H, drink, brand) {
  const pattern = brand.pattern;
  const sec = drink.secondaryColor;
  const acc = drink.accentColor;

  ctx.save();
  if (pattern === 'lightning') {
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = acc;
    for (let x = 0; x < W; x += 26) {
      for (let y = 80; y < H - 80; y += 26) {
        const radius = 2 + Math.sin(x * 0.01 + y * 0.015) * 1.8;
        if (radius > 1) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = sec;
    for (let i = 0; i < 6; i++) {
      const bx = 120 + i * 170;
      ctx.beginPath();
      ctx.moveTo(bx, 110);
      ctx.lineTo(bx + 65, 390);
      ctx.lineTo(bx + 15, 405);
      ctx.lineTo(bx + 85, 790);
      ctx.lineTo(bx - 15, 460);
      ctx.lineTo(bx + 28, 445);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'claw') {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = sec;
    for (let i = 0; i < 90; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * W, 90 + Math.random() * (H - 180), 2 + Math.random() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    const cx = W * 0.5;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = acc;
    ctx.shadowColor = acc;
    ctx.shadowBlur = 24;
    [-66, 0, 66].forEach((offset, idx) => {
      ctx.beginPath();
      const topY = 190 + (idx === 1 ? -15 : 15);
      const botY = 560 + (idx === 1 ? 15 : -10);
      ctx.moveTo(cx + offset - 22, topY);
      ctx.quadraticCurveTo(cx + offset + 12, (topY + botY) * 0.5, cx + offset - 8, botY);
      ctx.lineTo(cx + offset + 12, botY - 12);
      ctx.quadraticCurveTo(cx + offset + 32, (topY + botY) * 0.5, cx + offset + 8, topY + 12);
      ctx.closePath();
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  } else if (pattern === 'checkers') {
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.52, 0);
    ctx.lineTo(W * 0.34, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W * 0.68, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(W * 0.85, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = acc;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.41, 108, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'gorilla') {
    ctx.strokeStyle = acc;
    ctx.lineWidth = 18;
    ctx.globalAlpha = 0.32;
    for (let i = -3; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 140, 0);
      ctx.lineTo(i * 140 + 280, H);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.38, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = acc;
    ctx.lineWidth = 10;
    ctx.stroke();
  } else if (pattern === 'arcade') {
    ctx.strokeStyle = sec;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.25;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.moveTo(W * 0.54, 155);
    ctx.lineTo(W * 0.42, 410);
    ctx.lineTo(W * 0.51, 410);
    ctx.lineTo(W * 0.45, 620);
    ctx.lineTo(W * 0.61, 355);
    ctx.lineTo(W * 0.51, 355);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'speed') {
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#000000';
    for (let y = 0; y < H; y += 22) {
      for (let x = (y % 44 === 0 ? 0 : 11); x < W; x += 22) {
        ctx.fillRect(x, y, 10, 10);
      }
    }
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = acc;
    for (let i = 0; i < 3; i++) {
      const y = 200 + i * 75;
      ctx.beginPath();
      ctx.moveTo(W * 0.28, y);
      ctx.lineTo(W * 0.5, y - 55);
      ctx.lineTo(W * 0.72, y);
      ctx.lineTo(W * 0.72, y + 28);
      ctx.lineTo(W * 0.5, y - 27);
      ctx.lineTo(W * 0.28, y + 28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'circuit') {
    ctx.strokeStyle = acc;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < 14; i++) {
      const y = 130 + i * 56;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W * 0.22, y);
      ctx.lineTo(W * 0.3, y + (i % 2 === 0 ? 35 : -35));
      ctx.lineTo(W * 0.7, y + (i % 2 === 0 ? 35 : -35));
      ctx.lineTo(W * 0.78, y);
      ctx.lineTo(W, y);
      ctx.stroke();

      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.arc(W * 0.22, y, 7, 0, Math.PI * 2);
      ctx.arc(W * 0.78, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'crown') {
    ctx.strokeStyle = acc;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.55;
    ctx.strokeRect(48, 84, W - 96, H - 168);

    ctx.globalAlpha = 0.92;
    ctx.fillStyle = acc;
    const cx = W * 0.5;
    const cy = 230;
    ctx.beginPath();
    ctx.moveTo(cx - 85, cy + 45);
    ctx.lineTo(cx - 98, cy - 35);
    ctx.lineTo(cx - 42, cy + 5);
    ctx.lineTo(cx, cy - 55);
    ctx.lineTo(cx + 42, cy + 5);
    ctx.lineTo(cx + 98, cy - 35);
    ctx.lineTo(cx + 85, cy + 45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function generateLabelTextures(drink, brand) {
  const W = 1024;
  const H = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, adjustHex(drink.canColor, 22));
  grad.addColorStop(0.5, drink.canColor);
  grad.addColorStop(1, adjustHex(drink.canColor, -34));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  drawPattern(ctx, W, H, drink, brand);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(0, 0, W, 62);
  ctx.fillRect(0, H - 72, W, 72);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const bannerGrad = ctx.createRadialGradient(W * 0.5, H * 0.54, 40, W * 0.5, H * 0.54, 340);
  bannerGrad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  bannerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bannerGrad;
  ctx.fillRect(0, H * 0.22, W, H * 0.65);

  ctx.fillStyle = drink.textColor === '#111111' || drink.textColor === '#161b24' || drink.textColor === '#1c1100'
    ? drink.textColor
    : '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 14;
  ctx.font = '900 72px "Unbounded", "Montserrat", sans-serif';
  ctx.fillText(brand.name, W * 0.5, H * 0.52, W * 0.56);

  ctx.fillStyle = drink.accentColor;
  ctx.font = '800 40px "Montserrat", sans-serif';
  ctx.fillText(drink.name.toUpperCase(), W * 0.5, H * 0.61, W * 0.54);

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.88;
  ctx.font = '600 25px "Montserrat", sans-serif';
  ctx.fillText(drink.subtitle.toUpperCase(), W * 0.5, H * 0.67, W * 0.5);

  ctx.globalAlpha = 1;
  const badgeText = drink.sugarFree ? 'ZERO SUGAR • 0% САХАРА' : 'ENERGY DRINK • ТАУРИН + КОФЕИН';
  ctx.fillStyle = drink.sugarFree ? '#00e6af' : 'rgba(255,255,255,0.16)';
  const bw = 380;
  const bh = 42;
  const bx = W * 0.5 - bw * 0.5;
  const by = H * 0.74;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 21);
  ctx.fill();

  ctx.fillStyle = drink.sugarFree ? '#061a14' : '#ffffff';
  ctx.font = '800 20px "Montserrat", sans-serif';
  ctx.fillText(badgeText, W * 0.5, by + bh * 0.5 + 1);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px "Unbounded", sans-serif';
  ctx.fillText(drink.volume.toUpperCase(), W * 0.5, H - 35);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.font = '700 18px "Montserrat", sans-serif';
  ctx.fillText('СОСТАВ И ЭНЕРГИЯ:', 55, 240);
  ctx.font = '500 15px "Montserrat", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillText(`КОФЕИН: ${brand.caffeine}`, 55, 274);
  ctx.fillText(`ТАУРИН: ${brand.taurine}`, 55, 298);
  ctx.fillText('ВИТАМИНЫ: B3, B5, B6, B12', 55, 322);
  ctx.fillText(`ОБЪЁМ: ${drink.volume}`, 55, 346);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W - 155, 620, 120, 210);
  ctx.fillStyle = '#111111';
  let barY = 636;
  while (barY < 810) {
    const h = 2 + Math.floor(Math.random() * 6);
    ctx.fillRect(W - 144, barY, 98, h);
    barY += h + 2 + Math.floor(Math.random() * 4);
  }
  ctx.restore();

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d');
  const baseRough = brand.finish === 'matte' ? 148 : brand.finish === 'metallic' ? 68 : 92;
  rCtx.fillStyle = `rgb(${baseRough}, ${baseRough}, ${baseRough})`;
  rCtx.fillRect(0, 0, 512, 512);

  rCtx.fillStyle = 'rgb(42, 42, 42)';
  rCtx.fillRect(110, 220, 292, 180);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  return { map, roughnessMap };
}

// ============================================================
// 3. ПРОЦЕДУРНОЕ СТУДИЙНОЕ ОКРУЖЕНИЕ ДЛЯ МЕТАЛЛИЧЕСКИХ ОТРАЖЕНИЙ
// ============================================================
function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0e17);

  const addLightBox = (x, y, z, w, h, color, intensity) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };

  addLightBox(4.5, 2.5, 4.0, 3.0, 8.0, '#ffffff', 3.4);
  addLightBox(-5.0, 1.5, 3.0, 2.2, 8.5, '#b8d8ff', 2.8);
  addLightBox(0.0, 6.0, 0.5, 6.0, 6.0, '#ffffff', 2.2);
  addLightBox(3.5, -2.0, -4.5, 4.0, 7.0, '#ff85b3', 1.8);
  addLightBox(-3.5, 0.5, -4.5, 3.5, 7.0, '#38bdf8', 2.0);

  const renderTarget = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return renderTarget.texture;
}

// ============================================================
// 4. ГЕОМЕТРИЯ 3D-БАНКИ С ОТКРЫВАЮЩЕЙСЯ КРЫШКОЙ И КЛЮЧОМ
// ============================================================
function createCanModel() {
  const root = new THREE.Group();

  const sleevePoints = [];
  const R = 0.66;
  sleevePoints.push(new THREE.Vector2(0.56, -1.19));
  sleevePoints.push(new THREE.Vector2(0.62, -1.13));
  sleevePoints.push(new THREE.Vector2(R, -1.04));

  const steps = 16;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = -1.04 + t * 2.04;
    sleevePoints.push(new THREE.Vector2(R, y));
  }

  sleevePoints.push(new THREE.Vector2(0.64, 1.07));
  sleevePoints.push(new THREE.Vector2(0.585, 1.18));
  sleevePoints.push(new THREE.Vector2(0.57, 1.24));

  const sleeveGeo = new THREE.LatheGeometry(sleevePoints, 72);
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.62,
    roughness: 0.35,
    transparent: true,
    opacity: 1.0,
    envMapIntensity: 1.35
  });

  const bodyMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
  bodyMesh.rotation.y = Math.PI;
  root.add(bodyMesh);

  // X-Ray Френель-оболочка
  const xrayMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#00e5ff') },
      uOpacity: { value: 0.0 }
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(n, v)), 2.2);
        float scan = 0.85 + 0.15 * sin(vViewPos.y * 42.0);
        float alpha = (0.08 + fresnel * 0.78) * uOpacity * scan;
        vec3 col = mix(vec3(0.85, 0.95, 1.0), uColor, 0.65) + fresnel * 0.35;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  const xrayShellMesh = new THREE.Mesh(sleeveGeo, xrayMat);
  xrayShellMesh.scale.setScalar(1.004);
  xrayShellMesh.visible = false;
  root.add(xrayShellMesh);

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf5,
    metalness: 0.95,
    roughness: 0.2,
    envMapIntensity: 1.55
  });

  const bottomPoints = [
    new THREE.Vector2(0.0, -1.19),
    new THREE.Vector2(0.46, -1.17),
    new THREE.Vector2(0.54, -1.25),
    new THREE.Vector2(0.57, -1.24),
    new THREE.Vector2(0.565, -1.19)
  ];
  const bottomRim = new THREE.Mesh(new THREE.LatheGeometry(bottomPoints, 64), chromeMat);
  root.add(bottomRim);

  const topRimPoints = [
    new THREE.Vector2(0.54, 1.21),
    new THREE.Vector2(0.55, 1.27),
    new THREE.Vector2(0.575, 1.29),
    new THREE.Vector2(0.59, 1.27),
    new THREE.Vector2(0.572, 1.23)
  ];
  const topRim = new THREE.Mesh(new THREE.LatheGeometry(topRimPoints, 64), chromeMat);
  root.add(topRim);

  const lidShape = new THREE.Shape();
  lidShape.absarc(0, 0, 0.548, 0, Math.PI * 2, false);

  const mouthHole = new THREE.Path();
  mouthHole.moveTo(-0.15, 0.14);
  mouthHole.quadraticCurveTo(0, 0.11, 0.15, 0.14);
  mouthHole.quadraticCurveTo(0.21, 0.31, 0.11, 0.41);
  mouthHole.quadraticCurveTo(0, 0.46, -0.11, 0.41);
  mouthHole.quadraticCurveTo(-0.21, 0.31, -0.15, 0.14);
  lidShape.holes.push(mouthHole);

  const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
    depth: 0.015,
    bevelEnabled: false,
    curveSegments: 32
  });
  lidGeo.rotateX(Math.PI / 2);
  const lidMesh = new THREE.Mesh(lidGeo, chromeMat);
  lidMesh.position.y = 1.225;
  root.add(lidMesh);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.145, 0.0);
  flapShape.quadraticCurveTo(0, -0.025, 0.145, 0.0);
  flapShape.quadraticCurveTo(0.205, 0.17, 0.105, 0.27);
  flapShape.quadraticCurveTo(0, 0.315, -0.105, 0.27);
  flapShape.quadraticCurveTo(-0.205, 0.17, -0.145, 0.0);

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.012,
    bevelEnabled: false,
    curveSegments: 24
  });
  flapGeo.rotateX(Math.PI / 2);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 1.225, 0.14);
  const flapMesh = new THREE.Mesh(flapGeo, chromeMat);
  flapPivot.add(flapMesh);
  root.add(flapPivot);

  const tabGroup = new THREE.Group();
  tabGroup.position.set(0, 1.236, -0.02);

  const tabShape = new THREE.Shape();
  tabShape.moveTo(-0.085, -0.22);
  tabShape.quadraticCurveTo(0, -0.28, 0.085, -0.22);
  tabShape.lineTo(0.095, 0.10);
  tabShape.quadraticCurveTo(0, 0.17, -0.095, 0.10);
  tabShape.closePath();

  const tabHoleBack = new THREE.Path();
  tabHoleBack.absarc(0, -0.15, 0.048, 0, Math.PI * 2, true);
  tabShape.holes.push(tabHoleBack);

  const tabHoleFront = new THREE.Path();
  tabHoleFront.absarc(0, 0.05, 0.032, 0, Math.PI * 2, true);
  tabShape.holes.push(tabHoleFront);

  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 20
  });
  tabGeo.rotateX(Math.PI / 2);
  const tabMesh = new THREE.Mesh(tabGeo, chromeMat);
  tabGroup.add(tabMesh);

  const rivet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.032, 0.024, 18),
    chromeMat
  );
  rivet.position.set(0, 0.0, 0.01);
  tabGroup.add(rivet);

  root.add(tabGroup);

  return {
    root,
    bodyMesh,
    sleeveMat,
    xrayShellMesh,
    xrayMat,
    chromeMat,
    flapPivot,
    tabGroup
  };
}

// ============================================================
// 5. СИСТЕМА ЖИДКОСТИ С ВОЛНАМИ, 3D-ПУЗЫРЬКАМИ И ПАРОМ
// ============================================================
function createPolarDiscGeometry(radius, radialSegments = 48, rings = 14) {
  const positions = [];
  const uvs = [];
  const indices = [];

  positions.push(0, 0, 0);
  uvs.push(0.5, 0.5);

  for (let r = 1; r <= rings; r++) {
    const rad = (r / rings) * radius;
    for (let s = 0; s <= radialSegments; s++) {
      const theta = (s / radialSegments) * Math.PI * 2;
      const x = Math.cos(theta) * rad;
      const z = Math.sin(theta) * rad;
      positions.push(x, 0, z);
      uvs.push(0.5 + (x / radius) * 0.5, 0.5 + (z / radius) * 0.5);
    }
  }

  const stride = radialSegments + 1;
  for (let s = 0; s < radialSegments; s++) {
    indices.push(0, 1 + s + 1, 1 + s);
  }

  for (let r = 1; r < rings; r++) {
    const row1 = 1 + (r - 1) * stride;
    const row2 = 1 + r * stride;
    for (let s = 0; s < radialSegments; s++) {
      const a = row1 + s;
      const b = row1 + s + 1;
      const c = row2 + s;
      const d = row2 + s + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const WAVE_GLSL_CHUNK = `
  float calcWave(vec2 xz, float time, vec2 tilt, float slosh) {
    float tiltHeight = dot(xz, tilt);
    float r = length(xz);
    float w1 = sin(xz.x * 7.5 + time * 4.2) * cos(xz.y * 6.5 - time * 3.4);
    float w2 = sin(r * 13.0 - time * 5.8) * 0.45;
    float w3 = cos((xz.x - xz.y) * 9.0 + time * 5.1) * 0.35;
    float amp = 0.014 + slosh * 0.065;
    return tiltHeight + (w1 + w2 + w3) * amp;
  }
`;

function createLiquidSystem() {
  const group = new THREE.Group();
  const liquidRadius = 0.585;
  const liquidHeight = 1.92;
  const baseCenterY = -0.18;

  const sharedUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color('#ff1744') },
    uTilt: { value: new THREE.Vector2(0, 0) },
    uSlosh: { value: 0.0 },
    uOpacity: { value: 0.0 }
  };

  const sideGeo = new THREE.CylinderGeometry(liquidRadius, liquidRadius * 0.96, liquidHeight, 48, 16, true);
  const sideMat = new THREE.ShaderMaterial({
    uniforms: sharedUniforms,
    vertexShader: `
      uniform float uTime;
      uniform vec2 uTilt;
      uniform float uSlosh;
      varying float vNormY;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vXZ;
      ${WAVE_GLSL_CHUNK}
      void main() {
        vec3 pos = position;
        float halfH = ${(liquidHeight * 0.5).toFixed(4)};
        float normY = clamp((pos.y + halfH) / ${liquidHeight.toFixed(4)}, 0.0, 1.0);
        vNormY = normY;
        float wave = calcWave(pos.xz, uTime, uTilt, uSlosh);
        pos.y += wave * pow(normY, 0.75);
        vXZ = pos.xz;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying float vNormY;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vXZ;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(n, v)), 1.8);
        vec3 deepCol = uColor * 0.48;
        vec3 brightCol = mix(uColor, vec3(1.0), 0.35);
        float caustic = 0.9 + 0.1 * sin(vXZ.x * 16.0 + uTime * 3.0) * cos(vNormY * 14.0 - uTime * 2.5);
        vec3 col = mix(deepCol, brightCol, vNormY * 0.65 + fresnel * 0.45) * caustic;
        float alpha = (0.72 + fresnel * 0.22) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const sideMesh = new THREE.Mesh(sideGeo, sideMat);
  sideMesh.position.y = baseCenterY;
  group.add(sideMesh);

  const topGeo = createPolarDiscGeometry(liquidRadius, 48, 16);
  const topMat = new THREE.ShaderMaterial({
    uniforms: sharedUniforms,
    vertexShader: `
      uniform float uTime;
      uniform vec2 uTilt;
      uniform float uSlosh;
      varying float vWave;
      varying float vRadial;
      varying vec3 vViewPos;
      ${WAVE_GLSL_CHUNK}
      void main() {
        vec3 pos = position;
        float w = calcWave(pos.xz, uTime, uTilt, uSlosh);
        pos.y += w;
        vWave = w;
        vRadial = length(pos.xz) / ${liquidRadius.toFixed(4)};
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying float vWave;
      varying float vRadial;
      varying vec3 vViewPos;
      void main() {
        float crest = smoothstep(0.008, 0.045, vWave);
        float meniscus = smoothstep(0.76, 0.99, vRadial);
        float fizzRing = 0.5 + 0.5 * sin(vRadial * 24.0 - uTime * 4.0);
        vec3 surfaceCol = mix(uColor * 0.9, mix(uColor, vec3(1.0), 0.55), crest * 0.65 + meniscus * 0.5);
        surfaceCol += vec3(0.22) * fizzRing * meniscus;
        float alpha = (0.86 + meniscus * 0.12) * uOpacity;
        gl_FragColor = vec4(surfaceCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.y = baseCenterY + liquidHeight * 0.5;
  group.add(topMesh);

  const botMesh = new THREE.Mesh(
    new THREE.CircleGeometry(liquidRadius * 0.96, 36),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    })
  );
  botMesh.rotation.x = Math.PI / 2;
  botMesh.position.y = baseCenterY - liquidHeight * 0.5;
  group.add(botMesh);

  const bubbleCount = 190;
  const bubbleGeo = new THREE.SphereGeometry(0.016, 8, 8);
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const bubbleInstanced = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  const bubbleData = [];
  for (let i = 0; i < bubbleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (liquidRadius * 0.88);
    bubbleData.push({
      x: Math.cos(angle) * rad,
      z: Math.sin(angle) * rad,
      y: -1.1 + Math.random() * 1.85,
      speed: 0.45 + Math.random() * 0.95,
      scale: 0.45 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2
    });
  }
  group.add(bubbleInstanced);

  const mistCount = 75;
  const mistPositions = new Float32Array(mistCount * 3);
  const mistSpeeds = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.35;
    mistPositions[i * 3] = Math.cos(a) * r;
    mistPositions[i * 3 + 1] = 0.78 + Math.random() * 0.65;
    mistPositions[i * 3 + 2] = Math.sin(a) * r;
    mistSpeeds[i] = 0.35 + Math.random() * 0.55;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  const mistMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.032,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  group.add(mistPoints);

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();

  function update(dt, elapsed, xrayMix, sloshStrength, tiltVec, liquidColor) {
    group.visible = xrayMix > 0.01;
    if (!group.visible) return;

    sharedUniforms.uTime.value = elapsed;
    sharedUniforms.uTilt.value.copy(tiltVec);
    sharedUniforms.uSlosh.value = sloshStrength;
    sharedUniforms.uOpacity.value = xrayMix;
    sharedUniforms.uColor.value.copy(liquidColor);

    botMesh.material.color.copy(liquidColor).multiplyScalar(0.55);
    botMesh.material.opacity = xrayMix * 0.85;

    bubbleMat.opacity = xrayMix * 0.72;
    tempColor.set('#ffffff');
    bubbleMat.color.copy(liquidColor).lerp(tempColor, 0.75);

    const speedBoost = 1.0 + sloshStrength * 1.9;
    for (let i = 0; i < bubbleCount; i++) {
      const b = bubbleData[i];
      b.y += b.speed * speedBoost * dt;
      if (b.y > 0.76) {
        b.y = -1.1;
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * (liquidRadius * 0.88);
        b.x = Math.cos(a) * r;
        b.z = Math.sin(a) * r;
      }
      const wobbleX = Math.sin(elapsed * 4.5 + b.phase) * (0.015 + sloshStrength * 0.04);
      const wobbleZ = Math.cos(elapsed * 3.8 + b.phase) * (0.015 + sloshStrength * 0.04);
      dummy.position.set(b.x + wobbleX, b.y, b.z + wobbleZ);
      const popScale = b.y > 0.68 ? Math.max(0.1, (0.78 - b.y) * 10) : 1.0;
      dummy.scale.setScalar(b.scale * popScale);
      dummy.updateMatrix();
      bubbleInstanced.setMatrixAt(i, dummy.matrix);
    }
    bubbleInstanced.instanceMatrix.needsUpdate = true;

    mistMat.opacity = xrayMix * (0.35 + sloshStrength * 0.45);
    mistMat.color.copy(liquidColor).lerp(tempColor, 0.68);
    const posArr = mistGeo.attributes.position.array;
    for (let i = 0; i < mistCount; i++) {
      const idx = i * 3;
      posArr[idx + 1] += mistSpeeds[i] * dt;
      posArr[idx] += Math.sin(elapsed * 2.5 + i) * 0.06 * dt;
      if (posArr[idx + 1] > 1.48) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.36;
        posArr[idx] = Math.cos(a) * r;
        posArr[idx + 1] = 0.78;
        posArr[idx + 2] = Math.sin(a) * r;
      }
    }
    mistGeo.attributes.position.needsUpdate = true;
  }

  return { group, update };
}

// ============================================================
// 6. ФОНОВЫЕ СВЕТЯЩИЕСЯ ЧАСТИЦЫ (ПЫЛЬЦА / ПУЗЫРЬКИ)
// ============================================================
function createParticleSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.3, 'rgba(255, 255, 255, 0.7)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function createBgParticles() {
  const count = 260;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 2] = -1.5 - Math.random() * 6;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.16,
    map: createParticleSpriteTexture(),
    color: new THREE.Color('#ff2453'),
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const points = new THREE.Points(geo, mat);

  function update(dt, elapsed, targetColor) {
    mat.color.lerp(targetColor, Math.min(1, dt * 4.5));
    const arr = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      arr[idx + 1] += (0.12 + (i % 5) * 0.04) * dt;
      arr[idx] += Math.sin(elapsed * 0.8 + phases[i]) * 0.12 * dt;
      if (arr[idx + 1] > 4.8) {
        arr[idx + 1] = -4.8;
        arr[idx] = (Math.random() - 0.5) * 14;
      }
    }
    geo.attributes.position.needsUpdate = true;
  }

  return { points, update };
}

// ============================================================
// 7. ОСНОВНОЕ ПРИЛОЖЕНИЕ И ЛОГИКА UI + 3D-СЦЕНЫ
// ============================================================
function initApp() {
  const canvas = document.getElementById('webgl-canvas');
  const sound = new SoundEngine();

  const state = {
    brandId: BRANDS[0].id,
    category: 'all',
    drinkIndex: 0,
    isXRay: false,
    xrayMix: 0
  };

  const brandTabsEl = document.getElementById('brand-tabs');
  const flavorTabsEl = document.getElementById('flavor-tabs');
  const categoryBtns = document.querySelectorAll('.seg-btn');
  const soundBtn = document.getElementById('sound-toggle');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const xrayBtn = document.getElementById('xray-btn');
  const xrayBtnLabel = document.getElementById('xray-btn-label');
  const xrayHint = document.getElementById('xray-hint');
  const bgTitleWrap = document.getElementById('bg-title-wrap');
  const bgBrandSub = document.getElementById('bg-brand-sub');
  const bgTitle = document.getElementById('bg-title');

  const cardBrand = document.getElementById('card-brand');
  const cardSugarBadge = document.getElementById('card-sugar-badge');
  const cardFlavor = document.getElementById('card-flavor');
  const cardDesc = document.getElementById('card-desc');
  const cardVolume = document.getElementById('card-volume');
  const cardCaffeine = document.getElementById('card-caffeine');
  const cardTaurine = document.getElementById('card-taurine');
  const cardLiquidDot = document.getElementById('card-liquid-dot');
  const cardLiquidName = document.getElementById('card-liquid-name');
  const flavorCounter = document.getElementById('flavor-counter');

  const unlockAudio = () => {
    sound.ensureContext();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  const normalCamPos = new THREE.Vector3(0, 0.25, 5.15);
  const normalTarget = new THREE.Vector3(0, -0.05, 0);
  const xrayCamPos = new THREE.Vector3(0, 3.25, 2.55);
  const xrayTarget = new THREE.Vector3(0, 0.42, 0);

  camera.position.copy(normalCamPos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 7.4;
  controls.maxPolarAngle = Math.PI * 0.85;
  controls.minPolarAngle = 0.12;
  controls.target.copy(normalTarget);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(3.5, 5.5, 5.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#ff2453', 2.4);
  rimLight.position.set(-4.5, 1.5, -3.5);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight('#ffffff', 1.4, 14);
  fillLight.position.set(0, -2.5, 3.5);
  scene.add(fillLight);

  const canFloatGroup = new THREE.Group();
  scene.add(canFloatGroup);

  const canModel = createCanModel();
  canFloatGroup.add(canModel.root);

  const liquidSystem = createLiquidSystem();
  canModel.root.add(liquidSystem.group);

  const bgParticles = createBgParticles();
  scene.add(bgParticles.points);

  function getFilteredDrinks() {
    return DRINKS.filter((d) => {
      if (d.brandId !== state.brandId) return false;
      if (state.category === 'zero') return d.sugarFree;
      if (state.category === 'energy') return !d.sugarFree;
      return true;
    });
  }

  function getCurrentBrand() {
    return BRANDS.find(b => b.id === state.brandId) || BRANDS[0];
  }

  function getCurrentDrink() {
    const list = getFilteredDrinks();
    if (list.length === 0) return DRINKS.find(d => d.brandId === state.brandId) || DRINKS[0];
    const safeIndex = Math.max(0, Math.min(state.drinkIndex, list.length - 1));
    state.drinkIndex = safeIndex;
    return list[safeIndex];
  }

  const targetAccentColor = new THREE.Color('#ff2453');
  const targetLiquidColor = new THREE.Color('#ff1744');
  const currentLiquidColor = new THREE.Color('#ff1744');
  const targetCanScale = new THREE.Vector3(1, 1, 1);

  let currentLabelTex = null;
  let currentRoughTex = null;
  let cameraTweenProgress = 1;
  const camFromPos = new THREE.Vector3();
  const camToPos = new THREE.Vector3();
  const targetFrom = new THREE.Vector3();
  const targetTo = new THREE.Vector3();
  let switchSpinBoost = 0;

  function applyDrinkVisuals(drink, brand, animateSwitch = true) {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--accent', drink.accentColor);
    rootStyle.setProperty('--liquid', drink.liquidColor);
    rootStyle.setProperty('--bg-1', adjustHex(drink.canColor, -15));
    rootStyle.setProperty('--bg-2', '#05060b');

    targetAccentColor.set(drink.accentColor);
    targetLiquidColor.set(drink.liquidColor);

    if (drink.volume === '0.25 л') {
      targetCanScale.set(0.82, 0.91, 0.82);
    } else if (drink.volume === '0.5 л') {
      targetCanScale.set(1.03, 1.03, 1.03);
    } else {
      targetCanScale.set(0.98, 1.0, 0.98);
    }

    if (animateSwitch) {
      bgTitleWrap.classList.add('switching');
      setTimeout(() => {
        bgBrandSub.textContent = brand.name;
        bgTitle.textContent = drink.bgTitle;
        bgTitleWrap.classList.remove('switching');
      }, 160);
    } else {
      bgBrandSub.textContent = brand.name;
      bgTitle.textContent = drink.bgTitle;
    }

    const list = getFilteredDrinks();
    cardBrand.textContent = brand.name;
    cardSugarBadge.textContent = drink.sugarFree ? 'ZERO SUGAR' : 'ENERGY';
    cardSugarBadge.classList.toggle('is-zero', drink.sugarFree);
    cardFlavor.textContent = `${drink.name} (${drink.subtitle})`;
    cardDesc.textContent = drink.description;
    cardVolume.textContent = drink.volume;
    cardCaffeine.textContent = brand.caffeine;
    cardTaurine.textContent = brand.taurine;
    cardLiquidName.textContent = drink.liquidName;
    cardLiquidDot.style.backgroundColor = drink.liquidColor;
    flavorCounter.textContent = `${state.drinkIndex + 1} / ${list.length}`;

    const { map, roughnessMap } = generateLabelTextures(drink, brand);
    if (currentLabelTex) currentLabelTex.dispose();
    if (currentRoughTex) currentRoughTex.dispose();
    currentLabelTex = map;
    currentRoughTex = roughnessMap;

    canModel.sleeveMat.map = map;
    canModel.sleeveMat.roughnessMap = roughnessMap;
    canModel.sleeveMat.metalness = brand.finish === 'metallic' ? 0.8 : brand.finish === 'matte' ? 0.45 : 0.62;
    canModel.sleeveMat.needsUpdate = true;

    if (animateSwitch) {
      switchSpinBoost = 1.0;
    }
  }

  function renderBrandTabs() {
    brandTabsEl.innerHTML = '';
    BRANDS.forEach((brand) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'brand-tab' + (brand.id === state.brandId ? ' active' : '');
      btn.textContent = brand.name;
      btn.addEventListener('click', () => {
        if (state.brandId === brand.id) return;
        state.brandId = brand.id;
        state.drinkIndex = 0;

        if (getFilteredDrinks().length === 0) {
          state.category = 'all';
          categoryBtns.forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
        }

        sound.playSwitch();
        renderBrandTabs();
        renderFlavorTabs();
        applyDrinkVisuals(getCurrentDrink(), getCurrentBrand(), true);
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
      brandTabsEl.appendChild(btn);
    });
  }

  function renderFlavorTabs() {
    flavorTabsEl.innerHTML = '';
    const list = getFilteredDrinks();
    list.forEach((drink, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'flavor-tab' + (idx === state.drinkIndex ? ' active' : '');

      const dot = document.createElement('span');
      dot.className = 'flavor-dot';
      dot.style.backgroundColor = drink.accentColor;
      dot.style.boxShadow = `0 0 8px ${drink.accentColor}`;

      const label = document.createElement('span');
      label.textContent = drink.name;

      btn.appendChild(dot);
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        if (state.drinkIndex === idx) return;
        state.drinkIndex = idx;
        sound.playSwitch();
        renderFlavorTabs();
        applyDrinkVisuals(getCurrentDrink(), getCurrentBrand(), true);
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });

      flavorTabsEl.appendChild(btn);
    });
  }

  function stepDrink(dir) {
    const list = getFilteredDrinks();
    let nextIdx = state.drinkIndex + dir;

    if (nextIdx >= list.length) {
      const curBrandIdx = BRANDS.findIndex(b => b.id === state.brandId);
      for (let step = 1; step <= BRANDS.length; step++) {
        const candidateBrand = BRANDS[(curBrandIdx + step) % BRANDS.length];
        state.brandId = candidateBrand.id;
        const nextList = getFilteredDrinks();
        if (nextList.length > 0) {
          state.drinkIndex = 0;
          break;
        }
      }
      renderBrandTabs();
    } else if (nextIdx < 0) {
      const curBrandIdx = BRANDS.findIndex(b => b.id === state.brandId);
      for (let step = 1; step <= BRANDS.length; step++) {
        const candidateBrand = BRANDS[(curBrandIdx - step + BRANDS.length) % BRANDS.length];
        state.brandId = candidateBrand.id;
        const nextList = getFilteredDrinks();
        if (nextList.length > 0) {
          state.drinkIndex = nextList.length - 1;
          break;
        }
      }
      renderBrandTabs();
    } else {
      state.drinkIndex = nextIdx;
    }

    sound.playSwitch();
    renderFlavorTabs();
    const activeFlavorBtn = flavorTabsEl.children[state.drinkIndex];
    if (activeFlavorBtn) {
      activeFlavorBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    applyDrinkVisuals(getCurrentDrink(), getCurrentBrand(), true);
  }

  categoryBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat;
      if (state.category === cat) return;
      state.category = cat;
      state.drinkIndex = 0;
      categoryBtns.forEach(b => b.classList.toggle('active', b === btn));

      if (getFilteredDrinks().length === 0) {
        const fallback = BRANDS.find(b => {
          state.brandId = b.id;
          return getFilteredDrinks().length > 0;
        });
        if (fallback) renderBrandTabs();
      }

      sound.playClick();
      renderFlavorTabs();
      applyDrinkVisuals(getCurrentDrink(), getCurrentBrand(), true);
    });
  });

  soundBtn.addEventListener('click', () => {
    sound.ensureContext();
    const nextMuted = !sound.muted;
    sound.setMuted(nextMuted);
    soundBtn.classList.toggle('muted', nextMuted);
    if (!nextMuted) sound.playClick();
  });

  prevBtn.addEventListener('click', () => stepDrink(-1));
  nextBtn.addEventListener('click', () => stepDrink(1));

  function attachSwipe(el) {
    let startX = 0;
    let startY = 0;
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        stepDrink(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }
  attachSwipe(document.getElementById('swipe-left-zone'));
  attachSwipe(document.getElementById('swipe-right-zone'));
  attachSwipe(document.getElementById('info-card'));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') stepDrink(-1);
    if (e.key === 'ArrowRight') stepDrink(1);
    if (e.key === ' ') {
      e.preventDefault();
      toggleXRay();
    }
  });

  function toggleXRay() {
    state.isXRay = !state.isXRay;
    xrayBtn.classList.toggle('active', state.isXRay);
    xrayBtnLabel.textContent = state.isXRay ? 'Закрыть вид' : 'Заглянуть в банку';
    xrayHint.classList.toggle('visible', state.isXRay);

    camFromPos.copy(camera.position);
    targetFrom.copy(controls.target);
    if (state.isXRay) {
      camToPos.copy(xrayCamPos);
      targetTo.copy(xrayTarget);
      sound.playCanOpen();
      sound.startFizzLoop();
    } else {
      camToPos.copy(normalCamPos);
      targetTo.copy(normalTarget);
      sound.playCanClose();
      sound.stopFizzLoop();
    }
    cameraTweenProgress = 0;
  }

  xrayBtn.addEventListener('click', toggleXRay);

  controls.addEventListener('start', () => {
    cameraTweenProgress = 1;
  });

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }
  window.addEventListener('resize', handleResize);

  renderBrandTabs();
  renderFlavorTabs();
  applyDrinkVisuals(getCurrentDrink(), getCurrentBrand(), false);

  // ============================================================
  // 8. ГЛАВНЫЙ ЦИКЛ АНИМАЦИИ И ФИЗИКИ ЖИДКОСТИ (60 FPS)
  // ============================================================
  const clock = new THREE.Clock();
  let prevAzimuth = controls.getAzimuthalAngle();
  let prevPolar = controls.getPolarAngle();
  const tiltVelocity = new THREE.Vector2(0, 0);
  const tiltCurrent = new THREE.Vector2(0, 0);
  let sloshEnergy = 0;
  let lastBubbleAudioTime = 0;

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    if (cameraTweenProgress < 1) {
      cameraTweenProgress = Math.min(1, cameraTweenProgress + dt * 1.45);
      const ease = 1 - Math.pow(1 - cameraTweenProgress, 3);
      camera.position.lerpVectors(camFromPos, camToPos, ease);
      controls.target.lerpVectors(targetFrom, targetTo, ease);
    }

    controls.update();

    const curAzimuth = controls.getAzimuthalAngle();
    const curPolar = controls.getPolarAngle();
    let dAz = curAzimuth - prevAzimuth;
    if (dAz > Math.PI) dAz -= Math.PI * 2;
    if (dAz < -Math.PI) dAz += Math.PI * 2;
    const dPol = curPolar - prevPolar;
    prevAzimuth = curAzimuth;
    prevPolar = curPolar;

    const angularSpeed = (Math.abs(dAz) + Math.abs(dPol)) / Math.max(dt, 0.001);

    const forceX = THREE.MathUtils.clamp(dAz * 3.8, -0.35, 0.35);
    const forceY = THREE.MathUtils.clamp(dPol * 3.8, -0.35, 0.35);
    tiltVelocity.x += (forceX - tiltCurrent.x * 16.0) * dt;
    tiltVelocity.y += (forceY - tiltCurrent.y * 16.0) * dt;
    tiltVelocity.multiplyScalar(Math.exp(-5.2 * dt));
    tiltCurrent.addScaledVector(tiltVelocity, dt);

    sloshEnergy = Math.max(
      sloshEnergy * Math.exp(-2.8 * dt),
      Math.min(1.0, angularSpeed * 0.18 + switchSpinBoost * 0.65)
    );

    if (state.isXRay && sloshEnergy > 0.35 && elapsed - lastBubbleAudioTime > 0.16) {
      sound.triggerBubblePop(1.6);
      lastBubbleAudioTime = elapsed;
    }

    const targetXray = state.isXRay ? 1 : 0;
    state.xrayMix = THREE.MathUtils.lerp(state.xrayMix, targetXray, Math.min(1, dt * 6.5));

    const openAngle = state.xrayMix;
    canModel.tabGroup.rotation.x = -0.46 * openAngle;
    canModel.flapPivot.rotation.x = 1.28 * openAngle;

    canModel.sleeveMat.opacity = THREE.MathUtils.lerp(1.0, 0.14, state.xrayMix);
    canModel.sleeveMat.depthWrite = state.xrayMix < 0.05;
    canModel.xrayShellMesh.visible = state.xrayMix > 0.01;
    canModel.xrayMat.uniforms.uOpacity.value = state.xrayMix;
    canModel.xrayMat.uniforms.uColor.value.copy(targetAccentColor);

    canModel.root.scale.lerp(targetCanScale, Math.min(1, dt * 6.0));

    canFloatGroup.position.y = Math.sin(elapsed * 1.65) * 0.055;
    if (!state.isXRay) {
      canModel.root.rotation.y += (0.22 + switchSpinBoost * 6.5) * dt;
    } else {
      canModel.root.rotation.y += (0.08 + switchSpinBoost * 4.0) * dt;
    }
    switchSpinBoost *= Math.exp(-5.0 * dt);

    rimLight.color.lerp(targetAccentColor, Math.min(1, dt * 5.0));
    currentLiquidColor.lerp(targetLiquidColor, Math.min(1, dt * 6.0));

    liquidSystem.update(dt, elapsed, state.xrayMix, sloshEnergy, tiltCurrent, currentLiquidColor);
    bgParticles.update(dt, elapsed, targetAccentColor);

    renderer.render(scene, camera);
  }

  animate();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
