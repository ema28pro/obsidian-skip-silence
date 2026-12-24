import type SkipSilencePlugin from './main';
import { getMediaKey } from './media';

const BANDS = 16;
const TICK_MS = 40;
const RESUME_MIN_SECONDS = 5;
const RESUME_END_MARGIN = 10;

/**
 * An element can only ever be given one MediaElementAudioSourceNode, and from then on it is
 * heard only through that node's context. The graph is therefore kept on the element, so the
 * audio keeps playing if the plugin is turned off and can be reused if it is turned on again.
 */
interface AudioGraph {
    ctx: AudioContext;
    source: MediaElementAudioSourceNode;
}
const GRAPH_KEY = Symbol.for('skip-silence-audio-graph');
type MediaWithGraph = HTMLMediaElement & { [GRAPH_KEY]?: AudioGraph };

export class SkipSilenceEngine {
    public enabled: boolean;
    public normalSpeed: number;
    public silenceSpeed: number;
    public threshold: number; // 0 - 100 %

    public currentVolume = 0; // 0 - 100 %
    public freqBands: number[] = new Array<number>(BANDS).fill(0);
    public isSilent = false;
    public totalTimeSavedSeconds = 0;

    public onUpdate?: () => void;

    private analyser: AnalyserNode | null = null;
    private data = new Uint8Array(0);
    private timer: number | null = null;
    private lastRealTime = 0;
    private lastMediaTime = 0;
    private readonly listeners = new AbortController();

    constructor(public readonly mediaEl: HTMLMediaElement, public readonly plugin: SkipSilencePlugin) {
        const { settings } = plugin;
        this.enabled = settings.enabled;
        this.normalSpeed = settings.normalSpeed;
        this.silenceSpeed = settings.silenceSpeed;
        this.threshold = settings.threshold;

        this.allowAudioAnalysis();

        const signal = this.listeners.signal;
        mediaEl.addEventListener('play', () => this.start(), { signal });
        mediaEl.addEventListener('timeupdate', () => this.savePosition(), { signal });
        for (const event of ['pause', 'ended'] as const) {
            mediaEl.addEventListener(event, () => {
                this.stop();
                this.savePosition();
            }, { signal });
        }
        if (!mediaEl.paused) this.start();
    }

    /**
     * Vault files come from a different origin (app://<id>) than the app (app://obsidian.md).
     * Recent Chromium versions feed silence to the analyser unless the media is loaded with CORS.
     * That only takes effect on a fresh load, so position and playback are restored afterwards.
     */
    private allowAudioAnalysis() {
        const { mediaEl } = this;
        if (mediaEl.crossOrigin !== null || (mediaEl as MediaWithGraph)[GRAPH_KEY]) return;

        const time = mediaEl.currentTime;
        const wasPlaying = !mediaEl.paused;
        mediaEl.crossOrigin = 'anonymous';
        mediaEl.load();
        if (time > 0.1) {
            mediaEl.addEventListener('loadedmetadata', () => {
                mediaEl.currentTime = time;
            }, { once: true, signal: this.listeners.signal });
        }
        if (wasPlaying) void mediaEl.play().catch(() => undefined);
    }

    private connectAnalyser() {
        if (this.analyser) return;
        const media = this.mediaEl as MediaWithGraph;
        let graph = media[GRAPH_KEY];
        if (!graph) {
            const ctx = new AudioContext();
            const source = ctx.createMediaElementSource(media);
            source.connect(ctx.destination);
            graph = media[GRAPH_KEY] = { ctx, source };
        }
        this.analyser = graph.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.analyser.smoothingTimeConstant = 0.2;
        this.data = new Uint8Array(this.analyser.frequencyBinCount);
        graph.source.connect(this.analyser);
    }

    public setEnabled(enabled: boolean) {
        this.enabled = enabled;
        if (!enabled) {
            this.isSilent = false;
            this.mediaEl.playbackRate = 1;
        }
    }

