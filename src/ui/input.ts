/** Keyboard/pointer input for NightShift. Produces GameInput; no game logic. */
import type { GameInput } from '../core/types';

export interface InputTarget {
  addEventListener(type: string, fn: (ev: any) => void, options?: any): void;
  removeEventListener(type: string, fn: (ev: any) => void, options?: any): void;
}

export type InputAction = 'pause' | 'mute' | 'reset';

const TURN_KEYS = new Set(['ArrowLeft', 'a', 'A']);
const TURN_RIGHT = new Set(['ArrowRight', 'd', 'D']);
const BOOST_KEYS = new Set([' ', 'Shift', 'ArrowUp', 'w', 'W']);

export class InputHandler {
  private keys = new Set<string>();
  private pointerTurn = 0;
  private pointerBoost = false;
  private onAction?: (action: InputAction) => void;

  private boundKeyDown = (ev: any) => this.handleKey(ev, true);
  private boundKeyUp = (ev: any) => this.handleKey(ev, false);
  private boundPointerDown = (ev: any) => this.handlePointer(ev, true);
  private boundPointerUp = () => this.handlePointer(null, false);

  private target: InputTarget;
  private keyboardTarget: InputTarget;

  constructor(target: InputTarget, keyboardTarget?: InputTarget) {
    this.target = target;
    this.keyboardTarget = keyboardTarget ?? target;
  }

  setActionHandler(fn: (action: InputAction) => void): void {
    this.onAction = fn;
  }

  attach(): void {
    this.keyboardTarget.addEventListener('keydown', this.boundKeyDown);
    this.keyboardTarget.addEventListener('keyup', this.boundKeyUp);
    this.target.addEventListener('pointerdown', this.boundPointerDown);
    this.target.addEventListener('pointerup', this.boundPointerUp);
    this.target.addEventListener('pointercancel', this.boundPointerUp);
    this.target.addEventListener('blur', this.boundPointerUp);
  }

  detach(): void {
    this.keyboardTarget.removeEventListener('keydown', this.boundKeyDown);
    this.keyboardTarget.removeEventListener('keyup', this.boundKeyUp);
    this.target.removeEventListener('pointerdown', this.boundPointerDown);
    this.target.removeEventListener('pointerup', this.boundPointerUp);
    this.target.removeEventListener('pointercancel', this.boundPointerUp);
    this.target.removeEventListener('blur', this.boundPointerUp);
    this.keys.clear();
    this.pointerTurn = 0;
    this.pointerBoost = false;
  }

  private handleKey(ev: any, down: boolean): void {
    const key = ev?.key;
    if (!key) return;
    if (down && (key === 'p' || key === 'P' || key === 'Escape')) {
      this.onAction?.('pause');
      return;
    }
    if (down && (key === 'm' || key === 'M')) {
      this.onAction?.('mute');
      return;
    }
    if (down && (key === 'r' || key === 'R')) {
      this.onAction?.('reset');
      return;
    }
    const t0 = ev?.target;
    if (down && key === ' ' && t0 && typeof t0.closest === 'function' && t0.closest('button, input, select, textarea, a')) {
      return; // let focused control handle Space
    }
    if (down) this.keys.add(key);
    else this.keys.delete(key);
    const t = ev?.target;
    const inApp = !t || t === this.keyboardTarget || (typeof t.closest === 'function' && t.closest('.nightshift-app'));
    if (down && (BOOST_KEYS.has(key) || TURN_KEYS.has(key) || TURN_RIGHT.has(key)) && inApp) ev.preventDefault?.();
  }

  private handlePointer(ev: any, down: boolean): void {
    if (!down) {
      this.pointerTurn = 0;
      this.pointerBoost = false;
      return;
    }
    const rect = ev?.target?.getBoundingClientRect?.();
    if (!rect) return;
    const x = (ev.clientX ?? rect.left + rect.width / 2) - rect.left;
    const rel = x / Math.max(1, rect.width);
    // Left third = turn left, right third = turn right, middle = boost
    if (rel < 0.33) this.pointerTurn = -1;
    else if (rel > 0.67) this.pointerTurn = 1;
    else this.pointerBoost = true;
  }

  /** Current input snapshot for the game loop. */
  getInput(): GameInput {
    let turn = this.pointerTurn;
    if (this.keys.size) {
      let k = 0;
      for (const key of this.keys) {
        if (TURN_KEYS.has(key)) k -= 1;
        if (TURN_RIGHT.has(key)) k += 1;
      }
      turn = Math.max(-1, Math.min(1, turn + k));
    }
    let boost = this.pointerBoost;
    for (const key of this.keys) if (BOOST_KEYS.has(key)) boost = true;
    return { turn, boost };
  }

  /** Test/debug helper: clear all held keys. */
  clear(): void {
    this.keys.clear();
    this.pointerTurn = 0;
    this.pointerBoost = false;
  }
}
