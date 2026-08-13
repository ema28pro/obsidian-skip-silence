# Obsidian Skip Silence

![Obsidian Version](https://img.shields.io/badge/Obsidian-v1.0.0-7b68ee.svg)
![Format Support](https://img.shields.io/badge/Supported%20Format-Local%20MP4-e5c876.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

Plugin para Obsidian que detecta silencios en la reproducción de vídeos y acelera automáticamente esas partes, volviendo a la velocidad normal cuando detecta voz.

**Importante**: Funciona exclusivamente con archivos de vídeo MP4 locales almacenados en el vault de Obsidian.

## Capturas de Pantalla

| Reanudación de Vídeo | Reproducción Activa | Panel de Ajustes |
| :---: | :---: | :---: |
| ![Aviso Flotante para Reanudar Vídeo](img/img1.png) | ![Reproducción de Vídeo e Indicador Activo](img/img2.png) | ![Panel de Ajustes Desplegado](img/img3.png) |

## Características

- **Aceleración dinámica**: Incrementa la velocidad durante silencios (hasta 10x) y restablece la velocidad normal (0.5x - 3.0x) al detectar habla.
- **Ecualizador VU Meter**: Analizador de espectro de 16 bandas (80px de alto) con indicador horizontal de umbral.
- **Reanudación de progreso**: Guarda el segundo actual del vídeo y muestra un aviso emergente con botones independientes (`Continuar` y `✕`).
- **Contador de tiempo ahorrado**: Muestra el tiempo acumulado ahorrado en la sesión.
- **Indicador de estado**: Punto luminoso que indica la presencia de audio por encima del umbral.

## Instalación

[![Install via BRAT](https://img.shields.io/badge/BRAT-Install%20via%20BRAT-7b68ee?style=for-the-badge&logo=obsidian)](obsidian://brat?plugin=https://github.com/ema28pro/obsidian-skip-silence)

1. Asegúrate de tener instalado y activado el plugin **BRAT** en Obsidian.
2. Haz clic en el enlace [Install via BRAT](obsidian://brat?plugin=https://github.com/ema28pro/obsidian-skip-silence).
3. Aparecerá una ventana emergente en Obsidian. Haz clic en **Add plugin** y espera unos segundos a que finalice la instalación.

Para instrucciones avanzadas o instalación manual, consulte la [Guía de Instalación Detallada](docs/INSTALLATION.md).

## Documentación

Consulte la carpeta `docs/` para detalles técnicos adicionales:
- [Guía de Instalación Detallada](docs/INSTALLATION.md)
- [Arquitectura Técnica](docs/ARCHITECTURE.md)
- [Guía de Uso y Configuración](docs/USAGE.md)

Basado en la extensión de navegador [Skip Silence (v5.2)](https://github.com/vantezzen/skip-silence/) desarrollada por [vantezzen](https://github.com/vantezzen).

## Licencia

Licencia MIT.
