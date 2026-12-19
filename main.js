import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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
        this.masterGain.gain.value = this.muted ? 0 : 0.78;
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
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.22;
    }
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, this.ctx.currentTime, 0.04);
    }
  }

  playClick() {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.045);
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
      filter.frequency.exponentialRampToValueAtTime(1650, now + 0.11);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.22);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.24);
    }

    const osc = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    g2.gain.setValueAtTime(0.16, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g2);
    g2.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playCanOpen() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;

    // 1. Первый металлический щелчок подъёма ключа
    const snap1 = this.ctx.createOscillator();
    const snap1Gain = this.ctx.createGain();
    snap1.type = 'triangle';
    snap1.frequency.setValueAtTime(2450, now);
    snap1.frequency.exponentialRampToValueAtTime(680, now + 0.032);
    snap1Gain.gain.setValueAtTime(0.42, now);
    snap1Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    snap1.connect(snap1Gain);
    snap1Gain.connect(this.masterGain);
    snap1.start(now);
    snap1.stop(now + 0.045);

    // 2. Второй звон проламываемой алюминиевой крышки
    const ping = this.ctx.createOscillator();
    const pingGain = this.ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(3750, now + 0.025);
    ping.frequency.exponentialRampToValueAtTime(2600, now + 0.14);
    pingGain.gain.setValueAtTime(0.18, now + 0.025);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    ping.connect(pingGain);
    pingGain.connect(this.masterGain);
    ping.start(now + 0.025);
    ping.stop(now + 0.16);

    // 3. Сочный громкий «ПШИК» выходящего углекислого газа
    if (this.noiseBuffer) {
      const hiss = this.ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2200, now + 0.02);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.72;
      bp.frequency.setValueAtTime(6400, now + 0.02);
      bp.frequency.exponentialRampToValueAtTime(2500, now + 0.85);

      const hissGain = this.ctx.createGain();
      hissGain.gain.setValueAtTime(0.001, now + 0.02);
      hissGain.gain.linearRampToValueAtTime(0.75, now + 0.06);
      hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);

      hiss.connect(hp);
      hp.connect(bp);
      bp.connect(hissGain);
      hissGain.connect(this.masterGain);
      hiss.start(now + 0.02);
      hiss.stop(now + 0.9);
    }
  }

  playCanClose() {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.085);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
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
      hp.frequency.value = 3200;

      this.fizzGain = this.ctx.createGain();
      this.fizzGain.gain.setValueAtTime(0.001, now);
      this.fizzGain.gain.linearRampToValueAtTime(0.09, now + 0.45);

      this.fizzSource.connect(hp);
      hp.connect(this.fizzGain);
      this.fizzGain.connect(this.masterGain);
      this.fizzSource.start(now);
    }

    const scheduleBubble = () => {
      if (!this.isFizzing) return;
      this.triggerBubblePop();
      const nextMs = 80 + Math.random() * 190;
      this.bubbleTimer = setTimeout(scheduleBubble, nextMs);
    };
    this.bubbleTimer = setTimeout(scheduleBubble, 160);
  }

  triggerBubblePop(intensity = 1.0) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 340 + Math.random() * 720;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.55 + Math.random() * 0.45), now + 0.052);

    const vol = Math.min(0.12, (0.028 + Math.random() * 0.036) * intensity);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.062);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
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
// 2. ПРОЦЕДУРНАЯ ЭТИКЕТКА 2048x1024 + КАРТА ШЕРОХОВАТОСТИ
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

