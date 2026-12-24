import { Plugin } from 'obsidian';
import { SkipSilenceSettings, DEFAULT_SETTINGS, SkipSilenceSettingTab } from './settings';
import { SkipSilenceEngine } from './SkipSilenceEngine';
import { VideoOverlayUI } from './VideoOverlayUI';
import { isLocalMedia } from './media';

const SAVE_DELAY_MS = 3000;

export default class SkipSilencePlugin extends Plugin {
    settings: SkipSilenceSettings = DEFAULT_SETTINGS;
    private players = new Map<HTMLMediaElement, { engine: SkipSilenceEngine; ui: VideoOverlayUI }>();
    private documents = new Set<Document>();
    private scanTimer: number | null = null;
    private saveTimer: number | null = null;

    async onload() {
        await this.loadSettings();
        this.addSettingTab(new SkipSilenceSettingTab(this.app, this));

        this.app.workspace.onLayoutReady(() => {
            this.watch(document);
            // Notes moved to their own window
            this.app.workspace.iterateAllLeaves((leaf) => this.watch(leaf.view.containerEl.ownerDocument));
        });
        this.registerEvent(this.app.workspace.on('window-open', (win) => this.watch(win.doc)));
        this.registerEvent(this.app.workspace.on('window-close', (win) => {
            this.documents.delete(win.doc);
            this.scan();
        }));
    }

    /** Players come and go as notes are edited, scrolled and closed, so follow the DOM itself. */
    private watch(doc: Document) {
        if (this.documents.has(doc)) return;
        this.documents.add(doc);
        const observer = new MutationObserver(() => {
            this.scanTimer ??= window.setTimeout(() => this.scan(), 100);
        });
        observer.observe(doc.body, { childList: true, subtree: true, attributeFilter: ['src'] });
        this.register(() => observer.disconnect());
        this.scan();
    }

    private scan() {
        if (this.scanTimer !== null) window.clearTimeout(this.scanTimer);
        this.scanTimer = null;

        for (const [mediaEl, player] of this.players) {
            if (mediaEl.isConnected && this.documents.has(mediaEl.ownerDocument)) continue;
            player.ui.destroy();
            player.engine.destroy();
            this.players.delete(mediaEl);
        }
        for (const doc of this.documents) {
            doc.querySelectorAll<HTMLMediaElement>('video, audio').forEach((mediaEl) => {
                if (this.players.has(mediaEl) || !isLocalMedia(mediaEl)) return;
                const engine = new SkipSilenceEngine(mediaEl, this);
                this.players.set(mediaEl, { engine, ui: new VideoOverlayUI(engine) });
            });
        }
    }

    async loadSettings() {
        const saved = (await this.loadData()) as Partial<SkipSilenceSettings> | null;
        this.settings = { ...DEFAULT_SETTINGS, ...saved, resumePositions: { ...saved?.resumePositions } };
    }

    async saveSettings() {
        await this.saveData(this.settings);
    }

    /** Playback positions change constantly; write them at most once every few seconds. */
    requestSave() {
        this.saveTimer ??= window.setTimeout(() => {
            this.saveTimer = null;
            void this.saveSettings();
        }, SAVE_DELAY_MS);
    }

    onunload() {
        if (this.scanTimer !== null) window.clearTimeout(this.scanTimer);
        this.players.forEach(({ engine, ui }) => {
            ui.destroy();
            engine.destroy();
        });
        this.players.clear();
        if (this.saveTimer !== null) {
            window.clearTimeout(this.saveTimer);
            void this.saveSettings();
        }
    }
}
