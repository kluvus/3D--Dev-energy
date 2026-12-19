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
    this.pourSource = null;
    this.pourFilter = null;
    this.pourGain = null;
    this.isPouringAudio = false;
  }

  ensureContext() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.8;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this.createNoiseBuffer(2.5);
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
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.8, this.ctx.currentTime, 0.04);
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

  playShakeSlosh() {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(280 + Math.random() * 140, now);
      bp.frequency.exponentialRampToValueAtTime(680, now + 0.07);
      bp.frequency.exponentialRampToValueAtTime(240, now + 0.15);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.17);
    }
  }

  playCanOpen(isExplosion = false) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;

    // Металлический щелчок ключа
    const snap = this.ctx.createOscillator();
    const snapGain = this.ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(isExplosion ? 1800 : 2450, now);
    snap.frequency.exponentialRampToValueAtTime(isExplosion ? 120 : 680, now + (isExplosion ? 0.12 : 0.035));
    snapGain.gain.setValueAtTime(isExplosion ? 0.72 : 0.42, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + (isExplosion ? 0.14 : 0.042));
    snap.connect(snapGain);
    snapGain.connect(this.masterGain);
    snap.start(now);
    snap.stop(now + 0.15);

    if (isExplosion) {
      // Глубокий хлопок давления при взрыве пены
      const boom = this.ctx.createOscillator();
      const boomGain = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(145, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.28);
      boomGain.gain.setValueAtTime(0.75, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      boom.connect(boomGain);
      boomGain.connect(this.masterGain);
      boom.start(now);
      boom.stop(now + 0.32);
    } else {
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
    }

    // Мощный «ПШИК» газов
    if (this.noiseBuffer) {
      const hiss = this.ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(isExplosion ? 1100 : 2200, now + 0.02);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = isExplosion ? 0.55 : 0.72;
      bp.frequency.setValueAtTime(isExplosion ? 4800 : 6400, now + 0.02);
      bp.frequency.exponentialRampToValueAtTime(1900, now + (isExplosion ? 1.55 : 0.85));

      const hissGain = this.ctx.createGain();
      hissGain.gain.setValueAtTime(0.001, now + 0.02);
      hissGain.gain.linearRampToValueAtTime(isExplosion ? 0.95 : 0.75, now + 0.05);
      hissGain.gain.exponentialRampToValueAtTime(0.001, now + (isExplosion ? 1.65 : 0.88));

      hiss.connect(hp);
      hp.connect(bp);
      bp.connect(hissGain);
      hissGain.connect(this.masterGain);
      hiss.start(now + 0.02);
      hiss.stop(now + 1.7);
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

  startPourSound() {
    if (!this.ensureContext() || this.isPouringAudio || !this.noiseBuffer) return;
    this.isPouringAudio = true;
    const now = this.ctx.currentTime;

    this.pourSource = this.ctx.createBufferSource();
    this.pourSource.buffer = this.noiseBuffer;
    this.pourSource.loop = true;

    this.pourFilter = this.ctx.createBiquadFilter();
    this.pourFilter.type = 'bandpass';
    this.pourFilter.Q.value = 3.2;
    this.pourFilter.frequency.setValueAtTime(420, now);

    this.pourGain = this.ctx.createGain();
    this.pourGain.gain.setValueAtTime(0.001, now);
    this.pourGain.gain.linearRampToValueAtTime(0.32, now + 0.25);

    this.pourSource.connect(this.pourFilter);
    this.pourFilter.connect(this.pourGain);
    this.pourGain.connect(this.masterGain);
    this.pourSource.start(now);
  }

  updatePourSound(fillRatio, isPouringStream) {
    if (!this.isPouringAudio || !this.ctx || !this.pourFilter || !this.pourGain) return;
    const now = this.ctx.currentTime;
    const targetFreq = 420 + fillRatio * 1050;
    this.pourFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.pourGain.gain.setTargetAtTime(isPouringStream ? 0.34 : 0.05, now, 0.1);
  }

  stopPourSound() {
    this.isPouringAudio = false;
    if (this.pourGain && this.ctx) {
      this.pourGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
    if (this.pourSource) {
      const src = this.pourSource;
      this.pourSource = null;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {}
      }, 220);
    }
  }
}

// ============================================================
// 2. УТИЛИТЫ ЦВЕТА И ЭТИКЕТКА 2048x1024 + METALNESS FOIL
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

function drawBrandPattern2K(ctx, mCtx, W, H, drink, brand) {
  const pattern = brand.pattern;
  const sec = drink.secondaryColor;
  const acc = drink.accentColor;

  ctx.save();
  mCtx.save();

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
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = sec;
    mCtx.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) {
      const bx = 140 + i * 225;
      const drawBolt = (targetCtx, sx, sy) => {
        targetCtx.beginPath();
        targetCtx.moveTo(bx * sx, 90 * sy);
        targetCtx.lineTo((bx + 85) * sx, 410 * sy);
        targetCtx.lineTo((bx + 22) * sx, 425 * sy);
        targetCtx.lineTo((bx + 115) * sx, 860 * sy);
        targetCtx.lineTo((bx - 16) * sx, 480 * sy);
        targetCtx.lineTo((bx + 42) * sx, 465 * sy);
        targetCtx.closePath();
        targetCtx.fill();
      };
      drawBolt(ctx, 1, 1);
      drawBolt(mCtx, 0.5, 0.5);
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
    mCtx.fillStyle = '#ffffff';
    [-92, 0, 92].forEach((offset, idx) => {
      const drawClaw = (targetCtx, sx, sy) => {
        targetCtx.beginPath();
        const topY = 120 + (idx === 1 ? -18 : 18);
        const botY = 470 + (idx === 1 ? 18 : -12);
        targetCtx.moveTo((cx + offset - 28) * sx, topY * sy);
        targetCtx.quadraticCurveTo((cx + offset + 18) * sx, ((topY + botY) * 0.5) * sy, (cx + offset - 10) * sx, botY * sy);
        targetCtx.lineTo((cx + offset + 18) * sx, (botY - 14) * sy);
        targetCtx.quadraticCurveTo((cx + offset + 46) * sx, ((topY + botY) * 0.5) * sy, (cx + offset + 12) * sx, (topY + 14) * sy);
        targetCtx.closePath();
        targetCtx.fill();
      };
      drawClaw(ctx, 1, 1);
      drawClaw(mCtx, 0.5, 0.5);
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

    mCtx.fillStyle = '#e8e8e8';
    mCtx.fillRect(0, 0, 512, 512);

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

    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = 7;
    mCtx.beginPath();
    mCtx.arc(512, 512 * 0.32, 64, 0, Math.PI * 2);
    mCtx.stroke();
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
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = acc;
    mCtx.fillStyle = '#ffffff';
    const drawFlash = (t, sx, sy) => {
      t.beginPath();
      t.moveTo(W * 0.53 * sx, 120 * sy);
      t.lineTo(W * 0.44 * sx, 340 * sy);
      t.lineTo(W * 0.51 * sx, 340 * sy);
      t.lineTo(W * 0.46 * sx, 540 * sy);
      t.lineTo(W * 0.58 * sx, 300 * sy);
      t.lineTo(W * 0.51 * sx, 300 * sy);
      t.closePath();
      t.fill();
    };
    drawFlash(ctx, 1, 1);
    drawFlash(mCtx, 0.5, 0.5);
  } else if (pattern === 'speed') {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#000000';
    for (let y = 0; y < H; y += 26) {
      for (let x = (y % 52 === 0 ? 0 : 13); x < W; x += 26) {
        ctx.fillRect(x, y, 12, 12);
      }
    }
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = acc;
    mCtx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) {
      const y = 170 + i * 74;
      const drawChev = (t, sx, sy) => {
        t.beginPath();
        t.moveTo(W * 0.36 * sx, y * sy);
        t.lineTo(W * 0.5 * sx, (y - 54) * sy);
        t.lineTo(W * 0.64 * sx, y * sy);
        t.lineTo(W * 0.64 * sx, (y + 28) * sy);
        t.lineTo(W * 0.5 * sx, (y - 26) * sy);
        t.lineTo(W * 0.36 * sx, (y + 28) * sy);
        t.closePath();
        t.fill();
      };
      drawChev(ctx, 1, 1);
      drawChev(mCtx, 0.5, 0.5);
    }
  } else if (pattern === 'circuit') {
    ctx.strokeStyle = acc;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.44;
    mCtx.strokeStyle = '#dcdcdc';
    mCtx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const y = 120 + i * 66;
      const drawLine = (t, sx, sy) => {
        t.beginPath();
        t.moveTo(0, y * sy);
        t.lineTo(W * 0.26 * sx, y * sy);
        t.lineTo(W * 0.32 * sx, (y + (i % 2 === 0 ? 36 : -36)) * sy);
        t.lineTo(W * 0.68 * sx, (y + (i % 2 === 0 ? 36 : -36)) * sy);
        t.lineTo(W * 0.74 * sx, y * sy);
        t.lineTo(W * sx, y * sy);
        t.stroke();
      };
      drawLine(ctx, 1, 1);
      drawLine(mCtx, 0.5, 0.5);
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
    mCtx.fillStyle = '#ffffff';
    const cx = W * 0.5;
    const cy = 220;
    const drawCrown = (t, sx, sy) => {
      t.beginPath();
      t.moveTo((cx - 105) * sx, (cy + 52) * sy);
      t.lineTo((cx - 120) * sx, (cy - 42) * sy);
      t.lineTo((cx - 52) * sx, (cy + 6) * sy);
      t.lineTo(cx * sx, (cy - 66) * sy);
      t.lineTo((cx + 52) * sx, (cy + 6) * sy);
      t.lineTo((cx + 120) * sx, (cy - 42) * sy);
      t.lineTo((cx + 105) * sx, (cy + 52) * sy);
      t.closePath();
      t.fill();
    };
    drawCrown(ctx, 1, 1);
    drawCrown(mCtx, 0.5, 0.5);
  }

  mCtx.restore();
  ctx.restore();
}

