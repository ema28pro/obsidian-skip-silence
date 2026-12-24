# Skip Silence

[Español](README.es.md)

Speed through the silent parts of lectures, meetings and other recordings stored in your [Obsidian](https://obsidian.md) vault. Playback returns to normal as soon as someone speaks.

![A lecture playing in a note: silent parts are sped up and the time saved goes up](img/demo.gif)

## Features

- **Skips the dead air:** plays silence at up to 10x and speech at the speed you choose.
- **Works where your media is:** embedded in a note or opened in its own tab, video or audio.
- **Resumes where you left off:** offers to continue from your last position in each file.
- **Shows the time saved** while you watch.
- **Adjustable by eye:** a level meter shows what counts as silence, so you can set the threshold for each recording.
- **Private:** everything runs on your computer. The plugin makes no network requests.

![The options panel, with speeds, volume threshold and the audio level meter](img/panel.png)

## Install

Requires Obsidian 1.8.7 or later on desktop.

**With BRAT:** install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin, run **Add a beta plugin for testing** from the command palette and enter `ema28pro/obsidian-skip-silence`.

**By hand:** download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/ema28pro/obsidian-skip-silence/releases/latest) into `<your vault>/.obsidian/plugins/skip-silence/`, then turn on **Skip Silence** in **Settings → Community plugins**.

If you used a copy from before version 1.0.0, turn it off and delete its old `obsidian-skip-silence` folder.

## Use

1. Open a note with an embedded recording, such as `![[lecture.mp4]]`, and press play. A panel appears below the player.
2. If speech is being sped up, lower the **Volume threshold**. If background noise keeps silence at normal speed, raise it.
3. Set the starting values for every file in **Settings → Skip Silence**.

## Good to know

- Tested with MP4, WebM and MP3. Other formats work if Obsidian can play them.
- Only files in your vault are supported, not embedded web videos such as YouTube.
- Loud music or constant noise is not silence, so those parts play at normal speed.

## Development

```bash
npm install
npm run build
```

Inspired by the [Skip Silence](https://github.com/vantezzen/skip-silence/) browser extension by [vantezzen](https://github.com/vantezzen).

[MIT](LICENSE)
