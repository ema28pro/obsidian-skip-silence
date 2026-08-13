import { SkipSilenceSettings } from './settings';
import SkipSilencePlugin from './main';

export class SkipSilenceEngine {
    public mediaEl: HTMLMediaElement;
    public plugin: SkipSilencePlugin;
    public settings: SkipSilenceSettings;
    
    private audioCtx: AudioContext | null = null;
    private sourceNode: MediaElementAudioSourceNode | null = null;
    private analyserNode: AnalyserNode | null = null;
    
    private animFrameId: number | null = null;
    private dataArray: Uint8Array = new Uint8Array(0);

    public enabled: boolean;
    public normalSpeed: number;
    public silenceSpeed: number;
    public threshold: number; // 0 - 100 %

    public currentVolume: number = 0; // 0 - 100 %
    public freqBands: number[] = new Array(16).fill(0);
    public isSilent: boolean = false;
    public totalTimeSavedSeconds: number = 0;

    private lastRealTime: number = 0;
    private lastVideoTime: number = 0;
    private silenceStartTime: number = 0;
    private savePositionTimeout: number | null = null;

    public onUpdate?: (
        currentVolume: number,
        isSilent: boolean,
        savedTimeSeconds: number,
        freqBands: number[]
    ) => void;

    constructor(mediaEl: HTMLMediaElement, plugin: SkipSilencePlugin) {
        this.mediaEl = mediaEl;
        this.plugin = plugin;
        this.settings = plugin.settings;

        this.enabled = this.settings.enabled;
        this.normalSpeed = this.settings.normalSpeed;
        this.silenceSpeed = this.settings.silenceSpeed;
        this.threshold = this.settings.threshold;

        this.initAudioContext();
        this.attachEventListeners();
        this.attachResumePositionListeners();
    }

    public getVideoKey(): string {
        return this.mediaEl.currentSrc || this.mediaEl.getAttribute('src') || '';
    }

    public getSavedPlaybackPosition(): number {
        const key = this.getVideoKey();
        if (!key || !this.plugin.settings.resumePositions) return 0;
        return this.plugin.settings.resumePositions[key] || 0;
    }

    public savePlaybackPosition() {
        const key = this.getVideoKey();
        if (!key) return;

        const currentTime = this.mediaEl.currentTime;
        const duration = this.mediaEl.duration;

        // Only save if watched at least 5s and not at the very end
        if (currentTime > 5 && (isNaN(duration) || currentTime < duration - 10)) {
            if (!this.plugin.settings.resumePositions) {
                this.plugin.settings.resumePositions = {};
            }
            this.plugin.settings.resumePositions[key] = Math.floor(currentTime);

            // Debounced save to disk
            if (this.savePositionTimeout) {
                window.clearTimeout(this.savePositionTimeout);
            }
            this.savePositionTimeout = window.setTimeout(() => {
                this.plugin.saveSettings();
            }, 3000) as unknown as number;
        } else if (duration && currentTime >= duration - 10) {
            // Clear if finished
            if (this.plugin.settings.resumePositions && this.plugin.settings.resumePositions[key]) {
                delete this.plugin.settings.resumePositions[key];
                this.plugin.saveSettings();
            }
        }
    }

    private attachResumePositionListeners() {
        this.mediaEl.addEventListener('timeupdate', () => {
            this.savePlaybackPosition();
        });
        this.mediaEl.addEventListener('pause', () => {
            this.savePlaybackPosition();
        });
        this.mediaEl.addEventListener('ended', () => {
            const key = this.getVideoKey();
            if (key && this.plugin.settings.resumePositions && this.plugin.settings.resumePositions[key]) {
                delete this.plugin.settings.resumePositions[key];
                this.plugin.saveSettings();
            }
        });
    }

    private initAudioContext() {
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioContextClass) return;

            this.audioCtx = new AudioContextClass();
            this.analyserNode = this.audioCtx.createAnalyser();
            this.analyserNode.fftSize = 512;
            this.analyserNode.smoothingTimeConstant = 0.2;

