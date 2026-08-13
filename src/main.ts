import { Plugin, MarkdownPostProcessorContext } from 'obsidian';
import { SkipSilenceSettings, DEFAULT_SETTINGS, SkipSilenceSettingTab } from './settings';
import { SkipSilenceEngine } from './SkipSilenceEngine';
import { VideoOverlayUI } from './VideoOverlayUI';

export default class SkipSilencePlugin extends Plugin {
    settings: SkipSilenceSettings = DEFAULT_SETTINGS;
    private attachedInstances: Set<{ engine: SkipSilenceEngine; ui: VideoOverlayUI }> = new Set();

    async onload() {
        console.log('Cargando plugin Skip Silence para Obsidian...');

        await this.loadSettings();

        // Register settings tab
        this.addSettingTab(new SkipSilenceSettingTab(this.app, this));

        // 1. Process embedded media in Markdown notes
        this.registerMarkdownPostProcessor((element: HTMLElement, context: MarkdownPostProcessorContext) => {
            this.scanAndAttachMedia(element);
        });

        // 2. Process standalone video/audio leaves (opened from file explorer)
        this.registerEvent(
            this.app.workspace.on('layout-change', () => {
                this.scanWorkspaceLeaves();
            })
        );

        this.registerEvent(
            this.app.workspace.on('active-leaf-change', () => {
                this.scanWorkspaceLeaves();
            })
        );

        // Scan current workspace immediately
        this.app.workspace.onLayoutReady(() => {
            this.scanWorkspaceLeaves();
        });
    }

    private scanWorkspaceLeaves() {
        this.app.workspace.iterateAllLeaves((leaf) => {
            if (leaf.view && leaf.view.containerEl) {
                this.scanAndAttachMedia(leaf.view.containerEl);
            }
        });
    }

    public scanAndAttachMedia(container: HTMLElement) {
        const mediaElements = container.querySelectorAll<HTMLMediaElement>('video, audio');
        mediaElements.forEach((mediaEl) => {
            if ((mediaEl as any)._skipSilenceAttached) {
                return;
            }

            // Flag as attached to avoid duplicate connections
            (mediaEl as any)._skipSilenceAttached = true;

            const engine = new SkipSilenceEngine(mediaEl, this);
            const ui = new VideoOverlayUI(engine);

            const instance = { engine, ui };
            this.attachedInstances.add(instance);

            // Clean up when element is removed
            mediaEl.addEventListener('dispose', () => {
                engine.destroy();
                ui.destroy();
                this.attachedInstances.delete(instance);
            });
        });
    }

    async loadSettings() {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    }

    async saveSettings() {
        await this.saveData(this.settings);
    }

    onunload() {
        console.log('Descargando plugin Skip Silence...');
        this.attachedInstances.forEach(({ engine, ui }) => {
            engine.destroy();
            ui.destroy();
        });
        this.attachedInstances.clear();
    }
}
