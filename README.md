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

## Cómo funciona por dentro

Hércules es una sola página web (HTML, CSS y JavaScript, sin frameworks) que corre igual en el navegador y dentro de la app de Android. No hay servidor: todo pasa en tu teléfono.

```mermaid
flowchart LR
    U(["Tú"]) -->|tocas y escribes| UI["Pantallas<br/>views.js · workout.js · settings.js"]
    UI -->|"guardar, borrar"| S["Datos de la app<br/>core.js"]
    S <-->|"se guarda solo"| LS[("Memoria del teléfono<br/>localStorage")]
    S --> E["Estadísticas y récords<br/>1RM, volumen, rachas"]
    E --> UI
    S -->|"exportar .json o .csv"| F["Copia de seguridad<br/>Google Drive o un archivo"]
    F -->|"importar y revisar"| S

    subgraph AND ["Solo en la app de Android"]
        B["Puente con Android<br/>HierroAndroid"]
        G["Guardar como<br/>Drive, Descargas"]
        R["Recordatorios<br/>alarma y notificación"]
        P["Pantalla encendida<br/>y colores de las barras"]
    end
    UI -->|"usa funciones del teléfono"| B
    B --> G
    B --> R
    B --> P
```

- **Pantallas:** cada sección (Inicio, Rutinas, Historial, Progreso, Peso, Ajustes y el entreno en curso) se dibuja a partir de los datos.
- **Datos:** rutinas, entrenos, ejercicios propios y peso corporal viven en la memoria del navegador o del WebView. Cada cambio se guarda al instante.
- **Copias:** al importar, la app revisa cada registro antes de aceptarlo, para que un archivo dañado no rompa nada.
- **Android:** la app nativa es un WebView pequeño que carga la misma página. Añade lo que el navegador no da: guardar archivos en Drive, recordatorios con la app cerrada y mantener la pantalla encendida.

Así se arman las dos versiones a partir del mismo código:

```mermaid
flowchart LR
    SRC["Código fuente<br/>src/*.js y style.css"] --> BP["build.py<br/>une todo en un solo index.html<br/>y agrega la política de seguridad"]
    BP --> WEB["App web pwa/<br/>funciona sin conexión"]
    WEB --> GP["GitHub Pages"]
    BP --> AS["android/assets/index.html"]
    AS --> BA["tools/build_apk.py<br/>apktool y firma"]
    BA --> APK["Hercules-X.Y.apk<br/>Releases"]
```

Los detalles están en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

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