function generateLabelTextures(drink, brand, maxAnisotropy = 16) {
  const W = 2048;
  const H = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d');

  // Карта металлизированной фольги (metalnessMap)
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 1024;
  metalCanvas.height = 512;
  const mCtx = metalCanvas.getContext('2d');
  const baseMetal = brand.finish === 'metallic' ? 180 : brand.finish === 'matte' ? 85 : 130;
  mCtx.fillStyle = `rgb(${baseMetal}, ${baseMetal}, ${baseMetal})`;
  mCtx.fillRect(0, 0, 1024, 512);

  // Фон этикетки
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, adjustHex(drink.canColor, 26));
  baseGrad.addColorStop(0.5, drink.canColor);
  baseGrad.addColorStop(1, adjustHex(drink.canColor, -36));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  const radGlow = ctx.createRadialGradient(W * 0.5, H * 0.48, 30, W * 0.5, H * 0.48, 620);
  radGlow.addColorStop(0, adjustHex(drink.accentColor, 15));
  radGlow.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  drawBrandPattern2K(ctx, mCtx, W, H, drink, brand);

  // Металлизированная верхняя и нижняя фольгированные окантовки
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillRect(0, H - 68, W, 68);
  mCtx.fillStyle = '#f2f2f2';
  mCtx.fillRect(0, 0, 1024, 28);
  mCtx.fillRect(0, 512 - 34, 1024, 34);

  // Фронтальная типографика и фольга на логотипах
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const plateGrad = ctx.createRadialGradient(W * 0.5, H * 0.58, 50, W * 0.5, H * 0.58, 490);
  plateGrad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  plateGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = plateGrad;
  ctx.fillRect(W * 0.22, H * 0.22, W * 0.56, H * 0.68);

  // Значок ENERGY DRINK
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.strokeStyle = drink.accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(W * 0.5 - 165, 76, 330, 40, 20);
  ctx.fill();
  ctx.stroke();

  mCtx.strokeStyle = '#ffffff';
  mCtx.lineWidth = 2;
  mCtx.beginPath();
  mCtx.roundRect(512 - 82, 38, 165, 20, 10);
  mCtx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px "Montserrat", sans-serif';
  ctx.fillText('⚡ ENERGY DRINK', W * 0.5, 97);

  // Объёмный логотип бренда + фольга на metalnessMap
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

  mCtx.save();
  mCtx.textAlign = 'center';
  mCtx.textBaseline = 'middle';
  mCtx.fillStyle = '#ffffff';
  mCtx.font = '900 51px "Unbounded", "Montserrat", sans-serif';
  mCtx.fillText(brand.name, 512, 512 * 0.52, 1024 * 0.44);
  mCtx.restore();

  // Вкус и подзаголовок
  ctx.font = '900 50px "Montserrat", sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillText(drink.name.toUpperCase(), W * 0.5 + 3, H * 0.62 + 3, W * 0.44);
  ctx.fillStyle = drink.accentColor;
  ctx.fillText(drink.name.toUpperCase(), W * 0.5, H * 0.62, W * 0.44);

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

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Unbounded", sans-serif';
  ctx.fillText(drink.volume.toUpperCase(), W * 0.5, H - 34);
  ctx.restore();

  // Таблица пищевой ценности и штрих-код на задней стороне
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.roundRect(56, 145, 360, 440, 18);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Montserrat", sans-serif';
  ctx.fillText('ПИЩЕВАЯ ЦЕННОСТЬ (100 МЛ)', 78, 192);
  ctx.fillStyle = drink.accentColor;
  ctx.fillRect(78, 206, 316, 3);

  const rows = [
    ['Энерг. ценность', drink.sugarFree ? '2 ккал' : '45 ккал'],
    ['Кофеин', brand.caffeine],
    ['Таурин', brand.taurine],
    ['Углеводы / Сахар', drink.sugarFree ? '0 г' : '11 г'],
    ['Витамины', 'B3, B5, B6, B12']
  ];
  ctx.font = '600 18px "Montserrat", sans-serif';
  rows.forEach(([k, v], i) => {
    const ry = 246 + i * 42;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.textAlign = 'left';
    ctx.fillText(k, 78, ry);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(v, 394, ry);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(78, ry + 14, 316, 1);
  });

  ctx.textAlign = 'left';
  ctx.font = '500 14px "Montserrat", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillText('Пить охлаждённым. Не более 1 банки в сутки.', 78, 494);
  ctx.fillText(`Номинальный объём: ${drink.volume}`, 78, 520);

  // Реалистичный штрих-код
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
  while (barX < bcX + bcW - 24) {
    const w = 2 + Math.floor(Math.random() * 6);
    ctx.fillRect(barX, bcY + 20, w, 148);
    barX += w + 2 + Math.floor(Math.random() * 5);
  }
  ctx.font = '700 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('4  607025  391048', bcX + bcW * 0.5, bcY + bcH - 22);
  ctx.restore();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(16, maxAnisotropy);
  map.needsUpdate = true;

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.anisotropy = Math.min(8, maxAnisotropy);
  metalnessMap.needsUpdate = true;

  return { map, metalnessMap };
}

