# Skip Silence

[English](README.md)

Acelera los silencios de las clases, reuniones y otras grabaciones que guardas en tu bóveda de [Obsidian](https://obsidian.md). La velocidad vuelve a la normal en cuanto alguien habla.

![Una clase dentro de una nota: los silencios se aceleran y sube el tiempo ahorrado](img/demo.gif)

## Funciones

- **Salta los tiempos muertos:** reproduce el silencio hasta a 10x y la voz a la velocidad que elijas.
- **Funciona donde está tu archivo:** dentro de una nota o en su propia pestaña, en video o audio.
- **Continúa donde quedaste:** ofrece seguir desde la última posición de cada archivo.
- **Muestra el tiempo ahorrado** mientras ves la grabación.
- **Se ajusta a la vista:** un medidor muestra qué cuenta como silencio, para fijar el umbral de cada grabación.
- **Privado:** todo ocurre en tu computador. El plugin no hace peticiones a internet.

La interfaz sale en español si usas Obsidian en español, y en inglés en los demás casos.

## Instalación

Necesita Obsidian 1.8.7 o posterior, en escritorio.

**Con BRAT:** instala el plugin [BRAT](https://github.com/TfTHacker/obsidian42-brat), ejecuta **Add a beta plugin for testing** en la paleta de comandos y escribe `ema28pro/obsidian-skip-silence`.

**A mano:** descarga `main.js`, `manifest.json` y `styles.css` de la [última versión](https://github.com/ema28pro/obsidian-skip-silence/releases/latest) en `<tu bóveda>/.obsidian/plugins/skip-silence/` y activa **Skip Silence** en **Ajustes → Plugins de la comunidad**.

Si usabas una copia anterior a la 1.0.0, desactívala y borra su carpeta antigua, `obsidian-skip-silence`.

## Uso

1. Abre una nota con una grabación, por ejemplo `![[clase.mp4]]`, y dale a reproducir. El panel aparece debajo.
2. Si acelera la voz, baja el **Umbral de volumen**. Si el ruido de fondo impide acelerar los silencios, súbelo.
3. Los valores iniciales de todos los archivos están en **Ajustes → Skip Silence**.

Más detalles: [uso](docs/USAGE.md) · [instalación](docs/INSTALLATION.md) · [arquitectura](docs/ARCHITECTURE.md)

## Ten en cuenta

- Probado con MP4, WebM y MP3. Otros formatos funcionan si Obsidian puede reproducirlos.
- Solo sirve para archivos de tu bóveda, no para videos web incrustados como los de YouTube.
- La música fuerte o el ruido constante no son silencio: esas partes van a velocidad normal.

Inspirado en la extensión de navegador [Skip Silence](https://github.com/vantezzen/skip-silence/) de [vantezzen](https://github.com/vantezzen).

[MIT](LICENSE)
