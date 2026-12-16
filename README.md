# Ritmo

**Hábitos a tu manera.** Un rastreador de hábitos web con estética liquid glass, estadísticas útiles y almacenamiento local. No necesita cuenta ni servidor para registrar tus hábitos; una vez cargado en el navegador, la app se conserva para usarla sin conexión.

## Empezar

Abre `index.html` en el navegador. Para instalarla como aplicación y habilitar el modo sin conexión en el navegador, publícala en un sitio HTTPS, como GitHub Pages. El service worker almacena la interfaz; tus registros viven en el almacenamiento local de ese navegador y dispositivo.

## Qué incluye

- Hábitos diarios, de lunes a viernes, o con objetivo flexible de tres veces por semana.
- Registro con un toque, rachas por hábito y contador del día.
- Estadísticas a 7 y 30 días, gráfico semanal, mapa de actividad de 12 semanas y racha actual.
- Importación de una copia de seguridad JSON y exportación JSON o CSV, sin servicios externos.
- Tema claro/oscuro, instalación como PWA, interfaz adaptable a móvil y escritorio.
- Mensajes amables: un día sin registrar no elimina el historial ni reinicia los logros.

## Privacidad y uso sin conexión

Los datos se guardan en `localStorage` en el dispositivo actual. No se envían a ningún servidor. Sincronización entre dispositivos no está incluida; exporta una copia de seguridad para trasladar tus datos manualmente. El uso sin conexión en una PWA requiere abrir la versión publicada al menos una vez con conexión y que el navegador permita service workers.

## Diferenciación explorada

La revisión de producto encontró tres patrones asentados: Streaks centra las rachas, tareas y estadísticas; Habitica convierte tareas en progreso de juego y retos sociales; Loop ofrece privacidad local, visualizaciones y exportación. Ritmo reúne el registro local y las estadísticas con una presentación liquid glass en español, respaldo sencillo y un tono que invita a retomar el hábito.

Fuentes consultadas el 15 de diciembre de 2026:

- [Streaks — funciones y estadísticas](https://streaks.app/)
- [Habitica — funciones](https://habitica.com/static/features)
- [Loop Habit Tracker — repositorio y detalles](https://github.com/iSoron/uhabits)
- [Loop Habit Tracker — ficha de F-Droid](https://f-droid.org/packages/org.isoron.uhabits/)

## Licencia

MIT. Consulta [LICENSE](LICENSE).