// ============================================================
// 3. ПОДИУМ ИЗ МОКРОГО СЛАНЦА С ОТРАЖЕНИЯМИ И НЕОНОВЫМ КОЛЬЦОМ
// ============================================================
function createPodium() {
  const group = new THREE.Group();

  // Процедурные карты мокрого тёмного сланца
  const size = 512;
  const colC = document.createElement('canvas');
  colC.width = size;
  colC.height = size;
  const cCtx = colC.getContext('2d');

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = size;
  bumpC.height = size;
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#141720';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#626262';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Слоистые трещины сланца
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 30 + Math.random() * 140;
    const h = 8 + Math.random() * 50;
    const tone = 16 + Math.floor(Math.random() * 20);
    cCtx.fillStyle = `rgba(${tone}, ${tone + 3}, ${tone + 9}, 0.55)`;
    cCtx.fillRect(x, y, w, h);

    const bTone = 90 + Math.floor(Math.random() * 85);
    bCtx.fillStyle = `rgba(${bTone}, ${bTone}, ${bTone}, 0.35)`;
    bCtx.fillRect(x, y, w, h);
  }

  // Глянцевые влажные лужицы на камне (низкая шероховатость)
  for (let i = 0; i < 24; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const pr = 25 + Math.random() * 75;
    const rg = rCtx.createRadialGradient(px, py, 4, px, py, pr);
    rg.addColorStop(0, 'rgba(14, 14, 14, 0.92)');
    rg.addColorStop(0.65, 'rgba(32, 32, 32, 0.55)');
    rg.addColorStop(1, 'rgba(98, 98, 98, 0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(px, py, pr, 0, Math.PI * 2);
    rCtx.fill();
  }

  const colTex = new THREE.CanvasTexture(colC);
  colTex.colorSpace = THREE.SRGBColorSpace;
  colTex.wrapS = colTex.wrapT = THREE.RepeatWrapping;

  const roughTex = new THREE.CanvasTexture(roughC);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;

  const bumpTex = new THREE.CanvasTexture(bumpC);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;

  const slateMat = new THREE.MeshStandardMaterial({
    map: colTex,
    roughnessMap: roughTex,
    bumpMap: bumpTex,
    bumpScale: 0.02,
    metalness: 0.25,
    roughness: 0.65,
    envMapIntensity: 1.8
  });

  // Основная плита с фаской
  const podiumGeo = new THREE.CylinderGeometry(2.26, 2.42, 0.22, 80);
  const podiumMesh = new THREE.Mesh(podiumGeo, slateMat);
  podiumMesh.position.y = -1.37;
  group.add(podiumMesh);

  // Нижнее основание-цоколь
  const baseGeo = new THREE.CylinderGeometry(2.44, 2.52, 0.12, 80);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d14,
    metalness: 0.7,
    roughness: 0.35
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -1.52;
  group.add(baseMesh);

  // Неоновое кольцо подсветки по краю подиума
  const neonMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff2453')
  });
  const neonRing = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.024, 16, 128), neonMat);
  neonRing.rotation.x = Math.PI / 2;
  neonRing.position.y = -1.275;
  group.add(neonRing);

  // Мягкое радиальное свечение под подиумом
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;
  const gCtx = glowCanvas.getContext('2d');
  const gg = gCtx.createRadialGradient(128, 128, 55, 128, 128, 128);
  gg.addColorStop(0, 'rgba(255,255,255,0.75)');
  gg.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  gg.addColorStop(1, 'rgba(255,255,255,0)');
  gCtx.fillStyle = gg;
  gCtx.fillRect(0, 0, 256, 256);

  const glowMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(glowCanvas),
    color: new THREE.Color('#ff2453'),
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const glowDisc = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), glowMat);
  glowDisc.rotation.x = -Math.PI / 2;
  glowDisc.position.y = -1.258;
  group.add(glowDisc);

  function update(dt, accentColor) {
    neonMat.color.lerp(accentColor, Math.min(1, dt * 5));
    glowMat.color.lerp(accentColor, Math.min(1, dt * 5));
  }

  return { group, update };
}

// ============================================================
// 4. ПАРЯЩИЕ 3D-ИНГРЕДИЕНТЫ (ЛЬДИНКИ, ЦИТРУСЫ, ЯГОДЫ, БРЫЗГИ)
// ============================================================
function createFloatingIngredients() {
  const group = new THREE.Group();
  let items = [];

  const iceGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf7ff,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.62,
    envMapIntensity: 2.5
  });

  function makeIngredientMesh(type, accentColor, liquidColor) {
    const holder = new THREE.Group();

    if (type === 'citrus' || type === 'tropical') {
      // 3D-долька цитруса (кожура + мякоть)
      const rind = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.045, 24, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: type === 'tropical' ? '#ff9900' : accentColor, roughness: 0.45 })
      );
      const pith = new THREE.Mesh(
        new THREE.CylinderGeometry(0.175, 0.175, 0.05, 24, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#fff8e8', roughness: 0.6 })
      );
      const pulp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.155, 0.054, 24, 1, false, 0, Math.PI),
        new THREE.MeshPhysicalMaterial({ color: liquidColor, roughness: 0.18, clearcoat: 0.8 })
      );
      holder.add(rind, pith, pulp);
    } else if (type === 'watermelon') {
      // Треугольный ломтик арбуза
      const slice = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.055, 18, 1, false, 0, Math.PI * 0.45),
        new THREE.MeshPhysicalMaterial({ color: '#ff2b55', roughness: 0.22, clearcoat: 0.6 })
      );
      const rind = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.052, 18, 1, true, 0, Math.PI * 0.45),
        new THREE.MeshStandardMaterial({ color: '#1b8f38', roughness: 0.4, side: THREE.DoubleSide })
      );
      holder.add(slice, rind);
    } else if (type === 'blueberry' || type === 'cranberry' || type === 'cherry' || type === 'grape' || type === 'pomegranate') {
      const bCol = type === 'blueberry' ? '#243bb5'
        : type === 'grape' ? '#7b2cbf'
        : type === 'cherry' ? '#800f2f'
        : '#c90e36';
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 18, 18),
        new THREE.MeshPhysicalMaterial({ color: bCol, roughness: 0.15, clearcoat: 0.9, envMapIntensity: 2.0 })
      );
      holder.add(berry);
      if (type === 'cherry' || type === 'blueberry') {
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8),
          new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.6 })
        );
        stem.position.set(0.02, 0.14, 0);
        stem.rotation.z = -0.25;
        holder.add(stem);
      }
    } else if (type === 'raspberry' || type === 'strawberry') {
      const bCol = type === 'raspberry' ? '#e6196b' : '#ff2442';
      const mat = new THREE.MeshPhysicalMaterial({ color: bCol, roughness: 0.24, clearcoat: 0.7 });
      if (type === 'raspberry') {
        for (let k = 0; k < 7; k++) {
          const a = (k / 6) * Math.PI * 2;
          const drupe = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), mat);
          drupe.position.set(k === 0 ? 0 : Math.cos(a) * 0.055, (k % 2) * 0.04, k === 0 ? 0 : Math.sin(a) * 0.055);
          holder.add(drupe);
        }
      } else {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.19, 16), mat);
        cone.rotation.x = Math.PI;
        const leaf = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.02, 0.02, 6),
          new THREE.MeshStandardMaterial({ color: '#2b9348', roughness: 0.5 })
        );
        leaf.position.y = 0.095;
        holder.add(cone, leaf);
      }
    } else if (type === 'mint') {
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, -0.14);
      leafShape.quadraticCurveTo(0.12, -0.02, 0, 0.16);
      leafShape.quadraticCurveTo(-0.12, -0.02, 0, -0.14);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005 });
      const leafMesh = new THREE.Mesh(
        leafGeo,
        new THREE.MeshPhysicalMaterial({ color: '#22c55e', roughness: 0.32, clearcoat: 0.5 })
      );
      holder.add(leafMesh);
    } else if (type === 'apple' || type === 'peach' || type === 'mango' || type === 'plum' || type === 'banana') {
      const fCol = type === 'apple' ? '#52b788'
        : type === 'peach' ? '#ff7b54'
        : type === 'mango' ? '#ffa600'
        : type === 'banana' ? '#ffe135'
        : '#6d28d9';
      const wedge = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.052, 12, 22, Math.PI * 0.95),
        new THREE.MeshPhysicalMaterial({ color: fCol, roughness: 0.25, clearcoat: 0.65 })
      );
      holder.add(wedge);
    } else if (type === 'pineapple') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.12, 0.048, 12, 24),
        new THREE.MeshPhysicalMaterial({ color: '#ffd000', roughness: 0.28, clearcoat: 0.6 })
      );
      holder.add(ring);
    } else if (type === 'sakura') {
      const petalShape = new THREE.Shape();
      petalShape.moveTo(0, 0);
      petalShape.bezierCurveTo(0.09, 0.08, 0.08, 0.2, 0, 0.22);
      petalShape.bezierCurveTo(-0.08, 0.2, -0.09, 0.08, 0, 0);
      const petal = new THREE.Mesh(
        new THREE.ExtrudeGeometry(petalShape, { depth: 0.01, bevelEnabled: false }),
        new THREE.MeshPhysicalMaterial({ color: '#ff9ec4', roughness: 0.35, clearcoat: 0.4 })
      );
      holder.add(petal);
    } else {
      // Энергетические кристаллы / искры (для Original / Zero / Cola)
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshPhysicalMaterial({
          color: accentColor,
          emissive: new THREE.Color(accentColor).multiplyScalar(0.35),
          roughness: 0.08,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.85
        })
      );
      holder.add(crystal);
    }

    return holder;
  }

  function rebuildForDrink(drink) {
    // Очистка предыдущих объектов
    items.forEach(item => {
      group.remove(item.mesh);
    });
    items = [];

    const total = 11;
    for (let i = 0; i < total; i++) {
      let mesh;
      if (i < 4) {
        // 4 кубика льда
        mesh = new THREE.Mesh(iceGeo, iceMat);
        mesh.scale.setScalar(0.85 + Math.random() * 0.45);
      } else if (i < 6) {
        // 2 глянцевые капли/брызги сока
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.055 + Math.random() * 0.03, 14, 14),
          new THREE.MeshPhysicalMaterial({
            color: drink.liquidColor,
            roughness: 0.05,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.85
          })
        );
        mesh.scale.set(1, 1.35, 1);
      } else {
        // 5 тематических 3D-фруктов/ягод/кристаллов
        mesh = makeIngredientMesh(drink.ingredient || 'energy', drink.accentColor, drink.liquidColor);
      }

      const angle = (i / total) * Math.PI * 2 + Math.random() * 0.4;
      const radius = 1.15 + Math.random() * 0.72;
      const baseY = -0.68 + Math.random() * 1.68;

      items.push({
        mesh,
        angle,
        radius,
        baseY,
        orbitSpeed: (0.14 + Math.random() * 0.16) * (i % 2 === 0 ? 1 : -1),
        bobSpeed: 1.2 + Math.random() * 1.1,
        bobPhase: Math.random() * Math.PI * 2,
        rotSpeedX: (Math.random() - 0.5) * 1.1,
        rotSpeedY: (Math.random() - 0.5) * 1.2
      });
      group.add(mesh);
    }
  }

  function update(dt, elapsed, spreadFactor = 1.0) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      it.angle += it.orbitSpeed * dt;
      const r = it.radius * spreadFactor;
      it.mesh.position.x = Math.cos(it.angle) * r;
      it.mesh.position.z = Math.sin(it.angle) * r;
      it.mesh.position.y = it.baseY + Math.sin(elapsed * it.bobSpeed + it.bobPhase) * 0.11;
      it.mesh.rotation.x += it.rotSpeedX * dt;
      it.mesh.rotation.y += it.rotSpeedY * dt;
    }
  }

  return { group, rebuildForDrink, update };
}

