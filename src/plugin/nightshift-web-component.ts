/** NightShift Web Component wrapper: <nightshift-game>. */
import { Game } from '../core/game';
import { mountNightShift, type AppHandle, type AppOptions } from '../ui/app';
import type { Settings } from '../core/types';

const Base: any = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export class NightShiftWebComponent extends Base {
  private attr(name: string): string | null {
    const f = (this as any).getAttribute;
    return typeof f === 'function' ? f.call(this, name) : null;
  }
  private handle: AppHandle | null = null;

  static get observedAttributes(): string[] {
    return ['seed', 'muted', 'reduced-motion', 'high-contrast'];
  }

  connectedCallback(): void {
    if (this.handle) return;
    const seedAttr = this.attr('seed');
    const seed = seedAttr !== null && seedAttr !== '' ? Number(seedAttr) : undefined;
    const options: AppOptions = { seed: seed !== undefined && Number.isFinite(seed) ? seed : undefined };
    this.handle = mountNightShift(this as unknown as HTMLElement, options);
    this.applyAttributes();
  }

  disconnectedCallback(): void {
    this.handle?.destroy();
    this.handle = null;
  }

  attributeChangedCallback(): void {
    this.applyAttributes();
  }

  private applyAttributes(): void {
    if (!this.handle) return;
    const settings: Partial<Settings> = {};
    const muted = this.attr('muted');
    if (muted !== null) settings.muted = muted !== 'false' && muted !== '0';
    const rm = this.attr('reduced-motion');
    if (rm !== null) settings.reducedMotion = rm !== 'false' && rm !== '0';
    const hc = this.attr('high-contrast');
    if (hc !== null) settings.highContrast = hc !== 'false' && hc !== '0';
    if (Object.keys(settings).length > 0) this.handle.game.setSettings(settings);
  }

  get game(): Game | null {
    return this.handle?.game ?? null;
  }

  reset(): void {
    this.handle?.game.reset();
  }

  destroy(): void {
    this.handle?.destroy();
    this.handle = null;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('nightshift-game')) {
  customElements.define('nightshift-game', NightShiftWebComponent as unknown as CustomElementConstructor);
}

export default NightShiftWebComponent;

export { mountNightShift } from '../ui/app';
export type { AppHandle, AppOptions } from '../ui/app';
