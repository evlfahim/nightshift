import { describe, it, expect, vi } from 'vitest'
import { Renderer } from '../src/ui/render'
import { InputHandler } from '../src/ui/input'
import { createInitialState } from '../src/core/types'

function stubCtx() {
  const calls: string[] = []
  const gradient = { addColorStop: vi.fn() }
  const ctx: any = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', textBaseline: 'top', globalAlpha: 1,
    fillRect: vi.fn(() => calls.push('fillRect')),
    strokeRect: vi.fn(() => calls.push('strokeRect')),
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), arc: vi.fn(), closePath: vi.fn(),
    fill: vi.fn(), stroke: vi.fn(),
    fillText: vi.fn(() => calls.push('fillText')),
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
  }
  return { ctx, calls }
}

function stubTarget() {
  const listeners = new Map<string, Set<(ev: any) => void>>()
  return {
    addEventListener: (t: string, fn: any) => { if (!listeners.has(t)) listeners.set(t, new Set()); listeners.get(t)!.add(fn) },
    removeEventListener: (t: string, fn: any) => listeners.get(t)?.delete(fn),
    emit: (t: string, ev: any) => { for (const fn of listeners.get(t) ?? []) fn(ev) },
  }
}

describe('render/input wiring', () => {
  it('renderer draws a full frame without throwing', () => {
    const { ctx, calls } = stubCtx()
    const state = createInitialState(42)
    const renderer = new Renderer()
    renderer.draw(ctx, state, { width: 800, height: 600 }, 1.5)
    expect(calls).toContain('fillRect')
    expect(calls).toContain('fillText')
  })

  it('renderer handles paused/game-over overlays', () => {
    const { ctx } = stubCtx()
    const state = createInitialState(1)
    state.paused = true
    new Renderer().draw(ctx, state, { width: 800, height: 600 }, 0)
    state.paused = false
    state.gameOver = true
    new Renderer().draw(ctx, state, { width: 800, height: 600 }, 0)
  })

  it('input handler maps keys to GameInput', () => {
    const target = stubTarget()
    const input = new InputHandler(target as any)
    input.attach()
    target.emit('keydown', { key: 'ArrowLeft', preventDefault: () => {} })
    expect(input.getInput().turn).toBe(-1)
    target.emit('keydown', { key: ' ', preventDefault: () => {} })
    expect(input.getInput().boost).toBe(true)
    target.emit('keyup', { key: 'ArrowLeft' })
    target.emit('keyup', { key: ' ' })
    expect(input.getInput()).toEqual({ turn: 0, boost: false })
    input.detach()
  })

  it('input handler emits pause/mute/reset actions', () => {
    const target = stubTarget()
    const input = new InputHandler(target as any)
    const actions: string[] = []
    input.setActionHandler(a => actions.push(a))
    input.attach()
    target.emit('keydown', { key: 'p', preventDefault: () => {} })
    target.emit('keydown', { key: 'm', preventDefault: () => {} })
    target.emit('keydown', { key: 'r', preventDefault: () => {} })
    expect(actions).toEqual(['pause', 'mute', 'reset'])
    input.detach()
  })

  it('input handler maps pointer zones', () => {
    const target = stubTarget()
    const input = new InputHandler(target as any)
    input.attach()
    const rect = { left: 0, width: 300 }
    target.emit('pointerdown', { clientX: 50, target: { getBoundingClientRect: () => rect } })
    expect(input.getInput().turn).toBe(-1)
    target.emit('pointerup', {})
    target.emit('pointerdown', { clientX: 150, target: { getBoundingClientRect: () => rect } })
    expect(input.getInput().boost).toBe(true)
    input.detach()
  })
})

describe('keyboard target', () => {
  it('listens on a separate keyboard target (window) while pointer stays on canvas', () => {
    const canvas = stubTarget()
    const win = stubTarget()
    const input = new InputHandler(canvas as any, win as any)
    input.attach()
    win.emit('keydown', { key: 'ArrowRight', preventDefault: () => {} })
    expect(input.getInput().turn).toBe(1)
    canvas.emit('keydown', { key: 'ArrowLeft', preventDefault: () => {} })
    expect(input.getInput().turn).toBe(1) // canvas keydown ignored for keyboard
    win.emit('keyup', { key: 'ArrowRight' })
    expect(input.getInput().turn).toBe(0)
    input.detach()
  })
})
