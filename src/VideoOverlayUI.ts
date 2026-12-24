import { setIcon } from 'obsidian';
import type { SkipSilenceEngine } from './SkipSilenceEngine';
import type { MeterMode } from './settings';
import { t } from './i18n';

const RESUME_POPUP_MS = 12000;

export class VideoOverlayUI {
    private readonly mediaEl: HTMLMediaElement;
    private readonly containerEl: HTMLElement;
    private readonly listeners = new AbortController();
    private resumePopupEl: HTMLElement | null = null;

    private blink: boolean;
    private meterMode: MeterMode;

    private statusDot!: HTMLElement;
    private badgeEl!: HTMLElement;
    private toggleBtn!: HTMLButtonElement;
    private meterTrack!: HTMLElement;
    private meterFill!: HTMLElement;
    private meterEq!: HTMLElement;
    private eqFills: HTMLElement[] = [];
    private thresholdLine!: HTMLElement;

    constructor(private readonly engine: SkipSilenceEngine) {
        this.mediaEl = engine.mediaEl;
        this.blink = engine.plugin.settings.enableDotBlinking;
        this.meterMode = engine.plugin.settings.meterMode;

        this.containerEl = createDiv('skip-silence-container');
        const panel = this.containerEl.createDiv('skip-silence-panel collapsed');
        this.renderHeader(panel);
        this.renderBody(panel.createDiv('skip-silence-body'));
        this.mediaEl.after(this.containerEl);

        this.updateMeterMode();
        this.update();
        engine.onUpdate = () => this.update();
        this.offerResume();
    }

    private renderHeader(panel: HTMLElement) {
        const header = panel.createDiv('skip-silence-header');
        const brand = header.createDiv('skip-silence-brand');
        this.statusDot = brand.createDiv('skip-silence-status-dot');
        brand.createSpan({ cls: 'skip-silence-title-text', text: 'Skip Silence' });

        this.badgeEl = header.createDiv('skip-silence-badge');

        const actions = header.createDiv('skip-silence-actions');
        this.toggleBtn = actions.createEl('button', {
            cls: 'skip-silence-btn discrete-btn toggle-btn',
            attr: { 'aria-label': t('toggleHint') },
        });
        this.updateToggle();
        this.onClick(this.toggleBtn, () => {
            this.engine.setEnabled(!this.engine.enabled);
            this.updateToggle();
            this.update();
        });

        const optionsBtn = actions.createEl('button', { cls: 'skip-silence-btn discrete-btn', text: t('options') });
        this.onClick(optionsBtn, () => {
            const collapsed = !panel.hasClass('collapsed');
            panel.toggleClass('collapsed', collapsed);
            optionsBtn.setText(collapsed ? t('options') : t('close'));
        });
    }

    private renderBody(body: HTMLElement) {
        const { engine } = this;
        const speed = (value: number) => `${value.toFixed(1)}x`;

        this.addSlider(body, t('normalSpeed'), t('normalSpeedHelp'), [0.5, 3, 0.1], engine.normalSpeed, speed,
            (value) => { engine.normalSpeed = value; });
        this.addSlider(body, t('silenceSpeed'), t('silenceSpeedHelp'), [1, 10, 0.5], engine.silenceSpeed, speed,
            (value) => { engine.silenceSpeed = value; });
        this.addSlider(body, t('threshold'), t('thresholdHelp'), [0, 100, 1], engine.threshold, (value) => `${value}%`,
            (value) => {
                engine.threshold = value;
                this.updateThresholdLine();
            });

        const meterRow = body.createDiv('skip-silence-meter-row');
        meterRow.createDiv('skip-silence-meter-label-container')
            .createSpan({ cls: 'skip-silence-meter-label', text: t('audioLevel') });
        const display = meterRow.createDiv('skip-silence-meter-display-container');
        this.meterTrack = display.createDiv('skip-silence-meter-track');
        this.meterFill = this.meterTrack.createDiv('skip-silence-meter-fill');
        this.meterEq = display.createDiv('skip-silence-meter-eq-text');
        this.eqFills = engine.freqBands.map(() =>
            this.meterEq.createDiv('skip-silence-eq-flex-bar').createDiv('skip-silence-eq-flex-fill'));
        this.thresholdLine = display.createDiv();

        const switches = body.createDiv('skip-silence-switches-row');
        this.addSwitch(switches, t('blink'), this.blink, (on) => {
            this.blink = on;
            this.update();
        });
        this.addSwitch(switches, t('vuMeter'), this.meterMode === 'eq', (on) => {
            this.meterMode = on ? 'eq' : 'bar';
            this.updateMeterMode();
        });

        const footer = body.createDiv('skip-silence-footer-row');
        footer.createEl('a', {
            cls: 'skip-silence-github-btn', text: 'ema28pro', href: 'https://github.com/ema28pro/obsidian-skip-silence',
        });
        footer.createSpan({ cls: 'skip-silence-credit-text', text: 'Skip Silence' });
    }

