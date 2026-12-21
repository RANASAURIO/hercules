<p align="center">
  <img src="docs/img/logo.png" alt="Logo de Hércules: una H blanca dentro de una corona de laurel" width="160">
</p>

<h1 align="center">Hércules</h1>

**Registro de entrenamiento de gym, libre y sin anuncios.** Planea tus rutinas, registra cada serie, mira tu progreso y aprende cada ejercicio con una animación. Todo en español y sin crear cuentas: tus datos son tuyos.

Funciona como app de Android y como app web instalable, también sin conexión.

## Qué puedes hacer

- **Rutinas:** arma las tuyas o parte de una plantilla, asígnales días de la semana y define series, repeticiones y descanso.
- **Entreno en curso:** marca series con peso y repeticiones, usa el cronómetro de descanso con sonido y vibración, y la calculadora de discos.
- **146 ejercicios** con animación, los músculos que trabajan, 3 pasos y un consejo. También puedes crear los tuyos.
- **Progreso:** récords personales, 1RM estimado, volumen y gráficas por ejercicio.
- **Mapa muscular:** qué músculos trabaja tu plan semanal y qué entrenaste en los últimos 7 días.
- **Peso corporal:** registro con gráfica y meta.
- **Copias de seguridad:** guarda una copia en Google Drive y recupérala en otro teléfono. Exporta tus series a CSV para Excel o Google Sheets.
- Tema claro y oscuro, kilos o libras.

## Privacidad

Hércules no tiene servidores, no pide cuentas, no muestra anuncios y no rastrea nada. Tus entrenos se guardan solo en tu teléfono o navegador. La única conexión a internet es para descargar las fuentes tipográficas; sin conexión, la app usa las del sistema.

Como los datos están solo en tu dispositivo, haz una copia en Google Drive de vez en cuando (Ajustes → Copia en Google Drive). La app te lo recuerda.

## Instalar

- **Android (7.0 o más nuevo):**
  1. Entra a la [última versión](../../releases/latest) y, en *Assets*, toca `Hercules-X.Y.apk` para descargarlo.
  2. Ábrelo en tu teléfono. Android te pedirá permitir la instalación desde esa fuente.
  3. Para actualizar, instala el APK nuevo encima: tus datos se conservan. Si Android ofrece desinstalar, no aceptes, porque desinstalar borra los datos.

  Las versiones anteriores y lo que cambió en cada una están en [*Releases*](../../releases) y en el [registro de cambios](CHANGELOG.md).
- **Web (Android, iPhone o computador):** abre **https://ranasaurio.github.io/hercules/** y elige "Instalar app" o "Añadir a pantalla de inicio".

## Arquitectura

Hércules es una aplicación de una sola página (SPA) hecha con HTML, CSS y JavaScript, sin frameworks ni servidor. El mismo archivo corre en el navegador como app web instalable (PWA) y dentro de la app de Android, en un WebView.

<p align="center">
  <img src="docs/img/arquitectura.png" alt="Diagrama de arquitectura por capas: plataforma (PWA o WebView de Android), interfaz (render, eventos, pantallas y gráficos), lógica y estado (estado S, estadísticas y catálogo), base de datos local en localStorage (hierro.v1 y hierro.active) y archivos de copia; a la derecha, el código nativo de Android (MainActivity, Client, Chrome, Bridge, Op y Rem) conectado a la interfaz por window.HierroAndroid." width="100%">
</p>

| Capa | Archivos | Qué hace |
|---|---|---|
| **Interfaz** | `ui.js`, `main.js`, `views.js`, `workout.js`, `settings.js`, `charts.js`, `body.js`, `demo.js` | Dibuja cada pantalla como HTML a partir del estado. Los toques llegan por delegación de eventos (`data-a` → `A.nombre()`). |
| **Lógica y estado** | `core.js`, `data.js` | Guarda el estado `S` en memoria, lo cambia solo con `put()` y `remove()`, calcula récords y estadísticas, y revisa las copias importadas. |
| **Base de datos local** | `localStorage` | `hierro.v1` guarda todo como JSON; `hierro.active`, el entreno en curso. No hay base de datos remota. |
| **Nativo Android** | `android/smali/` | WebView, puente `HierroAndroid` (guardar archivos, recordatorios, pantalla encendida, barras) y alarmas con notificaciones. |

### Modelo de datos

<p align="center">
  <img src="docs/img/datos.png" alt="Modelo de datos: tablas Rutina (rt), Ejercicio propio (ex), Entreno (wo), Peso corporal (bw), Ajustes (settings) y el catálogo fijo de data.js. Entreno.rid apunta a Rutina.id; los items de Rutina y de Entreno apuntan a un ejercicio propio o del catálogo." width="100%">
</p>

### Construcción

El mismo código se convierte en la app web y en el APK:

<p align="center">
  <img src="docs/img/construccion.png" alt="Diagrama: el código fuente pasa por build.py, que genera la app web (publicada en GitHub Pages) y, con build_apk.py, el APK que se publica en Releases." width="100%">
</p>

Los detalles están en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). Los diagramas se editan en `docs/diagramas/` y se convierten en imagen con `node ../docs/diagramas/capturar.js` desde la carpeta `tests/`.

## Construir desde el código

Necesitas Python 3.10+ con Pillow. Para el APK, también Java JDK 17+.

```
pip install pillow
python build.py                                    # genera la app web en pwa/
python -m http.server 8765 --directory pwa         # ábrela en http://localhost:8765
```

El APK, las pruebas y tu propia llave de firma están explicados en [CONTRIBUTING.md](CONTRIBUTING.md). Cómo está hecho el código, en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Inspiración

Hércules está inspirada en [openGym](https://github.com/DuarteSantos8/openGym), de DuarteSantos8, una app libre para planear rutinas, registrar entrenos y ver qué músculos trabajas. Gracias a su autor y a su comunidad por demostrar que una buena app de gym puede ser libre.

## Contribuir

Hércules es un proyecto personal de [RANASAURIO](https://github.com/RANASAURIO), libre y sin fines de lucro, abierto a quien quiera usarlo o mejorarlo. Reporta errores, propón ideas o envía cambios: lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Para fallas de seguridad, sigue [SECURITY.md](SECURITY.md).

## Licencia

Copyright © 2026 RANASAURIO.

Hércules es software libre: puedes usarlo, estudiarlo, modificarlo y compartirlo bajo los términos de la [Licencia Pública General de GNU, versión 3](LICENSE) (GPL-3.0). Si distribuyes una versión modificada, debes publicar también su código bajo la misma licencia.

Las fuentes Barlow, Barlow Condensed y Cinzel se cargan de Google Fonts y tienen su propia licencia (SIL Open Font License).