    private start() {
        if (this.timer !== null) return;
        this.connectAnalyser();
        const ctx = (this.mediaEl as MediaWithGraph)[GRAPH_KEY]?.ctx;
        if (ctx?.state === 'suspended') void ctx.resume();

        this.lastRealTime = performance.now();
        this.lastMediaTime = this.mediaEl.currentTime;
        // Not requestAnimationFrame: it stops while the window is minimized, which would
        // leave the playback rate stuck at whatever it was.
        this.timer = window.setInterval(() => this.tick(), TICK_MS);
    }

    private stop() {
        if (this.timer === null) return;
        window.clearInterval(this.timer);
        this.timer = null;
        if (this.enabled) this.mediaEl.playbackRate = this.normalSpeed;
        this.isSilent = false;
        this.currentVolume = 0;
        this.freqBands.fill(0);
        this.onUpdate?.();
    }

    private tick() {
        this.measure();
        this.trackSavedTime();

        if (this.enabled) {
            this.isSilent = this.currentVolume < this.threshold;
            const rate = this.isSilent ? this.silenceSpeed : this.normalSpeed;
            if (this.mediaEl.playbackRate !== rate) this.mediaEl.playbackRate = rate;
        }
        this.onUpdate?.();
    }

    private measure() {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(this.data);

        const size = this.data.length / BANDS;
        let squares = 0;
        for (let band = 0; band < BANDS; band++) {
            let sum = 0;
            for (let i = band * size; i < (band + 1) * size; i++) {
                sum += this.data[i];
                squares += this.data[i] * this.data[i];
            }
            this.freqBands[band] = Math.round((sum / size / 255) * 100);
        }
        this.currentVolume = Math.round((Math.sqrt(squares / this.data.length) / 255) * 100);
    }

    /** Compares the media actually played with how long it would have taken at normal speed. */
    private trackSavedTime() {
        const now = performance.now();
        const real = (now - this.lastRealTime) / 1000;
        const played = this.mediaEl.currentTime - this.lastMediaTime;
        this.lastRealTime = now;
        this.lastMediaTime = this.mediaEl.currentTime;

        const seeked = played < 0 || played > real * this.silenceSpeed + 1;
        if (this.isSilent && !seeked) {
            this.totalTimeSavedSeconds = Math.max(0, this.totalTimeSavedSeconds + played / this.normalSpeed - real);
        }
    }

    public getSavedPosition(): number {
        const saved = this.plugin.settings.resumePositions[getMediaKey(this.plugin.app, this.mediaEl)] ?? 0;
        const { duration } = this.mediaEl;
        return saved > RESUME_MIN_SECONDS && !(saved >= duration - RESUME_END_MARGIN) ? saved : 0;
    }

    private savePosition() {
        const key = getMediaKey(this.plugin.app, this.mediaEl);
        const { currentTime, duration } = this.mediaEl;
        const positions = this.plugin.settings.resumePositions;
        if (!key) return;

        if (currentTime >= duration - RESUME_END_MARGIN) {
            if (!(key in positions)) return;
            delete positions[key];
        } else if (currentTime > RESUME_MIN_SECONDS) {
            if (positions[key] === Math.floor(currentTime)) return;
            positions[key] = Math.floor(currentTime);
        } else {
            return;
        }
        this.plugin.requestSave();
    }

    public destroy() {
        this.onUpdate = undefined;
        this.stop();
        this.listeners.abort();
        if (this.enabled) this.mediaEl.playbackRate = 1;

        const graph = (this.mediaEl as MediaWithGraph)[GRAPH_KEY];
        if (graph && this.analyser) graph.source.disconnect(this.analyser);
        this.analyser = null;
        // Removed players release their audio thread; it resumes if the element is shown again.
        if (graph && !this.mediaEl.isConnected && this.mediaEl.paused) void graph.ctx.suspend();
    }
}
