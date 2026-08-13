# Guía de Uso y Configuración - Obsidian Skip Silence

Esta guía explica el funcionamiento de los controles de la interfaz y la calibración adecuada para vídeos con diferentes niveles de audio.

---

## 1. Opciones del Panel

| Control | Rango | Descripción |
| :--- | :--- | :--- |
| **Velocidad de Reproducción** | `0.5x` - `3.0x` | Velocidad a la que se reproduce el vídeo cuando se detecta habla o voz humana. |
| **Velocidad de Silencio** | `1.0x` - `10.0x` | Velocidad acelerada que se aplica cuando el nivel de audio cae por debajo del umbral. |
| **Umbral de Volumen** | `0%` - `100%` | Límite de sensibilidad. Todo audio por debajo de este porcentaje se considera silencio. |
| **Nivel de Audio / VU Meter** | `Barra` / `VU Meter` | Visualizador en tiempo real. En modo VU Meter muestra 16 columnas con línea de umbral horizontal. |
| **Parpadeo** | `On` / `Off` | Conmutador para activar o desactivar la animación del punto indicador de voz. |
| **VU Meter Switch** | `On` / `Off` | Conmutador para cambiar entre la barra de nivel horizontal y el espectro de 16 bandas (80px). |

---

## 2. Calibración del Umbral de Volumen

Para lograr un recorte preciso de los silencios:

1. Inicie la reproducción del vídeo.
2. Despliegue el panel pulsando en **Ajustes**.
3. Observe las barras del espectro **VU Meter** mientras la persona habla.
4. Ajuste el deslizador de **Umbral de Volumen** para situar la línea blanca justo por debajo del nivel promedio de la voz y por encima del ruido de fondo o estática del micrófono.

---

## 3. Reanudación de Vídeo

- Cuando un vídeo supera los 5 segundos de reproducción, el plugin guarda automáticamente la posición en la configuración local (`data.json`).
- Al reabrir la nota o recargar la vista, aparecerá una ventana emergente flotante sobre el vídeo (`¿Continuar desde mm:ss?`).
- Haga clic en **Continuar** para saltar al segundo guardado o en **✕** para descartar el aviso.
