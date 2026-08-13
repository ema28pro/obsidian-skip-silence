import { SkipSilenceEngine } from './SkipSilenceEngine';

export class VideoOverlayUI {
    private engine: SkipSilenceEngine;
    private mediaEl: HTMLMediaElement;
    private containerEl: HTMLElement | null = null;
    private panelEl: HTMLElement | null = null;
    private resumePopupEl: HTMLElement | null = null;
    
    private isCollapsed: boolean = true;
    private enableBlinking: boolean = true;
    private meterMode: 'bar' | 'eq' = 'bar';

    // UI Controls
    private statusDot!: HTMLElement;
    private toggleBtn!: HTMLButtonElement;
    private collapseBtn!: HTMLButtonElement;
    private badgeEl!: HTMLElement;
    private bodyEl!: HTMLElement;

    private normalSpeedSlider!: HTMLInputElement;
    private normalSpeedVal!: HTMLElement;
    
    private silenceSpeedSlider!: HTMLInputElement;
    private silenceSpeedVal!: HTMLElement;

    private thresholdSlider!: HTMLInputElement;
    private thresholdVal!: HTMLElement;

    private meterDisplayContainer!: HTMLElement;
    private meterTrack!: HTMLElement;
    private meterFill!: HTMLElement;
    private thresholdLine!: HTMLElement;
    private meterEqText!: HTMLElement;
    private eqSpans: HTMLElement[] = [];

    private blinkSwitchWidget!: HTMLElement;
    private meterModeSwitchWidget!: HTMLElement;

    constructor(engine: SkipSilenceEngine) {
        this.engine = engine;
        this.mediaEl = engine.mediaEl;
        this.enableBlinking = engine.settings.enableDotBlinking;
        this.meterMode = engine.settings.meterMode;
        this.render();
        this.attachEngineCallback();
        this.checkAndShowResumePopup();
    }

    private updateThresholdLinePosition(val: number) {
        if (!this.thresholdLine) return;
        if (this.meterMode === 'bar') {
            this.thresholdLine.style.left = `calc(8px + (100% - 16px) * (${val} / 100))`;
            this.thresholdLine.style.bottom = '';
        } else {
            this.thresholdLine.style.left = '0';
            this.thresholdLine.style.bottom = `${val}%`;
        }
    }

    private checkAndShowResumePopup() {
        const check = () => {
            const savedTime = this.engine.getSavedPlaybackPosition();
            if (savedTime && savedTime > 5) {
                const duration = this.mediaEl.duration;
                if (isNaN(duration) || savedTime < duration - 10) {
                    this.showResumePopup(savedTime);
                }
            }
        };

        if (this.mediaEl.readyState >= 1) {
            check();
        } else {
            this.mediaEl.addEventListener('loadedmetadata', () => check(), { once: true });
            this.mediaEl.addEventListener('timeupdate', () => check(), { once: true });
        }
    }

