import { App, FileSystemAdapter } from 'obsidian';

/** Local vault files are served from app://; web embeds are left alone. */
export function isLocalMedia(mediaEl: HTMLMediaElement): boolean {
    return getSource(mediaEl).startsWith('app://');
}

export function getSource(mediaEl: HTMLMediaElement): string {
    return mediaEl.currentSrc || mediaEl.src || mediaEl.querySelector('source')?.src || '';
}

/**
 * Vault-relative path of the file being played. The resource URL itself is not a
 * stable key: it includes the modification time and a per-vault host.
 */
export function getMediaKey(app: App, mediaEl: HTMLMediaElement): string {
    let path: string;
    try {
        path = decodeURIComponent(new URL(getSource(mediaEl)).pathname);
    } catch {
        return '';
    }
    const adapter = app.vault.adapter;
    if (!(adapter instanceof FileSystemAdapter)) return path;

    // Windows: pathname is "/C:/vault/a.mp4" and the base path "C:\vault"
    const base = adapter.getBasePath().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    const file = path.replace(/^\/+/, '');
    return file.startsWith(base + '/') ? file.slice(base.length + 1) : file;
}