function drawBrandPattern2K(ctx, W, H, drink, brand) {
  const pattern = brand.pattern;
  const sec = drink.secondaryColor;
  const acc = drink.accentColor;

  ctx.save();
  if (pattern === 'lightning') {
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = acc;
    for (let x = 0; x < W; x += 36) {
      for (let y = 70; y < H - 70; y += 36) {
        const radius = 2.6 + Math.sin(x * 0.008 + y * 0.014) * 2.2;
        if (radius > 1.2) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = sec;
    for (let i = 0; i < 9; i++) {
      const bx = 140 + i * 225;
      ctx.beginPath();
      ctx.moveTo(bx, 90);
      ctx.lineTo(bx + 85, 410);
      ctx.lineTo(bx + 22, 425);
      ctx.lineTo(bx + 115, 860);
      ctx.lineTo(bx - 16, 480);
      ctx.lineTo(bx + 42, 465);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'claw') {
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = sec;
    for (let i = 0; i < 160; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * W, 70 + Math.random() * (H - 140), 2 + Math.random() * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    const cx = W * 0.5;
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = acc;
    ctx.shadowColor = acc;
    ctx.shadowBlur = 32;
    [-92, 0, 92].forEach((offset, idx) => {
      ctx.beginPath();
      const topY = 120 + (idx === 1 ? -18 : 18);
      const botY = 470 + (idx === 1 ? 18 : -12);
      ctx.moveTo(cx + offset - 28, topY);
      ctx.quadraticCurveTo(cx + offset + 18, (topY + botY) * 0.5, cx + offset - 10, botY);
      ctx.lineTo(cx + offset + 18, botY - 14);
      ctx.quadraticCurveTo(cx + offset + 46, (topY + botY) * 0.5, cx + offset + 12, topY + 14);
      ctx.closePath();
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  } else if (pattern === 'checkers') {
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.46, 0);
    ctx.lineTo(W * 0.34, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W * 0.72, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(W * 0.84, H);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#ffffff';
    for (let x = 0; x < W; x += 48) {
      if ((x / 48) % 2 === 0) ctx.fillRect(x, 62, 48, 28);
      else ctx.fillRect(x, 90, 48, 28);
    }

    ctx.fillStyle = acc;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.32, 118, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'gorilla') {
    ctx.strokeStyle = acc;
    ctx.lineWidth = 26;
    ctx.globalAlpha = 0.28;
    for (let i = -4; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 180, 0);
      ctx.lineTo(i * 180 + 360, H);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.32, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = acc;
    ctx.lineWidth = 12;
    ctx.stroke();
  } else if (pattern === 'arcade') {
    ctx.strokeStyle = sec;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.25;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.moveTo(W * 0.53, 120);
    ctx.lineTo(W * 0.44, 340);
    ctx.lineTo(W * 0.51, 340);
    ctx.lineTo(W * 0.46, 540);
    ctx.lineTo(W * 0.58, 300);
    ctx.lineTo(W * 0.51, 300);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'speed') {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#000000';
    for (let y = 0; y < H; y += 26) {
      for (let x = (y % 52 === 0 ? 0 : 13); x < W; x += 26) {
        ctx.fillRect(x, y, 12, 12);
      }
    }
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = acc;
    for (let i = 0; i < 3; i++) {
      const y = 170 + i * 74;
      ctx.beginPath();
      ctx.moveTo(W * 0.36, y);
      ctx.lineTo(W * 0.5, y - 54);
      ctx.lineTo(W * 0.64, y);
      ctx.lineTo(W * 0.64, y + 28);
      ctx.lineTo(W * 0.5, y - 26);
      ctx.lineTo(W * 0.36, y + 28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'circuit') {
    ctx.strokeStyle = acc;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.44;
    for (let i = 0; i < 12; i++) {
      const y = 120 + i * 66;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W * 0.26, y);
      ctx.lineTo(W * 0.32, y + (i % 2 === 0 ? 36 : -36));
      ctx.lineTo(W * 0.68, y + (i % 2 === 0 ? 36 : -36));
      ctx.lineTo(W * 0.74, y);
      ctx.lineTo(W, y);
      ctx.stroke();

      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.arc(W * 0.26, y, 8, 0, Math.PI * 2);
      ctx.arc(W * 0.74, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'crown') {
    ctx.strokeStyle = acc;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.24;
    for (let w = 0; w < 6; w++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 40) {
        const y = 260 + w * 95 + Math.sin(x * 0.008 + w) * 38;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = acc;
    const cx = W * 0.5;
    const cy = 220;
    ctx.beginPath();
    ctx.moveTo(cx - 105, cy + 52);
    ctx.lineTo(cx - 120, cy - 42);
    ctx.lineTo(cx - 52, cy + 6);
    ctx.lineTo(cx, cy - 66);
    ctx.lineTo(cx + 52, cy + 6);
    ctx.lineTo(cx + 120, cy - 42);
    ctx.lineTo(cx + 105, cy + 52);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function generateLabelTextures(drink, brand, maxAnisotropy = 16) {
  const W = 2048;
  const H = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d');

  // Многослойный градиент основы
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, adjustHex(drink.canColor, 26));
  baseGrad.addColorStop(0.5, drink.canColor);
  baseGrad.addColorStop(1, adjustHex(drink.canColor, -36));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Второй слой радиального свечения в центре этикетки
  const radGlow = ctx.createRadialGradient(W * 0.5, H * 0.48, 30, W * 0.5, H * 0.48, 620);
  radGlow.addColorStop(0, adjustHex(drink.accentColor, 15));
  radGlow.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Микро-полоски брашированного металла по горизонтали
  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.fillStyle = '#ffffff';
  for (let y = 0; y < H; y += 4) {
    if (y % 8 === 0) ctx.fillRect(0, y, W, 1);
  }
  ctx.restore();

  // Фирменный паттерн бренда
  drawBrandPattern2K(ctx, W, H, drink, brand);

  // Глянцевые диагональные полосы-блики на этикетке
  ctx.save();
  const sheenGrad = ctx.createLinearGradient(W * 0.25, 0, W * 0.65, H);
  sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheenGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.12)');
  sheenGrad.addColorStop(0.52, 'rgba(255, 255, 255, 0.03)');
  sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Верхняя и нижняя окантовка
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillRect(0, H - 68, W, 68);

  // Фронтальная типографика (x = W * 0.5)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const plateGrad = ctx.createRadialGradient(W * 0.5, H * 0.58, 50, W * 0.5, H * 0.58, 490);
  plateGrad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  plateGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = plateGrad;
  ctx.fillRect(W * 0.22, H * 0.22, W * 0.56, H * 0.68);

  // Значок ENERGY DRINK сверху лицевой части
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.strokeStyle = drink.accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(W * 0.5 - 165, 76, 330, 40, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px "Montserrat", sans-serif';
  ctx.fillText('⚡ ENERGY DRINK', W * 0.5, 97);

  // Объёмный заголовок бренда (тень + обводка + заливка)
  const mainTitleColor =
    drink.textColor === '#111111' || drink.textColor === '#161b24' || drink.textColor === '#1c1100'
      ? drink.textColor
      : '#ffffff';

  ctx.font = '900 102px "Unbounded", "Montserrat", sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillText(brand.name, W * 0.5 + 5, H * 0.52 + 6, W * 0.44);

  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.strokeText(brand.name, W * 0.5, H * 0.52, W * 0.44);

  ctx.fillStyle = mainTitleColor;
  ctx.fillText(brand.name, W * 0.5, H * 0.52, W * 0.44);

  // Название вкуса
  ctx.font = '900 50px "Montserrat", sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillText(drink.name.toUpperCase(), W * 0.5 + 3, H * 0.62 + 3, W * 0.44);
  ctx.fillStyle = drink.accentColor;
  ctx.fillText(drink.name.toUpperCase(), W * 0.5, H * 0.62, W * 0.44);

  // Подзаголовок
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.92;
  ctx.font = '700 30px "Montserrat", sans-serif';
  ctx.fillText(drink.subtitle.toUpperCase(), W * 0.5, H * 0.69, W * 0.42);

  // Плашка ZERO SUGAR или ТАУРИН + КОФЕИН
  ctx.globalAlpha = 1;
  const badgeText = drink.sugarFree ? 'ZERO SUGAR • 0% САХАРА' : 'TAURINE + CAFFEINE + VITAMINS';
  ctx.fillStyle = drink.sugarFree ? '#00e6af' : 'rgba(255, 255, 255, 0.18)';
  const bw = 460;
  const bh = 46;
  const bx = W * 0.5 - bw * 0.5;
  const by = H * 0.76;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 23);
  ctx.fill();

  ctx.fillStyle = drink.sugarFree ? '#061a14' : '#ffffff';
  ctx.font = '800 22px "Montserrat", sans-serif';
  ctx.fillText(badgeText, W * 0.5, by + bh * 0.5 + 1);

  // Объём снизу
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Unbounded", sans-serif';
  ctx.fillText(drink.volume.toUpperCase(), W * 0.5, H - 34);
  ctx.restore();

  // Задняя сторона банки
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.roundRect(64, 150, 340, 420, 20);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Montserrat", sans-serif';
  ctx.fillText('ПИЩЕВАЯ ЦЕННОСТЬ', 90, 200);
  ctx.fillStyle = drink.accentColor;
  ctx.fillRect(90, 214, 280, 3);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '600 19px "Montserrat", sans-serif';
  ctx.fillText(`Кофеин: ${brand.caffeine}`, 90, 258);
  ctx.fillText(`Таурин: ${brand.taurine}`, 90, 294);
  ctx.fillText(`Витамины: B3, B5, B6, B12`, 90, 330);
  ctx.fillText(`Сахар: ${drink.sugarFree ? '0 г (Без сахара)' : '11 г / 100 мл'}`, 90, 366);
  ctx.fillText(`Объём нетто: ${drink.volume}`, 90, 402);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 434, 286, 108);
  ctx.font = '500 15px "Montserrat", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillText('Пить охлаждённым +2°C...+6°C.', 104, 468);
  ctx.fillText('Не рекомендуется лицам до 18 лет.', 104, 496);
  ctx.fillText('Хранить в сухом прохладном месте.', 104, 524);

  // Реалистичный штрих-код с цифрами
  const bcX = W - 360;
  const bcY = 550;
  const bcW = 280;
  const bcH = 220;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(bcX, bcY, bcW, bcH, 10);
  ctx.fill();

  ctx.fillStyle = '#111111';
  let barX = bcX + 24;
  const barTop = bcY + 20;
  const barHeight = 148;
  while (barX < bcX + bcW - 24) {
    const w = 2 + Math.floor(Math.random() * 6);
    ctx.fillRect(barX, barTop, w, barHeight);
    barX += w + 2 + Math.floor(Math.random() * 5);
  }
  ctx.font = '700 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('4  607025  391048', bcX + bcW * 0.5, bcY + bcH - 22);
  ctx.restore();

  // Карта шероховатости (контраст матового фона и глянцевых элементов)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 1024;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d');
  const baseRough = brand.finish === 'matte' ? 128 : brand.finish === 'metallic' ? 52 : 76;
  rCtx.fillStyle = `rgb(${baseRough}, ${baseRough}, ${baseRough})`;
  rCtx.fillRect(0, 0, 1024, 512);

  rCtx.fillStyle = 'rgb(28, 28, 28)';
  rCtx.fillRect(320, 140, 384, 240);
  rCtx.save();
  rCtx.translate(512, 256);
  rCtx.rotate(-0.4);
  rCtx.fillStyle = 'rgb(20, 20, 20)';
  rCtx.fillRect(-450, -35, 900, 70);
  rCtx.restore();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(16, maxAnisotropy);
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = Math.min(8, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

// ============================================================
// 3. ГЕОМЕТРИЯ БАНКИ + РЕЛЬЕФНАЯ КРЫШКА + 3D КАПЛИ КОНДЕНСАТА
// ============================================================
function createCanModel() {
  const root = new THREE.Group();

  const R = 0.66;
  const sleevePoints = [];
  sleevePoints.push(new THREE.Vector2(0.56, -1.19));
  sleevePoints.push(new THREE.Vector2(0.62, -1.13));
  sleevePoints.push(new THREE.Vector2(R, -1.04));

  const steps = 18;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = -1.04 + t * 2.04;
    sleevePoints.push(new THREE.Vector2(R, y));
  }

  sleevePoints.push(new THREE.Vector2(0.64, 1.07));
  sleevePoints.push(new THREE.Vector2(0.585, 1.18));
  sleevePoints.push(new THREE.Vector2(0.57, 1.24));

  const sleeveGeo = new THREE.LatheGeometry(sleevePoints, 80);
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.66,
    roughness: 0.3,
    transparent: true,
    opacity: 1.0,
    envMapIntensity: 1.65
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
        float fresnel = pow(1.0 - abs(dot(n, v)), 2.1);
        float scan = 0.88 + 0.12 * sin(vViewPos.y * 44.0);
        float alpha = (0.08 + fresnel * 0.82) * uOpacity * scan;
        vec3 col = mix(vec3(0.88, 0.96, 1.0), uColor, 0.68) + fresnel * 0.4;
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

  // Хромированный алюминий
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf0f4fa,
    metalness: 0.96,
    roughness: 0.16,
    envMapIntensity: 1.85
  });

  // Нижнее дно и бортик
  const bottomPoints = [
    new THREE.Vector2(0.0, -1.19),
    new THREE.Vector2(0.46, -1.17),
    new THREE.Vector2(0.54, -1.25),
    new THREE.Vector2(0.57, -1.24),
    new THREE.Vector2(0.565, -1.19)
  ];
  const bottomRim = new THREE.Mesh(new THREE.LatheGeometry(bottomPoints, 72), chromeMat);
  root.add(bottomRim);

  // Рельефный верхний ободок с глубокой канавкой
  const topRimPoints = [
    new THREE.Vector2(0.51, 1.215),
    new THREE.Vector2(0.535, 1.23),
    new THREE.Vector2(0.548, 1.28),
    new THREE.Vector2(0.574, 1.298),
    new THREE.Vector2(0.594, 1.275),
    new THREE.Vector2(0.574, 1.232)
  ];
  const topRim = new THREE.Mesh(new THREE.LatheGeometry(topRimPoints, 72), chromeMat);
  root.add(topRim);

  // Углублённая верхняя крышка с каплевидным отверстием
  const lidShape = new THREE.Shape();
  lidShape.absarc(0, 0, 0.545, 0, Math.PI * 2, false);

  const mouthHole = new THREE.Path();
  mouthHole.moveTo(-0.155, 0.13);
  mouthHole.quadraticCurveTo(0, 0.10, 0.155, 0.13);
  mouthHole.quadraticCurveTo(0.215, 0.31, 0.115, 0.415);
  mouthHole.quadraticCurveTo(0, 0.465, -0.115, 0.415);
  mouthHole.quadraticCurveTo(-0.215, 0.31, -0.155, 0.13);
  lidShape.holes.push(mouthHole);

  const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
    depth: 0.016,
    bevelEnabled: false,
    curveSegments: 36
  });
  lidGeo.rotateX(Math.PI / 2);
  const lidMesh = new THREE.Mesh(lidGeo, chromeMat);
  lidMesh.position.y = 1.222;
  root.add(lidMesh);

  // Рельефный бортик вокруг канавки крышки
  const innerBead = new THREE.Mesh(
    new THREE.TorusGeometry(0.495, 0.012, 12, 64),
    chromeMat
  );
  innerBead.rotation.x = Math.PI / 2;
  innerBead.position.y = 1.226;
  root.add(innerBead);

  // Проламываемая алюминиевая заслонка питьевого отверстия
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.15, 0.0);
  flapShape.quadraticCurveTo(0, -0.025, 0.15, 0.0);
  flapShape.quadraticCurveTo(0.21, 0.175, 0.11, 0.28);
  flapShape.quadraticCurveTo(0, 0.325, -0.11, 0.28);
  flapShape.quadraticCurveTo(-0.21, 0.175, -0.15, 0.0);

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.012,
    bevelEnabled: false,
    curveSegments: 24
  });
  flapGeo.rotateX(Math.PI / 2);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 1.222, 0.13);
  const flapMesh = new THREE.Mesh(flapGeo, chromeMat);
  flapPivot.add(flapMesh);
  root.add(flapPivot);

  // Отдельный 3D-язычок (ключ) с рельефными прорезями и заклёпкой
  const tabGroup = new THREE.Group();
  tabGroup.position.set(0, 1.236, -0.02);

  const tabShape = new THREE.Shape();
  tabShape.moveTo(-0.088, -0.23);
  tabShape.quadraticCurveTo(0, -0.295, 0.088, -0.23);
  tabShape.lineTo(0.098, 0.105);
  tabShape.quadraticCurveTo(0, 0.178, -0.098, 0.105);
  tabShape.closePath();

  const tabHoleBack = new THREE.Path();
  tabHoleBack.absarc(0, -0.155, 0.05, 0, Math.PI * 2, true);
  tabShape.holes.push(tabHoleBack);

  const tabHoleFront = new THREE.Path();
  tabHoleFront.absarc(0, 0.052, 0.033, 0, Math.PI * 2, true);
  tabShape.holes.push(tabHoleFront);

  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 24
  });
  tabGeo.rotateX(Math.PI / 2);
  const tabMesh = new THREE.Mesh(tabGeo, chromeMat);
  tabGroup.add(tabMesh);

  const rivet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.035, 0.026, 20),
    chromeMat
  );
  rivet.position.set(0, 0.002, 0.01);
  tabGroup.add(rivet);
  root.add(tabGroup);

  // Невидимая цель для удобного клика/тапа по крышке
  const lidHitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.18, 24),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  lidHitMesh.position.y = 1.26;
  root.add(lidHitMesh);

  // 3D-капли холодного конденсата (статичные + стекающие вниз)
  const dropletGeo = new THREE.SphereGeometry(0.014, 10, 10);
  const dropletMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.03,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 2.5,
    depthWrite: false
  });

  const staticCount = 260;
  const staticDroplets = new THREE.InstancedMesh(dropletGeo, dropletMat, staticCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < staticCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const y = -0.98 + Math.random() * 1.98;
    const r = R + 0.002;
    dummy.position.set(Math.sin(theta) * r, y, Math.cos(theta) * r);
    dummy.rotation.set(0, theta, 0);
    const s = 0.35 + Math.random() * 0.95;
    dummy.scale.set(s, s * (1.05 + Math.random() * 0.25), s * 0.48);
    dummy.updateMatrix();
    staticDroplets.setMatrixAt(i, dummy.matrix);
  }
  staticDroplets.instanceMatrix.needsUpdate = true;
  root.add(staticDroplets);

  const dripCount = 16;
  const dripDroplets = new THREE.InstancedMesh(dropletGeo, dropletMat, dripCount);
  const dripData = [];
  for (let i = 0; i < dripCount; i++) {
    dripData.push({
      theta: Math.random() * Math.PI * 2,
      y: -0.95 + Math.random() * 1.92,
      speed: 0.055 + Math.random() * 0.095,
      scale: 0.95 + Math.random() * 0.65,
      wobblePhase: Math.random() * Math.PI * 2
    });
  }
  root.add(dripDroplets);

  function updateCondensation(dt, elapsed, xrayMix) {
    const vis = 1.0 - xrayMix;
    staticDroplets.visible = vis > 0.02;
    dripDroplets.visible = vis > 0.02;
    if (vis <= 0.02) return;

    dropletMat.opacity = 0.72 * vis;

    for (let i = 0; i < dripCount; i++) {
      const d = dripData[i];
      d.y -= d.speed * dt;
      if (d.y < -1.0) {
        d.y = 0.96 + Math.random() * 0.04;
        d.theta = Math.random() * Math.PI * 2;
      }
      const curTheta = d.theta + Math.sin(elapsed * 2.2 + d.wobblePhase) * 0.025;
      const r = R + 0.003;
      dummy.position.set(Math.sin(curTheta) * r, d.y, Math.cos(curTheta) * r);
      dummy.rotation.set(0, curTheta, 0);
      dummy.scale.set(d.scale * 0.9, d.scale * 1.95, d.scale * 0.55);
      dummy.updateMatrix();
      dripDroplets.setMatrixAt(i, dummy.matrix);
    }
    dripDroplets.instanceMatrix.needsUpdate = true;
  }

  return {
    root,
    bodyMesh,
    sleeveMat,
    xrayShellMesh,
    xrayMat,
    chromeMat,
    flapPivot,
    tabGroup,
    clickableMeshes: [lidHitMesh, lidMesh, tabMesh, topRim, flapMesh],
    updateCondensation
  };
}