    private showResumePopup(savedTimeSeconds: number) {
        if (this.resumePopupEl) return;

        const parent = this.mediaEl.parentElement;
        if (!parent) return;

        const parentComputedPos = window.getComputedStyle(parent).position;
        if (parentComputedPos === 'static') {
            parent.style.position = 'relative';
        }

        this.resumePopupEl = document.createElement('div');
        this.resumePopupEl.className = 'skip-silence-resume-popup';

        // Compact Question Text with yellow time highlight
        const textSpan = document.createElement('span');
        textSpan.className = 'skip-silence-resume-text';
        textSpan.innerHTML = `¿Continuar desde <strong style="color: #e5c876;">${this.formatTime(savedTimeSeconds)}</strong>?`;

        // Two Independent Pill Buttons Separated by Space
        const pillGroup = document.createElement('div');
        pillGroup.className = 'skip-silence-popup-buttons-group';

        // Button 1: Continuar (Independent Purple Pill)
        const resumeBtn = document.createElement('button');
        resumeBtn.className = 'skip-silence-btn resume-pill-btn';
        resumeBtn.innerText = 'Continuar';
        resumeBtn.title = 'Ir a la posición guardada y reproducir';
        resumeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.mediaEl.currentTime = savedTimeSeconds;
            this.mediaEl.play().catch(() => {});
            this.removeResumePopup();
        });

        // Button 2: ✕ (Yellow Accent Round Close Button)
        const closeBtn = document.createElement('button');
        closeBtn.className = 'skip-silence-btn close-pill-btn';
        closeBtn.innerText = '✕';
        closeBtn.title = 'Cerrar aviso';
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.removeResumePopup();
        });

        pillGroup.appendChild(resumeBtn);
        pillGroup.appendChild(closeBtn);

        this.resumePopupEl.appendChild(textSpan);
        this.resumePopupEl.appendChild(pillGroup);

        parent.appendChild(this.resumePopupEl);

        setTimeout(() => {
            this.removeResumePopup();
        }, 12000);
    }

    private removeResumePopup() {
        if (this.resumePopupEl && this.resumePopupEl.parentElement) {
            this.resumePopupEl.classList.add('fade-out');
            setTimeout(() => {
                if (this.resumePopupEl && this.resumePopupEl.parentElement) {
                    this.resumePopupEl.parentElement.removeChild(this.resumePopupEl);
                    this.resumePopupEl = null;
                }
            }, 250);
        }
    }

    private render() {
        const parent = this.mediaEl.parentElement;
        if (!parent) return;

        // Container placed below video player
        this.containerEl = document.createElement('div');
        this.containerEl.className = 'skip-silence-container';

        this.panelEl = document.createElement('div');
        this.panelEl.className = 'skip-silence-panel collapsed';

        // Header
        const header = document.createElement('div');
        header.className = 'skip-silence-header';

        const brand = document.createElement('div');
        brand.className = 'skip-silence-brand';

        this.statusDot = document.createElement('div');
        this.statusDot.className = 'skip-silence-status-dot';
        this.statusDot.title = 'Indicador de estado Skip Silence';

        const titleText = document.createElement('span');
        titleText.className = 'skip-silence-title-text';
        titleText.innerText = 'Skip Silence';

        brand.appendChild(this.statusDot);
        brand.appendChild(titleText);

        // Header Badge for Saved Time
        this.badgeEl = document.createElement('div');
        this.badgeEl.className = 'skip-silence-badge';
        this.badgeEl.innerText = '00m 00s ahorrados';

        const actions = document.createElement('div');
        actions.className = 'skip-silence-actions';

        // Power Icon + Activado button (SOLO MORADO when enabled)
        this.toggleBtn = document.createElement('button');
        this.toggleBtn.className = 'skip-silence-btn discrete-btn toggle-btn';
        this.updateToggleBtnContent();
        this.toggleBtn.title = 'Activar o desactivar Skip Silence';
        this.toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.engine.enabled = !this.engine.enabled;
            this.updateToggleBtnContent();
            if (!this.engine.enabled) {
                this.statusDot.classList.remove('active');
            } else if (!this.enableBlinking) {
                this.statusDot.classList.add('active');
            }
        });

        // Discrete Cerrar / Ajustes Button
        this.collapseBtn = document.createElement('button');
        this.collapseBtn.className = 'skip-silence-btn discrete-btn';
        this.collapseBtn.innerText = 'Ajustes';
        this.collapseBtn.title = 'Mostrar u ocultar opciones';
        this.collapseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.isCollapsed = !this.isCollapsed;
            if (this.panelEl) {
                if (this.isCollapsed) {
                    this.panelEl.classList.add('collapsed');
                    this.bodyEl.style.display = 'none';
                    this.collapseBtn.innerText = 'Ajustes';
                } else {
                    this.panelEl.classList.remove('collapsed');
                    this.bodyEl.style.display = 'flex';
                    this.collapseBtn.innerText = 'Cerrar';
                }
            }
        });

        actions.appendChild(this.toggleBtn);
        actions.appendChild(this.collapseBtn);

        header.appendChild(brand);
        header.appendChild(this.badgeEl);
        header.appendChild(actions);

        // Body: Clean, spacious, inline rows
        this.bodyEl = document.createElement('div');
        this.bodyEl.className = 'skip-silence-body';
        this.bodyEl.style.display = 'none';

        // 1. Velocidad de Reproducción
        const normalGroup = this.createInlineRow(
            'Velocidad de Reproducción',
            'Velocidad normal a la que se reproducirá el vídeo cuando se detecte voz o habla.',
            `${this.engine.normalSpeed.toFixed(1)}x`,
            0.5, 3.0, 0.1, this.engine.normalSpeed,
            (val, labelVal) => {
                this.engine.normalSpeed = val;
                labelVal.innerText = `${val.toFixed(1)}x`;
            }
        );
        this.normalSpeedSlider = normalGroup.slider;
        this.normalSpeedVal = normalGroup.labelVal;

        // 2. Velocidad de Silencio
        const silenceGroup = this.createInlineRow(
            'Velocidad de Silencio',
            'Velocidad acelerada a la que se avanzará el vídeo cuando el audio caiga por debajo del umbral.',
            `${this.engine.silenceSpeed.toFixed(1)}x`,
            1.0, 10.0, 0.5, this.engine.silenceSpeed,
            (val, labelVal) => {
                this.engine.silenceSpeed = val;
                labelVal.innerText = `${val.toFixed(1)}x`;
            }
        );
        this.silenceSpeedSlider = silenceGroup.slider;
        this.silenceSpeedVal = silenceGroup.labelVal;

        // 3. Umbral de Volumen (Rango 0% a 100%)
        const thresholdGroup = this.createInlineRow(
            'Umbral de Volumen',
            'Porcentaje de sensibilidad de audio. Si el volumen está por debajo de este valor, el plugin lo detecta como silencio.',
            `${this.engine.threshold}%`,
            0, 100, 1, this.engine.threshold,
            (val, labelVal) => {
                this.engine.threshold = val;
                labelVal.innerText = `${val}%`;
                this.updateThresholdLinePosition(val);
            }
        );
        this.thresholdSlider = thresholdGroup.slider;
        this.thresholdVal = thresholdGroup.labelVal;

        // 4. Real-time Volume Level Meter Row
        const meterRow = document.createElement('div');
        meterRow.className = 'skip-silence-meter-row';

        const meterLabelContainer = document.createElement('div');
        meterLabelContainer.className = 'skip-silence-meter-label-container';
        
        const meterLabel = document.createElement('span');
        meterLabel.className = 'skip-silence-meter-label';
        meterLabel.innerText = 'Nivel de Audio';

        meterLabelContainer.appendChild(meterLabel);

        this.meterDisplayContainer = document.createElement('div');
        this.meterDisplayContainer.className = 'skip-silence-meter-display-container';

        // 4A: Progress Bar Mode (Solo Morado)
        this.meterTrack = document.createElement('div');
        this.meterTrack.className = 'skip-silence-meter-track';

        this.meterFill = document.createElement('div');
        this.meterFill.className = 'skip-silence-meter-fill';

        this.meterTrack.appendChild(this.meterFill);

        // White Threshold Line
        this.thresholdLine = document.createElement('div');
        this.thresholdLine.className = 'skip-silence-threshold-line';
        this.updateThresholdLinePosition(this.engine.threshold);

        // 4B: Equalizer Mode (16 flexbox columns filling 80px 4x taller box)
        this.meterEqText = document.createElement('div');
        this.meterEqText.className = 'skip-silence-meter-eq-text';
        this.meterEqText.style.display = 'none';

        this.eqSpans = [];
        for (let i = 0; i < 16; i++) {
            const bar = document.createElement('div');
            bar.className = 'skip-silence-eq-flex-bar';
            const fill = document.createElement('div');
            fill.className = 'skip-silence-eq-flex-fill';
            bar.appendChild(fill);
            this.meterEqText.appendChild(bar);
            this.eqSpans.push(fill);
        }

        this.meterDisplayContainer.appendChild(this.meterTrack);
        this.meterDisplayContainer.appendChild(this.meterEqText);
        this.meterDisplayContainer.appendChild(this.thresholdLine);

        meterRow.appendChild(meterLabelContainer);
        meterRow.appendChild(this.meterDisplayContainer);

        // 5. Switches Row (Dedicated Row 1)
        const switchesRow = document.createElement('div');
        switchesRow.className = 'skip-silence-switches-row';

        // Switch 1: Parpadeo
        const blinkCol = document.createElement('div');
        blinkCol.className = 'skip-silence-switch-col';

        const blinkLabel = document.createElement('span');
        blinkLabel.className = 'skip-silence-switch-label';
        blinkLabel.innerText = 'Parpadeo';

        this.blinkSwitchWidget = this.createPillToggleSwitch(this.enableBlinking, (isOn) => {
            this.enableBlinking = isOn;
            if (!this.enableBlinking && this.engine.enabled) {
                this.statusDot.classList.add('active');
            }
        });

        blinkCol.appendChild(blinkLabel);
        blinkCol.appendChild(this.blinkSwitchWidget);

        // Switch 2: VU meter
        const meterModeCol = document.createElement('div');
        meterModeCol.className = 'skip-silence-switch-col';

        const meterModeLabel = document.createElement('span');
        meterModeLabel.className = 'skip-silence-switch-label';
        meterModeLabel.innerText = 'VU meter';

        this.meterModeSwitchWidget = this.createPillToggleSwitch(this.meterMode === 'eq', (isOn) => {
            this.meterMode = isOn ? 'eq' : 'bar';
            this.updateMeterModeDisplay();
            this.updateThresholdLinePosition(this.engine.threshold);
        });

        meterModeCol.appendChild(meterModeLabel);
        meterModeCol.appendChild(this.meterModeSwitchWidget);

        switchesRow.appendChild(blinkCol);
        switchesRow.appendChild(meterModeCol);

        // 6. Bottom Footer Row (Dedicated Row 2)
        const footerRow = document.createElement('div');
        footerRow.className = 'skip-silence-footer-row';

        const githubBtn = document.createElement('a');
        githubBtn.className = 'skip-silence-github-btn';
        githubBtn.href = 'https://github.com/ema28pro';
        githubBtn.target = '_blank';
        githubBtn.rel = 'noopener noreferrer';
        githubBtn.title = 'Visitar GitHub de ema28pro';
        githubBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#a0a4ab">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.745-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
            </svg>
            <span style="color: #e5c876; font-weight: 500;">ema28pro</span>
        `;

        const creditText = document.createElement('span');
        creditText.className = 'skip-silence-credit-text';
        creditText.innerText = 'Skip Silence for Obsidian';

        footerRow.appendChild(githubBtn);
        footerRow.appendChild(creditText);

        this.bodyEl.appendChild(normalGroup.wrapper);
        this.bodyEl.appendChild(silenceGroup.wrapper);
        this.bodyEl.appendChild(thresholdGroup.wrapper);
        this.bodyEl.appendChild(meterRow);
        this.bodyEl.appendChild(switchesRow);
        this.bodyEl.appendChild(footerRow);

        this.panelEl.appendChild(header);
        this.panelEl.appendChild(this.bodyEl);
        this.containerEl.appendChild(this.panelEl);

        this.updateMeterModeDisplay();

        // Position panel below the media element
        if (this.mediaEl.nextSibling) {
            parent.insertBefore(this.containerEl, this.mediaEl.nextSibling);
        } else {
            parent.appendChild(this.containerEl);
        }
    }

    private createPillToggleSwitch(initialState: boolean, onToggle: (isOn: boolean) => void): HTMLElement {
        const switchPill = document.createElement('div');
        switchPill.className = `skip-silence-toggle-switch ${initialState ? 'is-on' : ''}`;

        const knob = document.createElement('div');
        knob.className = 'skip-silence-toggle-knob';
        knob.innerText = initialState ? 'I' : 'O';

        switchPill.appendChild(knob);

        switchPill.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOn = !switchPill.classList.contains('is-on');
            switchPill.classList.toggle('is-on', isOn);
            knob.innerText = isOn ? 'I' : 'O';
            onToggle(isOn);
        });

        return switchPill;
    }

    private updateToggleBtnContent() {
        const isEnabled = this.engine.enabled;
        const iconSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 5px;"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path><line x1="12" y1="2" x2="12" y2="12"></line></svg>`;
        this.toggleBtn.innerHTML = `${iconSvg}<span>${isEnabled ? 'Activado' : 'Desactivado'}</span>`;
        this.toggleBtn.className = `skip-silence-btn discrete-btn toggle-btn ${isEnabled ? 'is-enabled' : 'is-disabled'}`;
    }

    private updateMeterModeDisplay() {
        this.thresholdLine.style.display = 'block';
        if (this.meterMode === 'bar') {
            this.meterTrack.style.display = 'block';
            this.meterEqText.style.display = 'none';
            this.thresholdLine.className = 'skip-silence-threshold-line bar-mode';
        } else {
            this.meterTrack.style.display = 'none';
            this.meterEqText.style.display = 'flex';
            this.thresholdLine.className = 'skip-silence-threshold-line eq-mode';
        }
    }

    private createInlineRow(
        labelText: string,
        helpText: string,
        initialValText: string,
        min: number,
        max: number,
        step: number,
        value: number,
        onChange: (val: number, labelVal: HTMLElement) => void
    ) {
        const wrapper = document.createElement('div');
        wrapper.className = 'skip-silence-row-wrapper';

        const row = document.createElement('div');
        row.className = 'skip-silence-row';

        const labelContainer = document.createElement('div');
        labelContainer.className = 'skip-silence-label-container';

        const label = document.createElement('span');
        label.className = 'skip-silence-label';
        label.innerText = labelText;

        const helpBtn = document.createElement('button');
        helpBtn.className = 'skip-silence-help-btn';
        helpBtn.innerText = '?';
        helpBtn.title = 'Haz clic para ver explicación';

        const helpBox = document.createElement('div');
        helpBox.className = 'skip-silence-help-box';
        helpBox.innerText = helpText;
        helpBox.style.display = 'none';

        helpBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = helpBox.style.display !== 'none';
            helpBox.style.display = isOpen ? 'none' : 'block';
            helpBtn.classList.toggle('active', !isOpen);
        });

        labelContainer.appendChild(label);
        labelContainer.appendChild(helpBtn);

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.className = 'skip-silence-slider';
        slider.min = min.toString();
        slider.max = max.toString();
        slider.step = step.toString();
        slider.value = value.toString();

        const labelVal = document.createElement('span');
        labelVal.className = 'skip-silence-value';
        labelVal.innerText = initialValText;

        slider.addEventListener('input', (e) => {
            e.stopPropagation();
            const val = parseFloat(slider.value);
            onChange(val, labelVal);
        });

        row.appendChild(labelContainer);
        row.appendChild(slider);
        row.appendChild(labelVal);

        wrapper.appendChild(row);
        wrapper.appendChild(helpBox);

        return { wrapper, slider, labelVal };
    }

    private attachEngineCallback() {
        this.engine.onUpdate = (vol, isSilent, savedTimeSeconds, freqBands) => {
            if (this.meterFill) {
                this.meterFill.style.width = `${Math.min(100, vol)}%`;
            }

            if (this.meterEqText && this.meterMode === 'eq' && this.eqSpans.length === 16) {
                for (let i = 0; i < 16; i++) {
                    const bandVal = freqBands[i] || 0;
                    this.eqSpans[i].style.height = `${bandVal}%`;
                }
            }

            if (this.statusDot) {
                if (!this.engine.enabled) {
                    this.statusDot.classList.remove('active');
                } else if (this.enableBlinking) {
                    const hasVoiceActivity = vol >= this.engine.threshold;
                    if (hasVoiceActivity) {
                        this.statusDot.classList.add('active');
                    } else {
                        this.statusDot.classList.remove('active');
                    }
                } else {
                    this.statusDot.classList.add('active');
                }
            }

            const formatted = this.formatTime(savedTimeSeconds);
            if (this.badgeEl) {
                this.badgeEl.innerText = `${formatted} ahorrados`;
            }
        };
    }

    private formatTime(seconds: number): string {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}m ${secs.toString().padStart(2, '0')}s`;
    }

    public destroy() {
        this.removeResumePopup();
        if (this.containerEl && this.containerEl.parentElement) {
            this.containerEl.parentElement.removeChild(this.containerEl);
        }
    }
}
