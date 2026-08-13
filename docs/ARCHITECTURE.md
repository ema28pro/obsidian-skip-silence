# Arquitectura Técnica - Obsidian Skip Silence

Este documento describe la arquitectura interna del plugin `obsidian-skip-silence`, el procesamiento de señales de audio con Web Audio API y el ciclo de vida de los componentes UI.

---

## 1. Diagrama de Componentes

```
+-------------------------------------------------------------+
|                     Obsidian Plugin                         |
|                   (SkipSilencePlugin)                       |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|                     SkipSilenceEngine                       |
|  - Web AudioContext & AnalyserNode (FFT size 512)           |
|  - Cálculo de RMS & 16 Frecuencias                          |
|  - Control de playbackRate (Velocidad Normal / Silencio)    |
|  - Persistencia de posición de reproducción                 |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|                      VideoOverlayUI                         |
|  - Inyección DOM debajo del HTMLMediaElement                |
|  - Panel de control y switches pill                         |
|  - Ecualizador Flexbox 16 columnas (80px)                   |
|  - Popup flotante emergente de reanudación                  |
+-------------------------------------------------------------+
```

---

## 2. Motor de Audio (`SkipSilenceEngine.ts`)

### 2.1 Conexión Web Audio API
El motor intercepta la reproducción del elemento `<video>` mediante `AudioContext` y `MediaElementAudioSourceNode`:

```typescript
this.audioCtx = new AudioContext();
this.analyserNode = this.audioCtx.createAnalyser();
this.analyserNode.fftSize = 512;
this.analyserNode.smoothingTimeConstant = 0.2;

this.sourceNode = this.audioCtx.createMediaElementSource(this.mediaEl);
this.sourceNode.connect(this.analyserNode);
this.analyserNode.connect(this.audioCtx.destination);
```

### 2.2 Cálculo de Volumen RMS y Bandas de Frecuencia
En cada frame de animación (`requestAnimationFrame`), se captura el búfer de frecuencia en un array de bytes (`Uint8Array` de 256 muestras):

1. **Volumen RMS (Root Mean Square)**:
   $$\text{RMS} = \sqrt{\frac{1}{N} \sum_{i=0}^{N-1} x_i^2}$$
   El valor se normaliza de 0 a 100% para compararlo contra el umbral configurado por el usuario.

2. **División en 16 Bandas de Frecuencia**:
   Las 256 muestras de espectro se dividen en 16 grupos iguales (`256 / 16 = 16` muestras por banda). Se calcula la media de cada bloque y se pasa a la interfaz gráfica.

### 2.3 Lógica de Aceleración (`playbackRate`)
- **Silencio (`Volumen < Umbral`)**: `playbackRate = silenceSpeed` (hasta 10.0x). Se acumula el tiempo ahorrado basado en la diferencia de tiempo real transcurrido.
- **Voz (`Volumen >= Umbral`)**: `playbackRate = normalSpeed` (0.5x - 3.0x).

---

## 3. Interfaz de Usuario (`VideoOverlayUI.ts`)

- **Inyección en el DOM**: El contenedor del panel se inserta como elemento hermano inmediatamente posterior al reproductor `<video>`.
- **Modo VU Meter**: Renderiza 16 elementos `div` en Flexbox dentro de un contenedor de 80px de alto. La altura de cada barra se actualiza dinámicamente de 0% a 100%. La línea marcadora de umbral cambia a posición horizontal (`bottom: threshold%`).
- **Persistencia de Posición**: Al cambiar la posición de reproducción (`timeupdate`), se guarda la marca de tiempo en `data.json` con debouncing de 3 segundos. Al volver a cargar el vídeo, se muestra la ventana emergente flotante para continuar.