            this.dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);

            // Connect MediaElement to AudioContext
            this.sourceNode = this.audioCtx.createMediaElementSource(this.mediaEl);
            this.sourceNode.connect(this.analyserNode);
            this.analyserNode.connect(this.audioCtx.destination);
        } catch (e) {
            // Already connected or CORS restriction
            console.warn('SkipSilence: AudioContext init fallback/already connected.', e);
        }
    }

    private attachEventListeners() {
        this.mediaEl.addEventListener('play', () => {
            if (this.audioCtx && this.audioCtx.state === 'suspended') {
                this.audioCtx.resume();
            }
            this.startLoop();
        });

        this.mediaEl.addEventListener('pause', () => {
            this.stopLoop();
        });

        this.mediaEl.addEventListener('ended', () => {
            this.stopLoop();
        });
    }

    private startLoop() {
        if (this.animFrameId !== null) return;
        this.lastRealTime = performance.now();
        this.lastVideoTime = this.mediaEl.currentTime;

        const loop = () => {
            this.processAudioFrame();
            this.animFrameId = requestAnimationFrame(loop);
        };
        this.animFrameId = requestAnimationFrame(loop);
    }

    private stopLoop() {
        if (this.animFrameId !== null) {
            cancelAnimationFrame(this.animFrameId);
            this.animFrameId = null;
        }
    }

    private processAudioFrame() {
        const now = performance.now();
        const deltaRealSeconds = (now - this.lastRealTime) / 1000;
        this.lastRealTime = now;

        if (this.analyserNode && this.dataArray.length > 0) {
            this.analyserNode.getByteFrequencyData(this.dataArray);
            
            // Calculate pure linear RMS volume (0 - 100%)
            let sum = 0;
            for (let i = 0; i < this.dataArray.length; i++) {
                sum += this.dataArray[i] * this.dataArray[i];
            }
            const rms = Math.sqrt(sum / this.dataArray.length);
            this.currentVolume = Math.min(100, Math.round((rms / 255) * 100));

            // Frequency Slices (16 bands exactly)
            const bandsCount = 16;
            const chunkSize = Math.floor(this.dataArray.length / bandsCount);
            this.freqBands = [];
            for (let b = 0; b < bandsCount; b++) {
                let bandSum = 0;
                const start = b * chunkSize;
                for (let k = start; k < start + chunkSize; k++) {
                    bandSum += this.dataArray[k];
                }
                const avg = bandSum / chunkSize;
                this.freqBands.push(Math.min(100, Math.round((avg / 255) * 100)));
            }
        } else {
            this.currentVolume = 0;
            this.freqBands = new Array(16).fill(0);
        }

        // Detect Silence vs Voice Activity
        if (!this.enabled || this.mediaEl.paused || this.mediaEl.ended) {
            this.mediaEl.playbackRate = 1.0;
            this.isSilent = false;
        } else {
            if (this.currentVolume < this.threshold) {
                // SILENCE DETECTED -> Speed up!
                if (!this.isSilent) {
                    this.isSilent = true;
                    this.silenceStartTime = this.mediaEl.currentTime;
                }
                this.mediaEl.playbackRate = this.silenceSpeed;

                // Track accumulated saved time (Time that would have taken at 1.0x minus accelerated time)
                if (this.silenceSpeed > 1.0) {
                    const savedDelta = deltaRealSeconds * (this.silenceSpeed - 1.0);
                    this.totalTimeSavedSeconds += Math.max(0, savedDelta);
                }
            } else {
                // VOICE DETECTED -> Normal speed!
                this.isSilent = false;
                this.mediaEl.playbackRate = this.normalSpeed;
            }
        }

        if (this.onUpdate) {
            this.onUpdate(
                this.currentVolume,
                this.isSilent,
                this.totalTimeSavedSeconds,
                this.freqBands
            );
        }
    }

    public destroy() {
        this.stopLoop();
        if (this.audioCtx) {
            this.audioCtx.close();
            this.audioCtx = null;
        }
    }
}
