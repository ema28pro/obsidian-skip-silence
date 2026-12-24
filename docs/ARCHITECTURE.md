# Arquitectura Técnica - Skip Silence

Este documento describe la arquitectura interna del plugin `skip-silence`, el procesamiento de señales de audio con Web Audio API y el ciclo de vida de los componentes UI.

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
Al darle a reproducir, el audio pasa por un `MediaElementAudioSourceNode` que va a la salida y a un `AnalyserNode`.

Hay dos restricciones de Chromium que condicionan el diseño:

- **CORS:** Obsidian sirve los archivos de la bóveda desde `app://<id>`, un origen distinto al de la aplicación (`app://obsidian.md`). En las versiones recientes, el analizador recibe silencio si el archivo no se cargó con `crossOrigin = 'anonymous'`. Cambiar el atributo no basta: también hay que llamar a `load()`.
- **Un solo nodo por elemento:** un reproductor no se puede desconectar de Web Audio ni conectar dos veces. El grafo se guarda en el propio elemento, para que siga sonando si se desactiva el plugin y se reutilice al activarlo.

### 2.2 Cálculo de Volumen RMS y Bandas de Frecuencia
Cada 40 ms se captura el búfer de frecuencia en un array de bytes (`Uint8Array` de 256 muestras):

1. **Volumen RMS (Root Mean Square)**:
   $$\text{RMS} = \sqrt{\frac{1}{N} \sum_{i=0}^{N-1} x_i^2}$$
   El valor se normaliza de 0 a 100% para compararlo contra el umbral configurado por el usuario.

2. **División en 16 Bandas de Frecuencia**:
   Las 256 muestras de espectro se dividen en 16 grupos iguales (`256 / 16 = 16` muestras por banda). Se calcula la media de cada bloque y se pasa a la interfaz gráfica.

### 2.3 Lógica de Aceleración (`playbackRate`)
- **Silencio (`Volumen < Umbral`)**: `playbackRate = silenceSpeed` (hasta 10.0x). El tiempo ahorrado es lo que habría durado ese tramo a velocidad normal menos lo que duró.
- **Voz (`Volumen >= Umbral`)**: `playbackRate = normalSpeed` (0.5x - 3.0x).

---

## 3. Interfaz de Usuario (`VideoOverlayUI.ts`)

- **Inyección en el DOM**: El contenedor del panel se inserta como elemento hermano inmediatamente posterior al reproductor `<video>`.
- **Modo VU Meter**: Renderiza 16 elementos `div` en Flexbox dentro de un contenedor de 80px de alto. La altura de cada barra se actualiza dinámicamente de 0% a 100%. La línea marcadora de umbral cambia a posición horizontal (`bottom: threshold%`).
- **Persistencia de Posición**: La posición se guarda en `data.json` según la ruta del archivo en la bóveda, como mucho una vez cada 3 segundos. Al volver a cargar el vídeo, se muestra la ventana emergente para continuar.
- **Ciclo de vida**: `main.ts` observa el DOM con un `MutationObserver` para añadir el panel a los reproductores nuevos y liberar los que desaparecen.
