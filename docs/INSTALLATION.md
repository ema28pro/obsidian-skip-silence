# Guía de Instalación - Obsidian Skip Silence

Este documento describe los métodos disponibles para instalar el plugin en Obsidian.

---

## Opción 1: Instalación mediante Obsidian BRAT (Recomendado)

BRAT (Beta Reviewer Auto-update Tool) permite instalar y actualizar el plugin directamente desde su repositorio de GitHub.

### Método 1: Enlace directo de 1-Clic

1. Asegúrese de tener instalado y activado el plugin **BRAT** en Obsidian.
2. Haga clic en el enlace de protocolo Obsidian:  
   [Install via BRAT](obsidian://brat?plugin=https://github.com/ema28pro/obsidian-skip-silence)
3. Aparecerá automáticamente una ventana emergente en Obsidian. En dicha ventana, haga clic en el botón **Add plugin** y espere unos segundos a que finalice la instalación.

### Método 2: Paleta de Comandos de BRAT

1. En Obsidian, ir a **Ajustes > Plugins de la comunidad** y deshabilitar el **Modo restringido**.
2. Buscar e instalar el plugin **BRAT** desde la lista de plugins de la comunidad.
3. Activar el plugin **BRAT**.
4. Abrir la paleta de comandos (`Ctrl + P` o `Cmd + P`) y buscar:
   ```
   BRAT: Add a beta plugin for testing
   ```
5. En el campo de texto, ingresar la URL del repositorio de GitHub:
   ```
   https://github.com/ema28pro/obsidian-skip-silence
   ```
6. Pulsar en **Add Plugin**. BRAT descargará los archivos y activará la última versión automáticamente.

---

## Opción 2: Instalación Manual

1. Descargar `main.js`, `styles.css` y `manifest.json` de la [última versión](https://github.com/ema28pro/obsidian-skip-silence/releases/latest).
2. Abrir la carpeta del vault de Obsidian y navegar hasta la ruta de plugins:
   ```
   .obsidian/plugins/skip-silence/
   ```
   *(Si la carpeta `skip-silence` no existe, crearla manualmente).*
3. Copiar `main.js`, `styles.css` y `manifest.json` dentro de dicha carpeta.
4. En Obsidian, ir a **Ajustes > Plugins de la comunidad** y pulsar el botón **Recargar**.
5. Activar el conmutador de **Skip Silence**.