// ============================================================
// 4. ЖИДКОСТЬ ВНУТРИ БАНКИ (ВОЛНЫ + СВЕТ + ПУЗЫРЬКИ)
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
    float w1 = sin(xz.x * 7.8 + time * 4.6) * cos(xz.y * 6.8 - time * 3.7);
    float w2 = sin(r * 14.0 - time * 6.2) * 0.45;
    float w3 = cos((xz.x - xz.y) * 9.5 + time * 5.4) * 0.35;
    float amp = 0.016 + slosh * 0.072;
    return tiltHeight + (w1 + w2 + w3) * amp;
  }
`;

function createLiquidSystem() {
  const group = new THREE.Group();
  const liquidRadius = 0.585;
  const liquidHeight = 1.92;
  const baseCenterY = -0.18;

  const internalLight = new THREE.PointLight('#ff1744', 0, 6);
  internalLight.position.set(0, 0.35, 0);
  group.add(internalLight);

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
        float fresnel = pow(1.0 - abs(dot(n, v)), 1.75);
        vec3 deepCol = uColor * 0.58;
        vec3 brightCol = mix(uColor, vec3(1.0), 0.45);
        float caustic = 0.92 + 0.12 * sin(vXZ.x * 16.0 + uTime * 3.2) * cos(vNormY * 14.0 - uTime * 2.8);
        vec3 col = mix(deepCol, brightCol, vNormY * 0.68 + fresnel * 0.5) * caustic;
        float alpha = (0.76 + fresnel * 0.22) * uOpacity;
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
      ${WAVE_GLSL_CHUNK}
      void main() {
        vec3 pos = position;
        float w = calcWave(pos.xz, uTime, uTilt, uSlosh);
        pos.y += w;
        vWave = w;
        vRadial = length(pos.xz) / ${liquidRadius.toFixed(4)};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying float vWave;
      varying float vRadial;
      void main() {
        float crest = smoothstep(0.008, 0.045, vWave);
        float meniscus = smoothstep(0.75, 0.99, vRadial);
        float fizzRing = 0.5 + 0.5 * sin(vRadial * 26.0 - uTime * 4.5);
        vec3 surfaceCol = mix(uColor * 0.98, mix(uColor, vec3(1.0), 0.62), crest * 0.65 + meniscus * 0.55);
        surfaceCol += vec3(0.28) * fizzRing * meniscus;
        float alpha = (0.88 + meniscus * 0.12) * uOpacity;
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
      opacity: 0.8,
      side: THREE.DoubleSide
    })
  );
  botMesh.rotation.x = Math.PI / 2;
  botMesh.position.y = baseCenterY - liquidHeight * 0.5;
  group.add(botMesh);

  const bubbleCount = 220;
  const bubbleGeo = new THREE.SphereGeometry(0.017, 8, 8);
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
      speed: 0.55 + Math.random() * 1.05,
      scale: 0.48 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2
    });
  }
  group.add(bubbleInstanced);

  const mistCount = 85;
  const mistPositions = new Float32Array(mistCount * 3);
  const mistSpeeds = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.36;
    mistPositions[i * 3] = Math.cos(a) * r;
    mistPositions[i * 3 + 1] = 0.78 + Math.random() * 0.65;
    mistPositions[i * 3 + 2] = Math.sin(a) * r;
    mistSpeeds[i] = 0.38 + Math.random() * 0.65;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  const mistMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.036,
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

    internalLight.color.copy(liquidColor);
    internalLight.intensity = xrayMix * (3.6 + sloshStrength * 1.4);

    botMesh.material.color.copy(liquidColor).multiplyScalar(0.65);
    botMesh.material.opacity = xrayMix * 0.88;

    bubbleMat.opacity = xrayMix * 0.82;
    tempColor.set('#ffffff');
    bubbleMat.color.copy(liquidColor).lerp(tempColor, 0.78);

    const speedBoost = 1.0 + sloshStrength * 2.1;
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
      const wobbleX = Math.sin(elapsed * 4.8 + b.phase) * (0.018 + sloshStrength * 0.045);
      const wobbleZ = Math.cos(elapsed * 4.1 + b.phase) * (0.018 + sloshStrength * 0.045);
      dummy.position.set(b.x + wobbleX, b.y, b.z + wobbleZ);
      const popScale = b.y > 0.68 ? Math.max(0.1, (0.78 - b.y) * 10) : 1.0;
      dummy.scale.setScalar(b.scale * popScale);
      dummy.updateMatrix();
      bubbleInstanced.setMatrixAt(i, dummy.matrix);
    }
    bubbleInstanced.instanceMatrix.needsUpdate = true;

    mistMat.opacity = xrayMix * (0.42 + sloshStrength * 0.5);
    mistMat.color.copy(liquidColor).lerp(tempColor, 0.74);
    const posArr = mistGeo.attributes.position.array;
    for (let i = 0; i < mistCount; i++) {
      const idx = i * 3;
      posArr[idx + 1] += mistSpeeds[i] * dt;
      posArr[idx] += Math.sin(elapsed * 2.8 + i) * 0.07 * dt;
      if (posArr[idx + 1] > 1.52) {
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
// 5. ХОЛОДНЫЙ ПАР ВОКРУГ БАНКИ + ВЫБРОС УГЛЕКИСЛОГО ГАЗА ПРИ ОТКРЫТИИ
// ============================================================
function createSoftCloudTexture() {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(48, 48, 4, 48, 48, 48);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.45, 'rgba(235, 246, 255, 0.45)');
  g.addColorStop(1, 'rgba(220, 238, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new THREE.CanvasTexture(c);
}

function createVaporAndBurstSystem(cloudTex) {
  const group = new THREE.Group();

  const chillCount = 42;
  const chillPos = new Float32Array(chillCount * 3);
  const chillMeta = [];
  for (let i = 0; i < chillCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.74 + Math.random() * 0.28;
    chillPos[i * 3] = Math.cos(a) * r;
    chillPos[i * 3 + 1] = -1.2 + Math.random() * 2.4;
    chillPos[i * 3 + 2] = Math.sin(a) * r;
    chillMeta.push({
      angle: a,
      radius: r,
      speedY: 0.14 + Math.random() * 0.16,
      drift: 0.2 + Math.random() * 0.35
    });
  }
  const chillGeo = new THREE.BufferGeometry();
  chillGeo.setAttribute('position', new THREE.BufferAttribute(chillPos, 3));
  const chillMat = new THREE.PointsMaterial({
    size: 0.56,
    map: cloudTex,
    color: new THREE.Color('#dff2ff'),
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });
  const chillPoints = new THREE.Points(chillGeo, chillMat);
  group.add(chillPoints);

  const burstCount = 90;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = [];
  for (let i = 0; i < burstCount; i++) {
    burstPos[i * 3] = 0;
    burstPos[i * 3 + 1] = -50;
    burstPos[i * 3 + 2] = 0;
    burstVel.push({ x: 0, y: 0, z: 0 });
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    size: 0.34,
    map: cloudTex,
    color: new THREE.Color('#ffffff'),
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  group.add(burstPoints);

  let burstLife = 0;

  function triggerGasBurst(canScale) {
    burstLife = 1.0;
    const arr = burstGeo.attributes.position.array;
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spread = 0.05 + Math.random() * 0.14;
      arr[i * 3] = Math.cos(a) * spread * canScale.x;
      arr[i * 3 + 1] = 1.24 * canScale.y;
      arr[i * 3 + 2] = (0.26 + Math.sin(a) * spread) * canScale.z;

      burstVel[i].x = (Math.random() - 0.5) * 0.9;
      burstVel[i].y = 1.3 + Math.random() * 1.9;
      burstVel[i].z = 0.18 + (Math.random() - 0.5) * 0.85;
    }
    burstGeo.attributes.position.needsUpdate = true;
  }

  function update(dt, elapsed, xrayMix) {
    chillMat.opacity = 0.15 * (1.0 - xrayMix * 0.7);
    const cArr = chillGeo.attributes.position.array;
    for (let i = 0; i < chillCount; i++) {
      const m = chillMeta[i];
      const idx = i * 3;
      cArr[idx + 1] -= m.speedY * dt;
      m.angle += m.drift * dt;
      cArr[idx] = Math.cos(m.angle) * (m.radius + Math.sin(elapsed + i) * 0.06);
      cArr[idx + 2] = Math.sin(m.angle) * (m.radius + Math.cos(elapsed + i) * 0.06);
      if (cArr[idx + 1] < -1.45) {
        cArr[idx + 1] = 1.25;
        m.radius = 0.72 + Math.random() * 0.25;
      }
    }
    chillGeo.attributes.position.needsUpdate = true;

    if (burstLife > 0) {
      burstLife = Math.max(0, burstLife - dt * 0.82);
      burstMat.opacity = Math.sin(burstLife * Math.PI) * 0.75;
      burstMat.size = 0.28 + (1 - burstLife) * 0.45;
      const bArr = burstGeo.attributes.position.array;
      for (let i = 0; i < burstCount; i++) {
        const idx = i * 3;
        const v = burstVel[i];
        bArr[idx] += v.x * dt;
        bArr[idx + 1] += v.y * dt;
        bArr[idx + 2] += v.z * dt;
        v.x *= Math.exp(-1.5 * dt);
        v.y *= Math.exp(-1.6 * dt);
        v.z *= Math.exp(-1.5 * dt);
      }
      burstGeo.attributes.position.needsUpdate = true;
    } else {
      burstMat.opacity = 0;
    }
  }

  return { group, triggerGasBurst, update };
}

// ============================================================
// 6. ФОНОВЫЕ ЧАСТИЦЫ СЦЕНЫ (БОКЕ / ПУЗЫРЬКИ)
// ============================================================
function createBgParticles(spriteTex) {
  const count = 240;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 2] = -1.6 - Math.random() * 6;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.16,
    map: spriteTex,
    color: new THREE.Color('#ff2453'),
    transparent: true,
    opacity: 0.55,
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
// 7. ОСНОВНОЕ ПРИЛОЖЕНИЕ, UI, FULLSCREEN И RAYCASTER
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
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const xrayBtn = document.getElementById('xray-btn');
  const xrayBtnLabel = document.getElementById('xray-btn-label');
  const xrayHint = document.getElementById('xray-hint');
  const bgTitleWrap = document.getElementById('bg-title-wrap');
  const bgBrandSub = document.getElementById('bg-brand-sub');
  const bgTitle = document.getElementById('bg-title');
  const infoCard = document.getElementById('info-card');
  const collapseBtn = document.getElementById('card-collapse-btn');
  const toastEl = document.getElementById('toast-msg');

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

  let toastTimer = null;
  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2800);
  }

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
  renderer.toneMappingExposure = 1.32;

  const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 16;

  const scene = new THREE.Scene();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
  const normalCamPos = new THREE.Vector3(0, 0.35, 4.72);
  const normalTarget = new THREE.Vector3(0, 0.12, 0);
  const xrayCamPos = new THREE.Vector3(0, 2.95, 2.3);
  const xrayTarget = new THREE.Vector3(0, 0.42, 0);

  camera.position.copy(normalCamPos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 2.4;
  controls.maxDistance = 6.8;
  controls.maxPolarAngle = Math.PI * 0.86;
  controls.minPolarAngle = 0.1;
  controls.target.copy(normalTarget);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x242c40, 0.85);
  scene.add(hemiLight);

  const topHighlightLight = new THREE.DirectionalLight(0xffffff, 2.4);
  topHighlightLight.position.set(2.2, 6.8, 3.8);
  scene.add(topHighlightLight);

  const sideFillLight = new THREE.DirectionalLight(0xeef6ff, 1.85);
  sideFillLight.position.set(-5.5, 1.2, 4.2);
  scene.add(sideFillLight);

  const rimBackLight = new THREE.DirectionalLight('#ff2453', 2.9);
  rimBackLight.position.set(1.5, 2.0, -5.8);
  scene.add(rimBackLight);

  const canFloatGroup = new THREE.Group();
  scene.add(canFloatGroup);

  const canModel = createCanModel();
  canFloatGroup.add(canModel.root);

  const liquidSystem = createLiquidSystem();
  canModel.root.add(liquidSystem.group);

  const cloudTex = createSoftCloudTexture();
  const vaporSystem = createVaporAndBurstSystem(cloudTex);
  canFloatGroup.add(vaporSystem.group);

  const bgParticles = createBgParticles(cloudTex);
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
    rootStyle.setProperty('--bg-1', adjustHex(drink.canColor, 10));
    rootStyle.setProperty('--bg-2', '#070911');

    targetAccentColor.set(drink.accentColor);
    targetLiquidColor.set(drink.liquidColor);

    if (drink.volume === '0.25 л') {
      targetCanScale.set(0.84, 0.92, 0.84);
    } else if (drink.volume === '0.5 л') {
      targetCanScale.set(1.04, 1.04, 1.04);
    } else {
      targetCanScale.set(1.0, 1.0, 1.0);
    }

    if (animateSwitch) {
      bgTitleWrap.classList.add('switching');
      setTimeout(() => {
        bgBrandSub.textContent = brand.name;
        bgTitle.textContent = drink.bgTitle;
        bgTitleWrap.classList.remove('switching');
      }, 150);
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

    const { map, roughnessMap } = generateLabelTextures(drink, brand, maxAniso);
    if (currentLabelTex) currentLabelTex.dispose();
    if (currentRoughTex) currentRoughTex.dispose();
    currentLabelTex = map;
    currentRoughTex = roughnessMap;

    canModel.sleeveMat.map = map;
    canModel.sleeveMat.roughnessMap = roughnessMap;
    canModel.sleeveMat.metalness = brand.finish === 'metallic' ? 0.82 : brand.finish === 'matte' ? 0.48 : 0.66;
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

  collapseBtn.addEventListener('click', () => {
    sound.playClick();
    const collapsed = infoCard.classList.toggle('collapsed');
    collapseBtn.setAttribute('aria-expanded', String(!collapsed));
  });

  soundBtn.addEventListener('click', () => {
    sound.ensureContext();
    const nextMuted = !sound.muted;
    sound.setMuted(nextMuted);
    soundBtn.classList.toggle('muted', nextMuted);
    if (!nextMuted) sound.playClick();
  });

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function updateFullscreenUI() {
    const active = isFullscreenActive();
    fullscreenBtn.classList.toggle('is-fullscreen', active);
    const label = fullscreenBtn.querySelector('.fs-label');
    if (label) label.textContent = active ? 'Обычный вид' : 'На весь экран';
  }

  fullscreenBtn.addEventListener('click', async () => {
    sound.playClick();
    const docEl = document.documentElement;
    try {
      if (!isFullscreenActive()) {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        } else {
          showToast('На iOS нажмите «Поделиться» → «На экран Домой» для полного экрана');
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        }
      }
    } catch {
      showToast('Браузер ограничил полноэкранный режим');
    }
    updateFullscreenUI();
  });

  document.addEventListener('fullscreenchange', updateFullscreenUI);
  document.addEventListener('webkitfullscreenchange', updateFullscreenUI);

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
  attachSwipe(infoCard);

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
    xrayBtnLabel.textContent = state.isXRay ? 'Закрыть банку' : 'Открыть и заглянуть';
    xrayHint.classList.toggle('visible', state.isXRay);

    camFromPos.copy(camera.position);
    targetFrom.copy(controls.target);

    if (state.isXRay) {
      camToPos.copy(xrayCamPos);
      targetTo.copy(xrayTarget);
      sound.playCanOpen();
      sound.startFizzLoop();
      vaporSystem.triggerGasBurst(canModel.root.scale);
    } else {
      camToPos.copy(normalCamPos);
      targetTo.copy(normalTarget);
      sound.playCanClose();
      sound.stopFizzLoop();
    }
    cameraTweenProgress = 0;
  }

  xrayBtn.addEventListener('click', toggleXRay);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });

  canvas.addEventListener('pointerup', (e) => {
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (dist > 7) return;
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(canModel.clickableMeshes, false);
    if (hits.length > 0) {
      toggleXRay();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons > 0) return;
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(canModel.clickableMeshes, false);
    canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  });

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
  // 8. ГЛАВНЫЙ ЦИКЛ АНИМАЦИИ И ФИЗИКИ (60 FPS)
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
      cameraTweenProgress = Math.min(1, cameraTweenProgress + dt * 1.55);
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

    const forceX = THREE.MathUtils.clamp(dAz * 4.0, -0.36, 0.36);
    const forceY = THREE.MathUtils.clamp(dPol * 4.0, -0.36, 0.36);
    tiltVelocity.x += (forceX - tiltCurrent.x * 16.0) * dt;
    tiltVelocity.y += (forceY - tiltCurrent.y * 16.0) * dt;
    tiltVelocity.multiplyScalar(Math.exp(-5.0 * dt));
    tiltCurrent.addScaledVector(tiltVelocity, dt);

    sloshEnergy = Math.max(
      sloshEnergy * Math.exp(-2.8 * dt),
      Math.min(1.0, angularSpeed * 0.2 + switchSpinBoost * 0.65)
    );

    if (state.isXRay && sloshEnergy > 0.32 && elapsed - lastBubbleAudioTime > 0.14) {
      sound.triggerBubblePop(1.7);
      lastBubbleAudioTime = elapsed;
    }

    const targetXray = state.isXRay ? 1 : 0;
    state.xrayMix = THREE.MathUtils.lerp(state.xrayMix, targetXray, Math.min(1, dt * 6.8));

    const openAngle = state.xrayMix;
    canModel.tabGroup.rotation.x = -0.52 * openAngle;
    canModel.flapPivot.rotation.x = 1.32 * openAngle;

    canModel.sleeveMat.opacity = THREE.MathUtils.lerp(1.0, 0.15, state.xrayMix);
    canModel.sleeveMat.depthWrite = state.xrayMix < 0.05;
    canModel.xrayShellMesh.visible = state.xrayMix > 0.01;
    canModel.xrayMat.uniforms.uOpacity.value = state.xrayMix;
    canModel.xrayMat.uniforms.uColor.value.copy(targetAccentColor);

    canModel.root.scale.lerp(targetCanScale, Math.min(1, dt * 6.0));

    canFloatGroup.position.y = Math.sin(elapsed * 1.65) * 0.045;
    if (!state.isXRay) {
      canModel.root.rotation.y += (0.24 + switchSpinBoost * 6.5) * dt;
    } else {
      canModel.root.rotation.y += (0.08 + switchSpinBoost * 4.0) * dt;
    }
    switchSpinBoost *= Math.exp(-5.0 * dt);

    rimBackLight.color.lerp(targetAccentColor, Math.min(1, dt * 5.0));
    currentLiquidColor.lerp(targetLiquidColor, Math.min(1, dt * 6.0));

    canModel.updateCondensation(dt, elapsed, state.xrayMix);
    liquidSystem.update(dt, elapsed, state.xrayMix, sloshEnergy, tiltCurrent, currentLiquidColor);
    vaporSystem.update(dt, elapsed, state.xrayMix);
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
