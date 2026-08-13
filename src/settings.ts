import { App, PluginSettingTab, Setting } from 'obsidian';
import SkipSilencePlugin from './main';

export interface SkipSilenceSettings {
    enabled: boolean;
    normalSpeed: number;
    silenceSpeed: number;
    threshold: number;
    enableDotBlinking: boolean;
    meterMode: 'bar' | 'eq';
    resumePositions: Record<string, number>;
}

export const DEFAULT_SETTINGS: SkipSilenceSettings = {
    enabled: true,
    normalSpeed: 1.0,
    silenceSpeed: 4.0,
    threshold: 12,
    enableDotBlinking: true,
    meterMode: 'bar',
    resumePositions: {},
};

export class SkipSilenceSettingTab extends PluginSettingTab {
    plugin: SkipSilencePlugin;

    constructor(app: App, plugin: SkipSilencePlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl('h2', { text: 'Configuración de Skip Silence' });

        new Setting(containerEl)
            .setName('Velocidad normal por defecto')
            .setDesc('Velocidad de reproducción cuando hay voz (0.5x - 3.0x).')
            .addSlider(slider => slider
                .setLimits(0.5, 3.0, 0.1)
                .setValue(this.plugin.settings.normalSpeed)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.normalSpeed = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Velocidad de silencio por defecto')
            .setDesc('Velocidad acelerada cuando se detecta silencio (1.0x - 10.0x).')
            .addSlider(slider => slider
                .setLimits(1.0, 10.0, 0.5)
                .setValue(this.plugin.settings.silenceSpeed)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.silenceSpeed = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Umbral de silencio por defecto (%)')
            .setDesc('Porcentaje de volumen por debajo del cual se considera silencio (0% - 100%).')
            .addSlider(slider => slider
                .setLimits(0, 100, 1)
                .setValue(this.plugin.settings.threshold)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.threshold = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Parpadeo de voz activado')
            .setDesc('Si se activa, el círculo morado parpadea al detectar habla.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.enableDotBlinking)
                .onChange(async (value) => {
                    this.plugin.settings.enableDotBlinking = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Modo de Nivel de Audio por defecto')
            .setDesc('Elige entre Barra tradicional o VU Meter espectro.')
            .addDropdown(dropdown => dropdown
                .addOption('bar', 'Barra')
                .addOption('eq', 'VU Meter')
                .setValue(this.plugin.settings.meterMode)
                .onChange(async (value: 'bar' | 'eq') => {
                    this.plugin.settings.meterMode = value;
                    await this.plugin.saveSettings();
                }));

        // Developer Credit in settings footer
        const footer = containerEl.createDiv({ cls: 'skip-silence-settings-footer' });
        footer.style.marginTop = '30px';
        footer.style.paddingTop = '15px';
        footer.style.borderTop = '1px solid var(--background-modifier-border)';
        footer.style.fontSize = '12px';
        footer.style.color = 'var(--text-muted)';
        footer.createEl('span', { text: 'Creado por ' });
        const link = footer.createEl('a', { text: 'ema28pro', href: 'https://github.com/ema28pro' });
        link.style.color = '#e5c876';
        link.target = '_blank';
    }
}