// ============================================================
// 5. ГЕОМЕТРИЯ БАНКИ + СТИРАЕМЫЙ ИНЕЙ + ДЕТАЛЬНАЯ КРЫШКА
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

  // Динамический Canvas для стирания инея и глянцевых влажных дорожек
  const RW = 512;
  const RH = 256;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = RW;
  roughCanvas.height = RH;
  const rCtx = roughCanvas.getContext('2d');
  const dynamicRoughTex = new THREE.CanvasTexture(roughCanvas);

  const frostCanvas = document.createElement('canvas');
  frostCanvas.width = RW;
  frostCanvas.height = RH;
  const fCtx = frostCanvas.getContext('2d');
  const frostAlphaTex = new THREE.CanvasTexture(frostCanvas);

  function resetFrost(finishType = 'glossy') {
    const baseRough = finishType === 'matte' ? 185 : finishType === 'metallic' ? 125 : 148;
    rCtx.fillStyle = `rgb(${baseRough}, ${baseRough}, ${baseRough})`;
    rCtx.fillRect(0, 0, RW, RH);
    dynamicRoughTex.needsUpdate = true;

    // Равномерный холодный слой испарины
    fCtx.fillStyle = 'rgb(155, 155, 155)';
    fCtx.fillRect(0, 0, RW, RH);
    for (let i = 0; i < 420; i++) {
      const shade = 110 + Math.floor(Math.random() * 110);
      fCtx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.35)`;
      fCtx.beginPath();
      fCtx.arc(Math.random() * RW, Math.random() * RH, 2 + Math.random() * 8, 0, Math.PI * 2);
      fCtx.fill();
    }
    frostAlphaTex.needsUpdate = true;
  }

  function wipeAtUV(uv) {
    if (!uv) return;
    const cx = uv.x * RW;
    const cy = (1 - uv.y) * RH;

    // Стираем матовый иней (чёрный на alphaMap = прозрачно)
    const fGrad = fCtx.createRadialGradient(cx, cy, 3, cx, cy, 26);
    fGrad.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
    fGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.55)');
    fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fCtx.fillStyle = fGrad;
    fCtx.beginPath();
    fCtx.arc(cx, cy, 26, 0, Math.PI * 2);
    fCtx.fill();
    frostAlphaTex.needsUpdate = true;

    // Делаем след глянцевым и влажным на roughnessMap
    const rGrad = rCtx.createRadialGradient(cx, cy, 3, cx, cy, 26);
    rGrad.addColorStop(0, 'rgba(16, 16, 16, 0.92)');
    rGrad.addColorStop(0.7, 'rgba(28, 28, 28, 0.45)');
    rGrad.addColorStop(1, 'rgba(28, 28, 28, 0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, 26, 0, Math.PI * 2);
    rCtx.fill();
    dynamicRoughTex.needsUpdate = true;
  }

  resetFrost('glossy');

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.85,
    roughness: 0.72,
    roughnessMap: dynamicRoughTex,
    transparent: true,
    opacity: 1.0,
    envMapIntensity: 1.75
  });

  const bodyMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
  bodyMesh.rotation.y = Math.PI;
  root.add(bodyMesh);

  // Слой матового конденсата (испарина)
  const frostMat = new THREE.MeshStandardMaterial({
    color: 0xe6f4ff,
    roughness: 0.88,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34,
    alphaMap: frostAlphaTex,
    depthWrite: false
  });
  const frostMesh = new THREE.Mesh(sleeveGeo, frostMat);
  frostMesh.rotation.y = Math.PI;
  frostMesh.scale.setScalar(1.003);
  root.add(frostMesh);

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
  xrayShellMesh.scale.setScalar(1.005);
  xrayShellMesh.visible = false;
  root.add(xrayShellMesh);

  // Хромированный алюминий
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf0f4fa,
    metalness: 0.96,
    roughness: 0.15,
    envMapIntensity: 1.9
  });

  const bottomPoints = [
    new THREE.Vector2(0.0, -1.19),
    new THREE.Vector2(0.46, -1.17),
    new THREE.Vector2(0.54, -1.25),
    new THREE.Vector2(0.57, -1.24),
    new THREE.Vector2(0.565, -1.19)
  ];
  const bottomRim = new THREE.Mesh(new THREE.LatheGeometry(bottomPoints, 72), chromeMat);
  root.add(bottomRim);

  // Детализированный рельефный ободок крышки
  const topRimPoints = [
    new THREE.Vector2(0.495, 1.212),
    new THREE.Vector2(0.525, 1.226),
    new THREE.Vector2(0.546, 1.282),
    new THREE.Vector2(0.574, 1.302),
    new THREE.Vector2(0.596, 1.275),
    new THREE.Vector2(0.574, 1.232)
  ];
  const topRim = new THREE.Mesh(new THREE.LatheGeometry(topRimPoints, 72), chromeMat);
  root.add(topRim);

  // Тёмная внутренняя полость под отверстием (темнеет при открытии крышки в обычном режиме)
  const cavityMat = new THREE.MeshBasicMaterial({
    color: 0x05060a,
    transparent: true,
    opacity: 0.95
  });
  const cavityDisc = new THREE.Mesh(new THREE.CircleGeometry(0.52, 32), cavityMat);
  cavityDisc.rotation.x = -Math.PI / 2;
  cavityDisc.position.y = 1.195;
  root.add(cavityDisc);

  // Крышка с каплевидным отверстием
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

  // Продавленный контур отверстия и концентрические рельефные бороздки
  const innerBead = new THREE.Mesh(new THREE.TorusGeometry(0.495, 0.012, 12, 64), chromeMat);
  innerBead.rotation.x = Math.PI / 2;
  innerBead.position.y = 1.226;
  root.add(innerBead);

  const mouthPts = mouthHole.getPoints(32).map(p => new THREE.Vector3(p.x, 1.225, p.y));
  const mouthCurve = new THREE.CatmullRomCurve3(mouthPts, true);
  const mouthScoreMesh = new THREE.Mesh(
    new THREE.TubeGeometry(mouthCurve, 40, 0.008, 8, true),
    new THREE.MeshStandardMaterial({ color: 0x222633, metalness: 0.85, roughness: 0.4 })
  );
  root.add(mouthScoreMesh);

  // Алюминиевая заслонка отверстия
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

  // Детализированный 3D-язычок + заклёпка с шайбой в центре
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

  const rivetCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.008, 10, 24),
    chromeMat
  );
  rivetCollar.rotation.x = Math.PI / 2;
  rivetCollar.position.set(0, 0.004, 0.01);
  tabGroup.add(rivetCollar);

  const rivetHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 0.028, 20),
    chromeMat
  );
  rivetHead.position.set(0, 0.005, 0.01);
  tabGroup.add(rivetHead);
  root.add(tabGroup);

  const lidHitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.18, 24),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  lidHitMesh.position.y = 1.26;
  root.add(lidHitMesh);

  // Капли конденсата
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

  const staticCount = 220;
  const staticDroplets = new THREE.InstancedMesh(dropletGeo, dropletMat, staticCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < staticCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const y = -0.98 + Math.random() * 1.98;
    const r = R + 0.002;
    dummy.position.set(Math.sin(theta) * r, y, Math.cos(theta) * r);
    dummy.rotation.set(0, theta, 0);
    const s = 0.35 + Math.random() * 0.9;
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
    frostMesh.visible = vis > 0.02;
    frostMat.opacity = 0.34 * vis;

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
    frostMesh,
    xrayShellMesh,
    xrayMat,
    chromeMat,
    cavityDisc,
    cavityMat,
    flapPivot,
    tabGroup,
    clickableLidMeshes: [lidHitMesh, lidMesh, tabMesh, topRim, flapMesh],
    resetFrost,
    wipeAtUV,
    updateCondensation
  };
}

// ============================================================
// 6. ЖИДКОСТЬ ВНУТРИ БАНКИ (X-RAY + ВОЛНЫ + ПУЗЫРЬКИ)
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
// 7. СИСТЕМА «НАЛИТЬ В ХРУСТАЛЬНЫЙ БОКАЛ» (СТРУЯ + ПЕНА + ЛЁД)
// ============================================================
function createPourSystem() {
  const root = new THREE.Group();

  // Хрустальный стакан на подиуме справа
  const glassGroup = new THREE.Group();
  glassGroup.position.set(0.95, -1.26, 0.14);
  glassGroup.scale.setScalar(0.001);
  glassGroup.visible = false;
  root.add(glassGroup);

  const glassProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.51, 0.06),
    new THREE.Vector2(0.58, 1.52),
    new THREE.Vector2(0.59, 1.56),
    new THREE.Vector2(0.555, 1.56),
    new THREE.Vector2(0.54, 1.51),
    new THREE.Vector2(0.47, 0.16),
    new THREE.Vector2(0.0, 0.15)
  ];
  const glassGeo = new THREE.LatheGeometry(glassProfile, 64);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.36,
    envMapIntensity: 2.6,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassGroup.add(glassMesh);

  // Жидкость внутри стакана
  const glassLiqHeight = 1.24;
  const glassLiqGeo = new THREE.CylinderGeometry(0.525, 0.455, glassLiqHeight, 48);
  glassLiqGeo.translate(0, glassLiqHeight * 0.5, 0);
  const glassLiqMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff1744'),
    emissive: new THREE.Color('#ff1744').multiplyScalar(0.22),
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.86
  });
  const glassLiqMesh = new THREE.Mesh(glassLiqGeo, glassLiqMat);
  glassLiqMesh.position.y = 0.155;
  glassLiqMesh.scale.y = 0.001;
  glassGroup.add(glassLiqMesh);

  // Шапка белой пены сверху жидкости в стакане
  const foamMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color('#ff1744') },
      uAlpha: { value: 0 }
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 16.0 + uTime * 7.0) * cos(p.z * 16.0 - uTime * 6.0) * 0.015;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTint;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        float bubbles = 0.5 + 0.5 * sin(vUv.x * 48.0 + uTime * 3.0) * cos(vUv.y * 48.0 - uTime * 2.5);
        vec3 col = mix(mix(uTint, vec3(1.0), 0.78), vec3(1.0), bubbles * 0.75);
        gl_FragColor = vec4(col, uAlpha);
      }
    `,
    transparent: true,
    depthWrite: false
  });
  const foamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.505, 0.08, 40, 4), foamMat);
  foamMesh.position.y = 0.18;
  glassGroup.add(foamMesh);

  // Кубики льда внутри стакана (всплывают вместе с напитком)
  const glassIceCubes = [];
  const gIceGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  const gIceMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f9ff,
    roughness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.65,
    envMapIntensity: 2.4
  });
  for (let i = 0; i < 4; i++) {
    const cube = new THREE.Mesh(gIceGeo, gIceMat);
    const a = (i / 4) * Math.PI * 2 + 0.3;
    cube.position.set(Math.cos(a) * 0.18, 0.28 + i * 0.07, Math.sin(a) * 0.18);
    cube.rotation.set(i * 0.6, i * 0.9, i * 0.4);
    glassGroup.add(cube);
    glassIceCubes.push({ mesh: cube, baseOffset: i * 0.04, phase: i * 1.4 });
  }

  // Пузырьки внутри стакана
  const gBubbleCount = 70;
  const gBubbleInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.015, 6, 6), new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.75,
    depthWrite: false
  }), gBubbleCount);
  const gBubbleData = [];
  for (let i = 0; i < gBubbleCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.4;
    gBubbleData.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      y: Math.random(),
      speed: 0.55 + Math.random() * 0.7,
      scale: 0.6 + Math.random() * 0.9
    });
  }
  glassGroup.add(gBubbleInst);

  // Струя напитка из горлышка банки в стакан (шейдер потока)
  const streamCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.08, 0.88, 0.14),
    new THREE.Vector3(0.55, 0.82, 0.14),
    new THREE.Vector3(0.95, -0.5, 0.14)
  );
  const streamGeo = new THREE.TubeGeometry(streamCurve, 28, 0.048, 14, false);
  const streamMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#ff1744') },
      uAlpha: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        float flow = 0.55 + 0.45 * sin(vUv.x * 26.0 - uTime * 18.0);
        float fizz = 0.5 + 0.5 * sin(vUv.x * 65.0 - uTime * 28.0 + vUv.y * 12.0);
        vec3 col = mix(uColor, vec3(1.0), flow * 0.35 + fizz * 0.25);
        gl_FragColor = vec4(col, uAlpha * (0.78 + flow * 0.2));
      }
    `,
    transparent: true,
    depthWrite: false
  });
  const streamMesh = new THREE.Mesh(streamGeo, streamMat);
  streamMesh.visible = false;
  root.add(streamMesh);

  const dummy = new THREE.Object3D();

  function update(dt, elapsed, isPouring, pourProgress, fillLevel, liquidColor) {
    // Появление / исчезновение стакана
    const targetScale = isPouring ? 1.0 : 0.001;
    const curScale = THREE.MathUtils.lerp(glassGroup.scale.x, targetScale, Math.min(1, dt * 6.5));
    glassGroup.scale.setScalar(curScale);
    glassGroup.visible = curScale > 0.02;

    if (!glassGroup.visible) {
      streamMesh.visible = false;
      return;
    }

    glassLiqMat.color.copy(liquidColor);
    glassLiqMat.emissive.copy(liquidColor).multiplyScalar(0.24);
    glassLiqMesh.scale.y = Math.max(0.001, fillLevel);
    glassLiqMesh.visible = fillLevel > 0.01;

    const topY = 0.155 + fillLevel * glassLiqHeight;
    foamMat.uniforms.uTime.value = elapsed;
    foamMat.uniforms.uTint.value.copy(liquidColor);
    foamMat.uniforms.uAlpha.value = fillLevel > 0.03 ? 0.92 : 0.0;
    foamMesh.position.y = topY + 0.015;
    foamMesh.scale.setScalar(0.88 + fillLevel * 0.12);

    // Всплывающие кубики льда в стакане
    for (let i = 0; i < glassIceCubes.length; i++) {
      const c = glassIceCubes[i];
      const targetIceY = Math.max(0.28 + c.baseOffset, topY - 0.12 - c.baseOffset * 0.5);
      c.mesh.position.y = THREE.MathUtils.lerp(c.mesh.position.y, targetIceY, Math.min(1, dt * 5));
      c.mesh.rotation.z += Math.sin(elapsed * 1.5 + c.phase) * 0.18 * dt;
    }

    // Пузырьки внутри стакана
    gBubbleInst.visible = fillLevel > 0.04;
    if (gBubbleInst.visible) {
      for (let i = 0; i < gBubbleCount; i++) {
        const b = gBubbleData[i];
        b.y += b.speed * dt;
        if (b.y > 1.0) b.y = 0.02;
        const py = 0.16 + b.y * (fillLevel * glassLiqHeight);
        dummy.position.set(b.x, py, b.z);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        gBubbleInst.setMatrixAt(i, dummy.matrix);
      }
      gBubbleInst.instanceMatrix.needsUpdate = true;
    }

    // Струя газировки активна во время наклона и наполнения
    const showStream = isPouring && pourProgress > 0.55 && fillLevel < 0.95;
    streamMesh.visible = showStream;
    if (showStream) {
      const endY = -1.26 + topY;
      streamCurve.v2.set(0.95, endY, 0.14);
      streamMesh.geometry.dispose();
      streamMesh.geometry = new THREE.TubeGeometry(streamCurve, 24, 0.046, 12, false);
      streamMat.uniforms.uTime.value = elapsed;
      streamMat.uniforms.uColor.value.copy(liquidColor);
      streamMat.uniforms.uAlpha.value = 0.92;
    }
  }

  return { root, update };
}

// ============================================================
// 8. ХОЛОДНЫЙ ПАР, ВЫБРОС ГАЗА И ВЗРЫВ ПЕНЫ ПРИ ВЗБАЛТЫВАНИИ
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

function createVaporAndExplosionSystem(cloudTex) {
  const group = new THREE.Group();

  // Лёгкий холодный туман вокруг закрытой банки
  const chillCount = 40;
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
    opacity: 0.15,
    depthWrite: false
  });
  group.add(new THREE.Points(chillGeo, chillMat));

  // Облако CO2 при обычном «пшике»
  const burstCount = 90;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = [];
  for (let i = 0; i < burstCount; i++) {
    burstPos[i * 3 + 1] = -50;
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
  group.add(new THREE.Points(burstGeo, burstMat));

  // 3D-фонтан брызг и пены при взрыве после взбалтывания
  const splashCount = 170;
  const splashGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const splashMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, splashCount);
  const splashState = [];
  for (let i = 0; i < splashCount; i++) {
    splashState.push({
      pos: new THREE.Vector3(0, -50, 0),
      vel: new THREE.Vector3(),
      scale: 0.5 + Math.random() * 1.1
    });
  }
  splashInst.visible = false;
  group.add(splashInst);

  let burstLife = 0;
  let explosionLife = 0;
  const dummy = new THREE.Object3D();

  function triggerGasBurst(canScale, isExplosion = false, liquidColor = null) {
    burstLife = 1.0;
    const arr = burstGeo.attributes.position.array;
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spread = 0.05 + Math.random() * 0.14;
      arr[i * 3] = Math.cos(a) * spread * canScale.x;
      arr[i * 3 + 1] = 1.24 * canScale.y;
      arr[i * 3 + 2] = (0.26 + Math.sin(a) * spread) * canScale.z;

      const mult = isExplosion ? 2.2 : 1.0;
      burstVel[i].x = (Math.random() - 0.5) * 1.1 * mult;
      burstVel[i].y = (1.35 + Math.random() * 2.1) * mult;
      burstVel[i].z = (0.18 + (Math.random() - 0.5) * 0.9) * mult;
    }
    burstGeo.attributes.position.needsUpdate = true;

    if (isExplosion) {
      explosionLife = 1.0;
      splashInst.visible = true;
      if (liquidColor) {
        splashMat.color.copy(liquidColor).lerp(new THREE.Color('#ffffff'), 0.65);
      }
      for (let i = 0; i < splashCount; i++) {
        const s = splashState[i];
        s.pos.set(
          (Math.random() - 0.5) * 0.14,
          1.25 * canScale.y,
          (0.24 + (Math.random() - 0.5) * 0.14) * canScale.z
        );
        const angle = Math.random() * Math.PI * 2;
        const speedHoriz = 0.6 + Math.random() * 2.1;
        s.vel.set(
          Math.cos(angle) * speedHoriz,
          2.6 + Math.random() * 3.8,
          Math.sin(angle) * speedHoriz
        );
      }
    }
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
      burstLife = Math.max(0, burstLife - dt * 0.78);
      burstMat.opacity = Math.sin(burstLife * Math.PI) * 0.8;
      burstMat.size = 0.3 + (1 - burstLife) * 0.55;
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

    if (explosionLife > 0) {
      explosionLife = Math.max(0, explosionLife - dt * 0.55);
      splashMat.opacity = Math.min(0.95, explosionLife * 1.4);
      for (let i = 0; i < splashCount; i++) {
        const s = splashState[i];
        s.vel.y -= 6.8 * dt; // гравитация брызг
        s.pos.addScaledVector(s.vel, dt);
        if (s.pos.y < -1.25) {
          s.pos.y = -1.25;
          s.vel.y *= -0.25;
          s.vel.x *= 0.7;
          s.vel.z *= 0.7;
        }
        dummy.position.copy(s.pos);
        dummy.scale.setScalar(s.scale * (0.4 + explosionLife * 0.6));
        dummy.updateMatrix();
        splashInst.setMatrixAt(i, dummy.matrix);
      }
      splashInst.instanceMatrix.needsUpdate = true;
      if (explosionLife <= 0) splashInst.visible = false;
    }
  }

  return { group, triggerGasBurst, update };
}

// ============================================================
// 9. ФОНОВЫЕ ЧАСТИЦЫ СЦЕНЫ
// ============================================================
function createBgParticles(spriteTex) {
  const count = 220;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 2] = -1.8 - Math.random() * 6;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.16,
    map: spriteTex,
    color: new THREE.Color('#ff2453'),
    transparent: true,
    opacity: 0.52,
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
// 10. ГЛАВНОЕ ПРИЛОЖЕНИЕ, ЛОГИКА ВСЕХ 5 СИСТЕМ И РЕНДЕР
// ============================================================
function initApp() {
  const canvas = document.getElementById('webgl-canvas');
  const sound = new SoundEngine();

  const state = {
    brandId: BRANDS[0].id,
    category: 'all',
    drinkIndex: 0,
    isXRay: false,
    xrayMix: 0,
    isPouring: false,
    pourProgress: 0,
    glassFill: 0,
    wipeMode: false,
    gyroEnabled: false,
    pressure: 0, // 0..100 PSI
    shakeActive: false,
    shakeTimer: 0
  };

  // Ссылки на UI
  const brandTabsEl = document.getElementById('brand-tabs');
  const flavorTabsEl = document.getElementById('flavor-tabs');
  const categoryBtns = document.querySelectorAll('.seg-btn');
  const wipeBtn = document.getElementById('wipe-toggle');
  const gyroBtn = document.getElementById('gyro-toggle');
  const soundBtn = document.getElementById('sound-toggle');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const shakeBtn = document.getElementById('shake-btn');
  const pourBtn = document.getElementById('pour-btn');
  const pourBtnLabel = document.getElementById('pour-btn-label');
  const xrayBtn = document.getElementById('xray-btn');
  const xrayBtnLabel = document.getElementById('xray-btn-label');
  const xrayHint = document.getElementById('xray-hint');
  const pressureHud = document.getElementById('pressure-hud');
  const pressurePsiEl = document.getElementById('pressure-psi');
  const pressureFillEl = document.getElementById('pressure-bar-fill');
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

  // Сцена и студийное освещение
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
  const normalCamPos = new THREE.Vector3(0, 0.36, 4.9);
  const normalTarget = new THREE.Vector3(0, 0.08, 0);
  const xrayCamPos = new THREE.Vector3(0, 2.95, 2.3);
  const xrayTarget = new THREE.Vector3(0, 0.42, 0);
  const pourCamPos = new THREE.Vector3(0.05, 0.72, 5.25);
  const pourTarget = new THREE.Vector3(0.08, -0.05, 0.1);

  camera.position.copy(normalCamPos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 2.4;
  controls.maxDistance = 7.2;
  controls.maxPolarAngle = Math.PI * 0.48; // Не проваливаться под подиум
  controls.minPolarAngle = 0.12;
  controls.target.copy(normalTarget);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x242c40, 0.88);
  scene.add(hemiLight);

  const topHighlightLight = new THREE.DirectionalLight(0xffffff, 2.45);
  topHighlightLight.position.set(2.2, 6.8, 3.8);
  scene.add(topHighlightLight);

  const sideFillLight = new THREE.DirectionalLight(0xeef6ff, 1.9);
  sideFillLight.position.set(-5.5, 1.2, 4.2);
  scene.add(sideFillLight);

  const rimBackLight = new THREE.DirectionalLight('#ff2453', 2.9);
  rimBackLight.position.set(1.5, 2.0, -5.8);
  scene.add(rimBackLight);

  // Создание 3D-объектов сцены
  const podium = createPodium();
  scene.add(podium.group);

  const canFloatGroup = new THREE.Group();
  scene.add(canFloatGroup);

  const canModel = createCanModel();
  canFloatGroup.add(canModel.root);

  const liquidSystem = createLiquidSystem();
  canModel.root.add(liquidSystem.group);

  const cloudTex = createSoftCloudTexture();
  const vaporSystem = createVaporAndExplosionSystem(cloudTex);
  canFloatGroup.add(vaporSystem.group);

  const pourSystem = createPourSystem();
  scene.add(pourSystem.root);

  const ingredientsSystem = createFloatingIngredients();
  scene.add(ingredientsSystem.group);

  const bgParticles = createBgParticles(cloudTex);
  scene.add(bgParticles.points);

  // Функции данных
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
  let currentMetalTex = null;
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
    rootStyle.setProperty('--bg-2', '#060810');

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

    const { map, metalnessMap } = generateLabelTextures(drink, brand, maxAniso);
    if (currentLabelTex) currentLabelTex.dispose();
    if (currentMetalTex) currentMetalTex.dispose();
    currentLabelTex = map;
    currentMetalTex = metalnessMap;

    canModel.sleeveMat.map = map;
    canModel.sleeveMat.metalnessMap = metalnessMap;
    canModel.sleeveMat.needsUpdate = true;
    canModel.resetFrost(brand.finish);

    ingredientsSystem.rebuildForDrink(drink);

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

  // Режим «Стереть иней» (блокирует вращение камеры, чтобы пальцем рисовать по банке)
  wipeBtn.addEventListener('click', () => {
    sound.playClick();
    state.wipeMode = !state.wipeMode;
    wipeBtn.classList.toggle('active', state.wipeMode);
    controls.enabled = !state.wipeMode;
    canvas.style.cursor = state.wipeMode ? 'crosshair' : 'grab';
    if (state.wipeMode) {
      showToast('Проведите пальцем или мышью по банке, чтобы стереть конденсат');
    }
  });

  // Гироскоп (DeviceOrientationEvent + запрос разрешения iOS)
  const gyroCameraOffset = new THREE.Vector2(0, 0);
  const gyroGravityTilt = new THREE.Vector2(0, 0);

  function handleDeviceOrientation(e) {
    if (!state.gyroEnabled) return;
    if (e.beta == null || e.gamma == null) return;

    const angle = (window.screen && window.screen.orientation && window.screen.orientation.angle) || window.orientation || 0;
    let tiltX = 0;
    let tiltY = 0;

    if (angle === 90) {
      tiltX = THREE.MathUtils.clamp(e.beta / 45, -1, 1);
      tiltY = THREE.MathUtils.clamp((-e.gamma - 45) / 45, -1, 1);
    } else if (angle === -90 || angle === 270) {
      tiltX = THREE.MathUtils.clamp(-e.beta / 45, -1, 1);
      tiltY = THREE.MathUtils.clamp((e.gamma - 45) / 45, -1, 1);
    } else {
      tiltX = THREE.MathUtils.clamp(e.gamma / 45, -1, 1);
      tiltY = THREE.MathUtils.clamp((e.beta - 45) / 45, -1, 1);
    }

    gyroCameraOffset.set(tiltX * 0.34, tiltY * 0.24);
    gyroGravityTilt.set(tiltX * 0.36, tiltY * 0.36);
  }

  async function toggleGyro() {
    sound.playClick();
    if (state.gyroEnabled) {
      state.gyroEnabled = false;
      gyroBtn.classList.remove('active');
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      gyroCameraOffset.set(0, 0);
      gyroGravityTilt.set(0, 0);
      return;
    }

    if (typeof DeviceOrientationEvent === 'undefined') {
      showToast('Гироскоп не поддерживается на этом устройстве');
      return;
    }

    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          showToast('Доступ к датчикам наклона отклонён');
          return;
        }
      }
      state.gyroEnabled = true;
      gyroBtn.classList.add('active');
      window.addEventListener('deviceorientation', handleDeviceOrientation);
      showToast('Гироскоп активен — наклоняйте смартфон!');
    } catch {
      showToast('Не удалось активировать гироскоп');
    }
  }

  gyroBtn.addEventListener('click', toggleGyro);

  // Полноэкранный режим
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
        if (docEl.requestFullscreen) await docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
        else showToast('На iOS используйте «Поделиться» → «На экран Домой»');
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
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

  // ============================================================
  // ЛОГИКА ВЗБАЛТЫВАНИЯ (SHAKE & EXPLOSION)
  // ============================================================
  let lastShakeSound = 0;
  function boostShake(amount = 22) {
    if (state.isXRay) {
      showToast('Закройте банку, чтобы взболтать её под давлением!');
      return;
    }
    if (state.isPouring) return;

    state.pressure = Math.min(100, state.pressure + amount);
    state.shakeTimer = 0.32;
    const now = performance.now();
    if (now - lastShakeSound > 160) {
      sound.playShakeSlosh();
      lastShakeSound = now;
    }
  }

  let shakeInterval = null;
  shakeBtn.addEventListener('pointerdown', () => {
    boostShake(20);
    clearInterval(shakeInterval);
    shakeInterval = setInterval(() => boostShake(14), 130);
  });
  const stopShakeHold = () => clearInterval(shakeInterval);
  shakeBtn.addEventListener('pointerup', stopShakeHold);
  shakeBtn.addEventListener('pointerleave', stopShakeHold);
  shakeBtn.addEventListener('pointercancel', stopShakeHold);

  // ============================================================
  // ЛОГИКА ОТКРЫТИЯ (X-RAY + ВЗРЫВ ДАВЛЕНИЯ) И НАЛИВА В БОКАЛ
  // ============================================================
  let explosionCooldown = 0;

  function tweenCameraTo(pos, tgt) {
    camFromPos.copy(camera.position);
    targetFrom.copy(controls.target);
    camToPos.copy(pos);
    targetTo.copy(tgt);
    cameraTweenProgress = 0;
  }

  function setPourMode(enable) {
    if (state.isPouring === enable) return;
    state.isPouring = enable;
    pourBtn.classList.toggle('active', enable);
    pourBtnLabel.textContent = enable ? 'Убрать стакан' : 'Налить в стакан';

    if (enable) {
      if (state.isXRay) {
        state.isXRay = false;
        xrayBtn.classList.remove('active');
        xrayBtnLabel.textContent = 'Открыть';
        xrayHint.classList.remove('visible');
        sound.stopFizzLoop();
      }
      state.pourProgress = 0;
      state.glassFill = 0;
      sound.playCanOpen(false);
      sound.startPourSound();
      tweenCameraTo(pourCamPos, pourTarget);
    } else {
      sound.stopPourSound();
      sound.playCanClose();
      tweenCameraTo(normalCamPos, normalTarget);
    }
  }

  pourBtn.addEventListener('click', () => setPourMode(!state.isPouring));

  function toggleXRay() {
    if (state.isPouring) {
      setPourMode(false);
    }

    state.isXRay = !state.isXRay;
    xrayBtn.classList.toggle('active', state.isXRay);
    xrayBtnLabel.textContent = state.isXRay ? 'Закрыть' : 'Открыть';
    xrayHint.classList.toggle('visible', state.isXRay);

    if (state.isXRay) {
      const isExplosion = state.pressure >= 30;
      sound.playCanOpen(isExplosion);
      sound.startFizzLoop();
      vaporSystem.triggerGasBurst(canModel.root.scale, isExplosion, currentLiquidColor);

      if (isExplosion) {
        explosionCooldown = 1.0;
        document.body.classList.remove('screen-shake');
        void document.body.offsetWidth;
        document.body.classList.add('screen-shake');
        showToast('💥 БУМ! Давление ' + Math.round(state.pressure) + ' PSI!');
        state.pressure = 0;
      }
      tweenCameraTo(xrayCamPos, xrayTarget);
    } else {
      sound.playCanClose();
      sound.stopFizzLoop();
      tweenCameraTo(normalCamPos, normalTarget);
    }
  }

  xrayBtn.addEventListener('click', toggleXRay);

  // Raycaster: клик по крышке, стирание инея пальцем, быстрое взбалтывание
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let isPointerDown = false;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let prevDir = 0;
  let reversalCount = 0;

  function updateNdc(e) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
  }

  canvas.addEventListener('pointerdown', (e) => {
    isPointerDown = true;
    downX = e.clientX;
    downY = e.clientY;
    lastX = e.clientX;
    lastMoveTime = performance.now();
    reversalCount = 0;
    prevDir = 0;

    if (state.wipeMode) {
      updateNdc(e);
      const hits = raycaster.intersectObject(canModel.bodyMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        canModel.wipeAtUV(hits[0].uv);
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    updateNdc(e);

    // Стирание конденсата (в режиме стирания при нажатии ИЛИ просто при проведении курсором/пальцем по банке)
    if (!state.isXRay && (state.wipeMode ? isPointerDown : (e.pointerType === 'mouse' || isPointerDown))) {
      const bodyHits = raycaster.intersectObject(canModel.bodyMesh, false);
      if (bodyHits.length > 0 && bodyHits[0].uv) {
        canModel.wipeAtUV(bodyHits[0].uv);
      }
    }

    // Детектор быстрых движений пальцем туда-сюда по банке для взбалтывания
    if (isPointerDown && !state.wipeMode && !state.isXRay && !state.isPouring) {
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dtMs = Math.max(8, now - lastMoveTime);
      if (Math.abs(dx) > 14 && dtMs < 90) {
        const dir = Math.sign(dx);
        if (prevDir !== 0 && dir !== prevDir) {
          reversalCount++;
          if (reversalCount >= 2) {
            boostShake(16);
          }
        }
        prevDir = dir;
      }
      lastX = e.clientX;
      lastMoveTime = now;
    }

    if (!isPointerDown && !state.wipeMode) {
      const lidHits = raycaster.intersectObjects(canModel.clickableLidMeshes, false);
      canvas.style.cursor = lidHits.length > 0 ? 'pointer' : 'grab';
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    isPointerDown = false;
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (dist > 8 || state.wipeMode) return;

    updateNdc(e);
    const hits = raycaster.intersectObjects(canModel.clickableLidMeshes, false);
    if (hits.length > 0) {
      toggleXRay();
    }
  });

  canvas.addEventListener('pointercancel', () => {
    isPointerDown = false;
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
  // 11. ГЛАВНЫЙ ЦИКЛ АНИМАЦИИ И ФИЗИКИ (60 FPS)
  // ============================================================
  const clock = new THREE.Clock();
  let prevAzimuth = controls.getAzimuthalAngle();
  let prevPolar = controls.getPolarAngle();
  const tiltVelocity = new THREE.Vector2(0, 0);
  const tiltCurrent = new THREE.Vector2(0, 0);
  const combinedTilt = new THREE.Vector2(0, 0);
  let sloshEnergy = 0;
  let lastBubbleAudioTime = 0;

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    // Плавный твин камеры
    if (cameraTweenProgress < 1) {
      cameraTweenProgress = Math.min(1, cameraTweenProgress + dt * 1.6);
      const ease = 1 - Math.pow(1 - cameraTweenProgress, 3);
      camera.position.lerpVectors(camFromPos, camToPos, ease);
      controls.target.lerpVectors(targetFrom, targetTo, ease);
    }

    // Параллакс от гироскопа смартфона
    if (state.gyroEnabled && cameraTweenProgress >= 1) {
      camera.position.x += (gyroCameraOffset.x * 0.45 - camera.position.x * 0.02) * dt * 3;
    }

    controls.update();

    // Отслеживание угловой скорости для колыхания жидкости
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

    // Комбинируем инерционный наклон с реальной гравитацией от гироскопа
    combinedTilt.copy(tiltCurrent).add(gyroGravityTilt);

    sloshEnergy = Math.max(
      sloshEnergy * Math.exp(-2.8 * dt),
      Math.min(1.0, angularSpeed * 0.2 + switchSpinBoost * 0.65)
    );

    if (state.isXRay && sloshEnergy > 0.32 && elapsed - lastBubbleAudioTime > 0.14) {
      sound.triggerBubblePop(1.7);
      lastBubbleAudioTime = elapsed;
    }

    // Давление PSI и вибрация при взбалтывании
    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    } else if (!state.isXRay && state.pressure > 0) {
      state.pressure = Math.max(0, state.pressure - dt * 5.5);
    }

    const showPressure = state.pressure > 1;
    pressureHud.classList.toggle('visible', showPressure);
    pressureHud.classList.toggle('danger', state.pressure >= 65);
    pressurePsiEl.textContent = `${Math.round(state.pressure)} PSI`;
    pressureFillEl.style.width = `${state.pressure}%`;

    // Плавный переход X-Ray и открытие крышки
    const targetXray = state.isXRay ? 1 : 0;
    state.xrayMix = THREE.MathUtils.lerp(state.xrayMix, targetXray, Math.min(1, dt * 6.8));

    // Прогресс режима «Налить в стакан»
    if (state.isPouring) {
      state.pourProgress = Math.min(1, state.pourProgress + dt * 1.15);
      if (state.pourProgress > 0.55 && state.glassFill < 0.92) {
        state.glassFill = Math.min(0.92, state.glassFill + dt * 0.25);
      }
      sound.updatePourSound(state.glassFill / 0.92, state.pourProgress > 0.55 && state.glassFill < 0.92);
    } else {
      state.pourProgress = Math.max(0, state.pourProgress - dt * 1.6);
      state.glassFill = Math.max(0, state.glassFill - dt * 1.8);
    }

    const lidOpenAmount = Math.max(state.xrayMix, Math.min(1, state.pourProgress * 1.4));
    const tabSnap = explosionCooldown > 0 ? Math.sin(explosionCooldown * 24) * 0.16 : 0;
    explosionCooldown = Math.max(0, explosionCooldown - dt * 1.2);

    canModel.tabGroup.rotation.x = -0.54 * lidOpenAmount + tabSnap;
    canModel.flapPivot.rotation.x = 1.34 * lidOpenAmount;
    canModel.cavityDisc.visible = state.xrayMix < 0.35;
    canModel.cavityMat.opacity = Math.max(0, 0.95 * (1 - state.xrayMix * 2.5));

    canModel.sleeveMat.opacity = THREE.MathUtils.lerp(1.0, 0.15, state.xrayMix);
    canModel.sleeveMat.depthWrite = state.xrayMix < 0.05;
    canModel.xrayShellMesh.visible = state.xrayMix > 0.01;
    canModel.xrayMat.uniforms.uOpacity.value = state.xrayMix;
    canModel.xrayMat.uniforms.uColor.value.copy(targetAccentColor);

    canModel.root.scale.lerp(targetCanScale, Math.min(1, dt * 6.0));

    // Позиционирование и наклон банки (покой, взбалтывание или налив в стакан)
    const shakeJitterX = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.09 : 0;
    const shakeJitterY = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.13 : 0;
    const shakeJitterRot = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.18 : 0;

    if (state.pourProgress > 0.01) {
      const p = state.pourProgress;
      const easeP = 1 - Math.pow(1 - p, 3);
      canFloatGroup.position.x = THREE.MathUtils.lerp(0, -0.82, easeP) + shakeJitterX;
      canFloatGroup.position.y = THREE.MathUtils.lerp(0.02, 1.32, easeP) + shakeJitterY;
      canFloatGroup.position.z = THREE.MathUtils.lerp(0, 0.14, easeP);
      canFloatGroup.rotation.z = THREE.MathUtils.lerp(0, -1.16, Math.max(0, (p - 0.25) / 0.75)) + shakeJitterRot;
      // Поворачиваем горлышко точно в сторону стакана (+X)
      const targetRotY = -Math.PI * 0.5;
      canModel.root.rotation.y = THREE.MathUtils.lerp(canModel.root.rotation.y, targetRotY, Math.min(1, dt * 7));
    } else {
      canFloatGroup.position.x = shakeJitterX;
      canFloatGroup.position.y = 0.02 + Math.sin(elapsed * 1.65) * 0.032 + shakeJitterY;
      canFloatGroup.position.z = 0;
      canFloatGroup.rotation.z = shakeJitterRot;

      if (!state.isXRay && !state.wipeMode) {
        canModel.root.rotation.y += (0.24 + switchSpinBoost * 6.5) * dt;
      } else if (state.isXRay) {
        canModel.root.rotation.y += (0.06 + switchSpinBoost * 4.0) * dt;
      }
      // Нормализация угла чтобы переход к наливу всегда шёл по кратчайшему пути
      if (canModel.root.rotation.y > Math.PI * 2) canModel.root.rotation.y -= Math.PI * 2;
    }
    switchSpinBoost *= Math.exp(-5.0 * dt);

    // Плавные цвета и обновление всех 5 подсистем
    rimBackLight.color.lerp(targetAccentColor, Math.min(1, dt * 5.0));
    currentLiquidColor.lerp(targetLiquidColor, Math.min(1, dt * 6.0));

    podium.update(dt, targetAccentColor);
    ingredientsSystem.update(dt, elapsed, state.isPouring ? 1.35 : 1.0);
    canModel.updateCondensation(dt, elapsed, state.xrayMix);
    liquidSystem.update(dt, elapsed, state.xrayMix, sloshEnergy, combinedTilt, currentLiquidColor);
    pourSystem.update(dt, elapsed, state.isPouring, state.pourProgress, state.glassFill, currentLiquidColor);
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
