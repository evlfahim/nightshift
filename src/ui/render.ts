/** Canvas renderer for NightShift. Draws state; no game logic here. */
import type { GameState } from '../core/types';

export interface RenderSize {
  width: number;
  height: number;
}

/** Minimal 2D context surface used by the renderer (easy to stub in tests). */
export interface CtxLike {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  globalAlpha: number;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, start: number, end: number): void;
  closePath(): void;
  fill(): void;
  stroke(): void;
  fillText(text: string, x: number, y: number): void;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): { addColorStop(o: number, c: string): void };
}

export class Renderer {
  /** Size the canvas backing store to its CSS size (device-pixel aware). */
  static fitCanvas(canvas: { width: number; height: number; clientWidth: number; clientHeight: number }, dpr = 1): RenderSize {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    return { width, height };
  }

  /** Draw one frame. `time` is wall-clock seconds for ambient animation. */
  draw(ctx: CtxLike, state: GameState, size: RenderSize, time: number): void {
    const { width, height } = size;
    const reduced = state.settings.reducedMotion;
    const contrast = state.settings.highContrast;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    if (contrast) {
      sky.addColorStop(0, '#000000');
      sky.addColorStop(1, '#1a1a2e');
    } else {
      sky.addColorStop(0, '#0b1026');
      sky.addColorStop(1, '#1d2b53');
    }
    ctx.fillStyle = sky as unknown as string;
    ctx.fillRect(0, 0, width, height);

    // Stars (deterministic positions from seed)
    ctx.fillStyle = contrast ? '#ffffff' : 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 40; i++) {
      const sx = ((Math.sin(state.seed * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1 * width;
      const sy = ((Math.sin(state.seed * 39.346 + i * 11.135) * 24634.6345) % 1 + 1) % 1 * height * 0.55;
      ctx.fillRect(sx, sy, 2, 2);
    }

    const horizon = height * 0.78;
    const towerX = width * 0.5;
    const towerBase = horizon;
    const towerTop = height * 0.34;

    // Sea
    ctx.fillStyle = contrast ? '#003344' : '#0e2a3a';
    ctx.fillRect(0, horizon, width, height - horizon);

    // Beam (rotating wedge from lamp)
    const lampX = towerX;
    const lampY = towerTop;
    const beamLen = Math.max(width, height) * 0.9;
    const flicker = reduced ? 1 : 1 + Math.sin(time * 6) * 0.05;
    const beamPower = state.light.boosting ? 1.6 : 1;
    ctx.save();
    ctx.translate(lampX, lampY);
    ctx.rotate(state.light.angle);
    const beamGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
    const beamAlpha = (state.light.energy / 100) * 0.55 * beamPower * flicker;
    beamGrad.addColorStop(0, `rgba(255, 236, 160, ${Math.min(0.9, beamAlpha)})`);
    beamGrad.addColorStop(1, 'rgba(255, 236, 160, 0)');
    ctx.fillStyle = beamGrad as unknown as string;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(beamLen, -beamLen * 0.16);
    ctx.lineTo(beamLen, beamLen * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Tower
    ctx.fillStyle = contrast ? '#ffffff' : '#e8e4d8';
    ctx.beginPath();
    ctx.moveTo(towerX - 26, towerBase);
    ctx.lineTo(towerX - 12, towerTop);
    ctx.lineTo(towerX + 12, towerTop);
    ctx.lineTo(towerX + 26, towerBase);
    ctx.closePath();
    ctx.fill();
    // Stripes
    ctx.fillStyle = contrast ? '#000000' : '#c0392b';
    for (let i = 0; i < 3; i++) {
      const y = towerTop + (towerBase - towerTop) * (0.25 + i * 0.25);
      ctx.fillRect(towerX - 20 + i * 2, y, 40 - i * 4, 10);
    }
    // Lamp room
    ctx.fillStyle = contrast ? '#ffffff' : '#2c3e50';
    ctx.fillRect(towerX - 16, towerTop - 18, 32, 18);
    ctx.fillStyle = state.light.energy > 0 ? '#ffeca0' : '#555555';
    ctx.beginPath();
    ctx.arc(lampX, lampY - 9, 7, 0, Math.PI * 2);
    ctx.fill();

    // Weather overlays
    this.drawWeather(ctx, state, width, height, time, reduced);

    // HUD
    this.drawHud(ctx, state, width, height, contrast);

    if (state.paused) this.drawCenterMessage(ctx, width, height, 'PAUSED', contrast);
    if (state.gameOver) this.drawCenterMessage(ctx, width, height, 'LIGHT LOST', contrast);
  }

  private drawWeather(ctx: CtxLike, state: GameState, width: number, height: number, time: number, reduced: boolean): void {
    const w = state.weather;
    if (w.kind === 'rain' || w.kind === 'storm') {
      const count = Math.round(40 * w.intensity);
      ctx.strokeStyle = 'rgba(170, 200, 255, 0.5)';
      ctx.lineWidth = 1;
      const offset = reduced ? 0 : (time * 400) % 24;
      for (let i = 0; i < count; i++) {
        const x = ((i * 97.3) % width);
        const y = ((i * 53.7 + offset) % height);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 14);
        ctx.stroke();
      }
    }
    if (w.kind === 'fog') {
      ctx.fillStyle = `rgba(200, 210, 220, ${0.35 * w.intensity})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (w.kind === 'lightning') {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * w.intensity})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (w.kind === 'storm') {
      ctx.fillStyle = `rgba(20, 24, 40, ${0.25 * w.intensity})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  private drawHud(ctx: CtxLike, state: GameState, width: number, height: number, contrast: boolean): void {
    const pad = 14;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = contrast ? '#ffffff' : '#f5f0e1';
    ctx.fillText(`Score ${Math.floor(state.score.score)}`, pad, pad);
    ctx.fillText(`Night ${state.score.night}`, pad, pad + 22);
    ctx.fillText(`Streak x${state.streak.count}`, pad, pad + 44);

    // Energy bar
    const barW = Math.min(260, width - pad * 2);
    const barH = 14;
    const barX = width - pad - barW;
    const barY = pad;
    ctx.strokeStyle = contrast ? '#ffffff' : '#f5f0e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);
    const pct = state.light.energy / 100;
    ctx.fillStyle = pct > 0.3 ? '#ffd166' : '#ef476f';
    ctx.fillRect(barX + 2, barY + 2, (barW - 4) * pct, barH - 4);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = contrast ? '#ffffff' : '#f5f0e1';
    ctx.fillText(`Energy ${Math.round(state.light.energy)}%`, barX, barY + barH + 4);
    ctx.fillText(`Weather: ${state.weather.kind}`, barX, barY + barH + 22);

    // Bottom hint
    ctx.textAlign = 'center';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = contrast ? '#ffffff' : 'rgba(245,240,225,0.75)';
    ctx.fillText('←/→ or A/D turn · hold Space boost · P pause · M mute', width / 2, height - 20);
  }

  private drawCenterMessage(ctx: CtxLike, width: number, height: number, text: string, contrast: boolean): void {
    ctx.fillStyle = contrast ? 'rgba(0,0,0,0.75)' : 'rgba(5,8,20,0.65)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillStyle = contrast ? '#ffffff' : '#ffeca0';
    ctx.fillText(text, width / 2, height / 2);
  }
}
