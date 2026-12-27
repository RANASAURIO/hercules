# Registro de cambios

Los cambios importantes de cada versión. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [1.4] - sin publicar

### Cambiado
- Las series de calentamiento (C) ahora se llaman de aproximación (A). Siguen sin contar para récords ni volumen.
- La calculadora de discos usa por defecto solo discos de 20, 10, 5 y 2,5 kg. En la calculadora puedes elegir qué discos hay en tu gym (también 25, 15, 1,25 y 0,5 kg, o los de libras). Todos los discos del dibujo muestran su peso, también los de 5, 2,5 y 1,25 kg.

### Arreglado
- En la calculadora, el disco de 1,25 kg aparecía como "1,3" en el texto "Por lado".
- Al cambiar entre series simples y detalladas en una rutina se borraban los datos del otro modo.
- "Borrar todos mis datos" ahora los quita de verdad del dispositivo; antes quedaban guardados, solo ocultos. "Importar → Reemplazar todo" tampoco deja restos de lo anterior.
- Al terminar un entreno, se guarda en el historial antes de cerrar el entreno en curso: si la app se cierra justo en ese momento, ya no se pierde.
- Si el teléfono se queda sin espacio y no se pueden guardar los datos, la app lo avisa. Un entreno que no se pudo guardar sigue abierto para intentarlo otra vez.
- App de Android: ahora usa el tamaño de letra que elegiste en Android, hasta 130 %. Antes siempre usaba el tamaño normal.
- App web instalada: después de cerrar una ventana con la ✕ o de cambiar de pestaña, el botón atrás a veces no hacía nada o te sacaba de la app. Ahora cierra lo que está encima, un paso a la vez, y desde otra pestaña vuelve a Inicio, igual que en la app de Android.
- App web instalada: al actualizarse recibe también los íconos y el manifest nuevos, y ya no guarda una fuente o una página que llegó con error.

### Seguridad
- App de Android: el respaldo automático de Android está desactivado, así que tus datos ya no se suben a tu cuenta de Google. Para pasar tus datos a otro teléfono, usa la copia de Ajustes (Google Drive o un archivo).

### Añadido
- Recordatorios de entreno (app de Android): los días que tengas una rutina asignada, una notificación te dice qué toca, a la hora que elijas (por defecto 5:00 p. m.). Funcionan con la app cerrada y después de reiniciar el teléfono, y no avisan si ese día ya registraste el entreno.
- Tipos de serie: aproximación (A), top set (T) y back-off (B). Toca el número de una serie para cambiar su tipo; el historial, el detalle del ejercicio y el CSV muestran el tipo de cada serie. La columna "Anterior" compara cada top set con tu top set anterior.
- Series detalladas en el editor de rutina: una lista de filas, cada una con su tipo (efectiva, aproximación, top set o back-off), series, repeticiones, peso y descanso. Puedes añadir, mover y quitar filas, así que cada aproximación puede tener su propio peso. Al empezar el entreno, cada serie sale clasificada con su peso y sus reps sugeridos, y el temporizador usa el descanso de su tipo. Puedes cambiar entre series simples y detalladas sin perder los datos de ninguno de los dos modos.
- Plantilla "Entrenador Personal - Desarrollador": 5 rutinas (empujes, tracciones, pierna y un viernes con dos partes) con aproximaciones, top set y back-off, cada serie con su peso y sus repeticiones.
- Ejercicio nuevo: remo para espalda alta en polea, con animación, músculos, pasos y consejo.
- Reconocimiento a [openGym](https://github.com/DuarteSantos8/openGym), la app libre que inspiró Hércules.

## [1.3] - 2026-11-02

### Añadido
- Cuatro ejercicios de antebrazo en polea, con animación, músculos, pasos y consejo: curl de muñeca, curl de muñeca inverso, curl inverso y curl de muñeca por detrás.
- Copia en Google Drive desde Ajustes, con instrucciones paso a paso.
- Aviso en Inicio cuando la última copia de seguridad tiene más de 14 días.
- Ajustes muestra la fecha de la última copia y la versión de la app.

### Seguridad
- Política de contenido (CSP): la página solo ejecuta su propio script y solo se conecta a Google Fonts.
- La importación de copias revisa cada registro: descarta claves peligrosas, ids inválidos y valores fuera de rango, y limita el archivo a 20 MB.
- El CSV exportado ya no deja que Excel o Sheets ejecuten fórmulas escondidas.
- Android: el WebView solo navega dentro de la app, sin acceso a archivos ni ubicación y sin tráfico sin cifrar; el puente solo guarda archivos `.json` y `.csv`.
- La contraseña de la llave de firma salió del código.

## [1.2]

- Versión anterior a la publicación como proyecto abierto: rutinas, entreno en curso, 142 ejercicios animados, progreso y récords, mapa muscular, peso corporal, copias JSON y CSV.
