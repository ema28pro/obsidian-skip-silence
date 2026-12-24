import { getLanguage } from 'obsidian';

const en = {
    normalSpeed: 'Playback speed',
    normalSpeedHelp: 'Speed used while someone is speaking.',
    silenceSpeed: 'Silence speed',
    silenceSpeedHelp: 'Speed used while the audio stays below the threshold.',
    threshold: 'Volume threshold',
    thresholdHelp: 'Anything quieter than this counts as silence.',
    audioLevel: 'Audio level',
    blink: 'Blink on voice',
    blinkHelp: 'The status dot lights up only while voice is detected.',
    vuMeter: 'VU meter',
    meterMode: 'Audio level display',
    meterModeHelp: 'Show the level as a bar or as a 16-band spectrum.',
    bar: 'Bar',
    defaultsNote: 'These are the defaults for newly opened media. You can also adjust each player from its own panel.',
    enabled: 'On',
    disabled: 'Off',
    toggleHint: 'Turn silence skipping on or off',
    options: 'Options',
    close: 'Close',
    help: 'Show help',
    saved: '{time} saved',
    resumeFrom: 'Resume from {time}?',
    resume: 'Resume',
    dismiss: 'Dismiss',
};

const es: typeof en = {
    normalSpeed: 'Velocidad de reproducción',
    normalSpeedHelp: 'Velocidad mientras alguien habla.',
    silenceSpeed: 'Velocidad de silencio',
    silenceSpeedHelp: 'Velocidad mientras el audio esté por debajo del umbral.',
    threshold: 'Umbral de volumen',
    thresholdHelp: 'Todo lo que suene más bajo que esto cuenta como silencio.',
    audioLevel: 'Nivel de audio',
    blink: 'Parpadeo con la voz',
    blinkHelp: 'El punto de estado se enciende solo mientras se detecta voz.',
    vuMeter: 'Vúmetro',
    meterMode: 'Visualización del nivel de audio',
    meterModeHelp: 'Muestra el nivel como una barra o como un espectro de 16 bandas.',
    bar: 'Barra',
    defaultsNote: 'Son los valores iniciales de los archivos que abras. También puedes ajustar cada reproductor desde su panel.',
    enabled: 'Activado',
    disabled: 'Desactivado',
    toggleHint: 'Activar o desactivar el salto de silencios',
    options: 'Ajustes',
    close: 'Cerrar',
    help: 'Mostrar ayuda',
    saved: '{time} ahorrados',
    resumeFrom: '¿Continuar desde {time}?',
    resume: 'Continuar',
    dismiss: 'Cerrar aviso',
};

export function t(key: keyof typeof en): string {
    return (getLanguage().startsWith('es') ? es : en)[key];
}
