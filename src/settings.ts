import { App, PluginSettingTab, Setting } from 'obsidian';
import type SkipSilencePlugin from './main';
import { t } from './i18n';

export type MeterMode = 'bar' | 'eq';

export interface SkipSilenceSettings {
    enabled: boolean;
    normalSpeed: number;
    silenceSpeed: number;
    threshold: number;
    enableDotBlinking: boolean;
    meterMode: MeterMode;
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
    constructor(app: App, private readonly plugin: SkipSilencePlugin) {
        super(app, plugin);
    }

    // display() is deprecated since Obsidian 1.13 but still needed by earlier versions.
    display(): void {
        const { containerEl, plugin } = this;
        const { settings } = plugin;
        containerEl.empty();

        new Setting(containerEl).setDesc(t('defaultsNote'));

        const slider = (
            key: 'normalSpeed' | 'silenceSpeed' | 'threshold',
            desc: string,
            limits: [number, number, number]
        ) => new Setting(containerEl)
            .setName(t(key))
            .setDesc(desc)
            .addSlider((control) => control
                .setLimits(...limits)
                .setValue(settings[key])
                .setDynamicTooltip()
                .onChange(async (value) => {
                    settings[key] = value;
                    await plugin.saveSettings();
                }));

        slider('normalSpeed', `${t('normalSpeedHelp')} (0.5x - 3x)`, [0.5, 3, 0.1]);
        slider('silenceSpeed', `${t('silenceSpeedHelp')} (1x - 10x)`, [1, 10, 0.5]);
        slider('threshold', `${t('thresholdHelp')} (0% - 100%)`, [0, 100, 1]);

        new Setting(containerEl)
            .setName(t('blink'))
            .setDesc(t('blinkHelp'))
            .addToggle((toggle) => toggle
                .setValue(settings.enableDotBlinking)
                .onChange(async (value) => {
                    settings.enableDotBlinking = value;
                    await plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName(t('meterMode'))
            .setDesc(t('meterModeHelp'))
            .addDropdown((dropdown) => dropdown
                .addOption('bar', t('bar'))
                .addOption('eq', t('vuMeter'))
                .setValue(settings.meterMode)
                .onChange(async (value) => {
                    settings.meterMode = value as MeterMode;
                    await plugin.saveSettings();
                }));
    }
}
