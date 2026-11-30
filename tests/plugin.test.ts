import { describe, it, expect, vi } from 'vitest'
import * as core from '../src/core/index'
import { NightShiftWebComponent } from '../src/plugin/nightshift-web-component'

describe('core plugin export', () => {
  it('exports the public API', () => {
    expect(typeof core.Game).toBe('function')
    expect(typeof core.createInitialState).toBe('function')
    expect(typeof core.Persistence).toBe('function')
    expect(typeof core.WeatherSystem).toBe('function')
    expect(typeof core.LightSystem).toBe('function')
    expect(typeof core.StreakSystem).toBe('function')
    expect(typeof core.ScoreSystem).toBe('function')
    expect(typeof core.Rng).toBe('function')
    expect(core.MAX_ENERGY).toBe(100)
  })

  it('core is pure: Game runs without DOM', () => {
    const g = new core.Game(7)
    const events = g.update({ turn: 0.5, boost: false }, 0.1)
    expect(Array.isArray(events)).toBe(true)
    expect(g.state.time).toBeCloseTo(0.1)
  })
})

describe('NightShiftWebComponent', () => {
  it('is constructible and exposes game/reset/destroy', () => {
    const el = new NightShiftWebComponent()
    expect(typeof el.reset).toBe('function')
    expect(typeof el.destroy).toBe('function')
    expect(el.game).toBeNull()
  })

  it('applies attribute settings via applyAttributes', () => {
    const el = new NightShiftWebComponent()
    const attrs = new Map<string, string>([['muted', 'true'], ['reduced-motion', 'false'], ['high-contrast', '1']])
    ;(el as any).getAttribute = (k: string) => (attrs.has(k) ? attrs.get(k)! : null)
    const setSettings = vi.fn()
    ;(el as any).handle = { game: { setSettings }, destroy: vi.fn() }
    ;(el as any).applyAttributes()
    expect(setSettings).toHaveBeenCalledWith({ muted: true, reducedMotion: false, highContrast: true })
  })

  it('reset delegates to the mounted game', () => {
    const el = new NightShiftWebComponent()
    const reset = vi.fn()
    ;(el as any).handle = { game: { reset }, destroy: vi.fn() }
    el.reset()
    expect(reset).toHaveBeenCalledOnce()
  })
})