    private onClick(el: HTMLElement, callback: () => void) {
        el.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation(); // don't let the editor open the embed's source
            callback();
        });
    }

    private addSlider(
        parent: HTMLElement,
        name: string,
        help: string,
        [min, max, step]: [number, number, number],
        value: number,
        format: (value: number) => string,
        onChange: (value: number) => void
    ) {
        const wrapper = parent.createDiv('skip-silence-row-wrapper');
        const row = wrapper.createDiv('skip-silence-row');
        const label = row.createDiv('skip-silence-label-container');
        label.createSpan({ cls: 'skip-silence-label', text: name });
        const helpBtn = label.createEl('button', {
            cls: 'skip-silence-help-btn', text: '?', attr: { 'aria-label': t('help') },
        });
        const helpBox = wrapper.createDiv({ cls: 'skip-silence-help-box', text: help });
        helpBox.hide();
        this.onClick(helpBtn, () => {
            const open = !helpBtn.hasClass('active');
            helpBtn.toggleClass('active', open);
            helpBox.toggle(open);
        });

        const slider = row.createEl('input', { type: 'range', cls: 'skip-silence-slider', attr: { 'aria-label': name } });
        slider.min = String(min);
        slider.max = String(max);
        slider.step = String(step);
        slider.value = String(value);
        const valueEl = row.createSpan({ cls: 'skip-silence-value', text: format(value) });
        slider.addEventListener('input', () => {
            const next = slider.valueAsNumber;
            valueEl.setText(format(next));
            onChange(next);
        });
    }

    private addSwitch(parent: HTMLElement, name: string, initial: boolean, onToggle: (on: boolean) => void) {
        const col = parent.createDiv('skip-silence-switch-col');
        col.createSpan({ cls: 'skip-silence-switch-label', text: name });
        const pill = col.createEl('button', {
            cls: 'skip-silence-toggle-switch', attr: { role: 'switch', 'aria-label': name },
        });
        const knob = pill.createDiv('skip-silence-toggle-knob');
        const show = (on: boolean) => {
            pill.toggleClass('is-on', on);
            pill.setAttribute('aria-checked', String(on));
            knob.setText(on ? 'I' : 'O');
        };
        show(initial);
        this.onClick(pill, () => {
            const on = !pill.hasClass('is-on');
            show(on);
            onToggle(on);
        });
    }

    private updateToggle() {
        const { enabled } = this.engine;
        this.toggleBtn.empty();
        setIcon(this.toggleBtn.createSpan('skip-silence-btn-icon'), 'power');
        this.toggleBtn.createSpan({ text: enabled ? t('enabled') : t('disabled') });
        this.toggleBtn.toggleClass('is-enabled', enabled);
        this.toggleBtn.toggleClass('is-disabled', !enabled);
        this.toggleBtn.setAttribute('aria-pressed', String(enabled));
    }

    private updateMeterMode() {
        const bar = this.meterMode === 'bar';
        this.meterTrack.toggle(bar);
        this.meterEq.toggle(!bar);
        this.thresholdLine.className = `skip-silence-threshold-line ${bar ? 'bar-mode' : 'eq-mode'}`;
        this.updateThresholdLine();
    }

    private updateThresholdLine() {
        const { threshold } = this.engine;
        this.thresholdLine.setCssStyles(this.meterMode === 'bar'
            ? { left: `calc(8px + (100% - 16px) * ${threshold / 100})`, bottom: '' }
            : { left: '0', bottom: `${threshold}%` });
    }

    private update() {
        const { engine } = this;
        const hasVoice = engine.currentVolume > 0 && engine.currentVolume >= engine.threshold;
        this.statusDot.toggleClass('active', engine.enabled && (!this.blink || hasVoice));

        if (this.meterMode === 'bar') {
            this.meterFill.setCssStyles({ width: `${engine.currentVolume}%` });
        } else {
            this.eqFills.forEach((fill, i) => fill.setCssStyles({ height: `${engine.freqBands[i]}%` }));
        }

        const saved = t('saved').replace('{time}', formatTime(engine.totalTimeSavedSeconds));
        if (this.badgeEl.textContent !== saved) this.badgeEl.setText(saved);
    }

    private offerResume() {
        const check = () => {
            const position = this.engine.getSavedPosition();
            if (position > 0 && this.mediaEl.paused) this.showResumePopup(position);
        };
        if (this.mediaEl.readyState >= HTMLMediaElement.HAVE_METADATA) check();
        else this.mediaEl.addEventListener('loadedmetadata', check, { once: true, signal: this.listeners.signal });
    }

    private showResumePopup(position: number) {
        const popup = createDiv('skip-silence-resume-popup');
        this.resumePopupEl = popup;

        const [before, after] = t('resumeFrom').split('{time}');
        const text = popup.createSpan('skip-silence-resume-text');
        text.appendText(before);
        text.createEl('strong', { text: formatTime(position) });
        text.appendText(after);

        const buttons = popup.createDiv('skip-silence-popup-buttons-group');
        this.onClick(buttons.createEl('button', { cls: 'skip-silence-btn resume-pill-btn', text: t('resume') }), () => {
            this.mediaEl.currentTime = position;
            void this.mediaEl.play().catch(() => undefined);
            this.closeResumePopup();
        });
        this.onClick(buttons.createEl('button', {
            cls: 'skip-silence-btn close-pill-btn', text: '✕', attr: { 'aria-label': t('dismiss') },
        }), () => this.closeResumePopup());

        this.mediaEl.parentElement?.addClass('skip-silence-host');
        this.containerEl.before(popup);
        window.setTimeout(() => this.closeResumePopup(), RESUME_POPUP_MS);
    }

    private closeResumePopup() {
        const popup = this.resumePopupEl;
        if (!popup) return;
        this.resumePopupEl = null;
        popup.addClass('fade-out');
        window.setTimeout(() => popup.remove(), 250);
    }

    public destroy() {
        this.listeners.abort();
        this.resumePopupEl?.remove();
        this.resumePopupEl = null;
        this.containerEl.remove();
        this.mediaEl.parentElement?.removeClass('skip-silence-host');
    }
}

function formatTime(seconds: number): string {
    const pad = (value: number) => String(Math.floor(value)).padStart(2, '0');
    const hours = Math.floor(seconds / 3600);
    return `${hours ? `${hours}h ` : ''}${pad((seconds % 3600) / 60)}m ${pad(seconds % 60)}s`;
}
