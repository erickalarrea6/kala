# KALA · Evaluación Funcional Digital

Sitio web de KALA: reemplaza el flujo manual de evaluación funcional con
una web app donde el atleta completa el cuestionario clínico-biomecánico,
se toma las 4 fotos estándar (con detección de pose automática en el
propio navegador) y el sistema genera el Informe de Evaluación Funcional
KALA usando el prompt maestro institucional y la API de Claude.

## Cómo funciona (resumen)

1. **Frontend** (`/public`): formulario dinámico del cuestionario +
   captura de fotos con la cámara del dispositivo. La detección de pose
   (MediaPipe) corre 100% en el navegador del paciente — ninguna imagen
   ni video sale del dispositivo hasta que el usuario confirma las 4
   fotos y pulsa "Generar informe".
2. **Backend** (`/server`): recibe respuestas + ángulos calculados +
   fotos en base64, arma el mensaje con el prompt maestro KALA como
   `system prompt`, y llama a la API de Claude (con visión) para
   generar el informe completo en Markdown. Incluye cabeceras de
   seguridad (`helmet`) y límite de solicitudes por IP en el endpoint
   que llama a la API, para controlar costo y abuso.
3. El frontend renderiza el Markdown con la identidad visual KALA y
   permite descargarlo como PDF (usando `html2pdf.js`, que imprime el
   HTML ya estilado — no requiere un motor de PDF en el servidor).

## Puesta en marcha local

```bash
npm install
cp .env.example .env
# Edita .env y pon tu ANTHROPIC_API_KEY real
npm start
```

Abre `http://localhost:3000`.

**Importante:** la cámara (`getUserMedia`) solo funciona en `https://`
o en `localhost`. Para producción necesitas desplegar detrás de HTTPS.

## Desplegar y anexarlo a la página web

Esta app es un servidor Node/Express autocontenido (sirve el frontend
estático y expone `/api/generar-informe`), así que cualquiera de estas
rutas funciona:

- **Como el sitio completo**: despliega este repo tal cual (Render,
  Railway, Fly.io, un VPS con `pm2` + Nginx/Let's Encrypt, etc.) y
  apunta tu dominio directamente a ese servicio.
- **Como sección de un sitio existente**: despliega este servicio en
  una subruta o subdominio (por ejemplo `evaluacion.tudominio.com` o
  `tudominio.com/evaluacion` vía proxy inverso en Nginx/Cloudflare) y
  enlázalo desde la página principal de tu sitio actual.

En cualquier caso, configura en el hosting las variables de entorno de
`.env.example` (`ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `PORT`) — nunca
subas el `.env` real al repositorio.

## Puntos que debes validar antes de usarlo con pacientes reales

1. **Convención de ángulos (`public/js/pose-capture.js`).**
   Los ángulos que calcula MediaPipe aquí son "inclinación del
   segmento respecto a la vertical", una aproximación razonable al
   estilo de la app de referencia que ya usas, pero **no es
   necesariamente idéntica en signo o magnitud**. Antes de usarlo en
   producción:
   - Corre la app en paralelo con tu app de referencia en 5-10
     pacientes reales.
   - Compara los números lado a lado.
   - Ajusta la función `anguloRespectoVertical` (o el mapeo de
     landmarks) hasta que los valores sean consistentes con lo que ya
     confías clínicamente.
   - Si decides que la inclinación respecto a la vertical no es
     suficiente, la función `anguloArticular` ya calcula ángulo
     articular clásico (por ejemplo, flexión real de rodilla) — puedes
     usar la que corresponda a cada fila del informe modelo.

2. **Modelo de Claude usado (`ANTHROPIC_MODEL` en `.env`).**
   Por defecto usa `claude-sonnet-5`. Si notas que el informe pierde
   rigor en casos complejos, prueba con un modelo superior.

3. **Costo por informe.** Cada informe envía 4 imágenes + el prompt
   maestro completo (~2500 palabras) y genera un documento largo. Ya
   se limita a 15 solicitudes cada 15 minutos por IP (ver
   `server/index.js`) para evitar abuso, pero vale la pena medir el
   costo real por informe antes de fijar un precio o volumen esperado,
   y ajustar ese límite si hace falta.

4. **Datos clínicos sensibles.** Este prototipo no incluye
   autenticación, cifrado en reposo, ni cumplimiento de ninguna
   normativa de datos de salud. Antes de manejar pacientes reales,
   define dónde y cómo se almacenan (o no se almacenan) las fotos y
   respuestas — hoy el backend no las guarda, solo las reenvía a la
   API y devuelve el resultado, pero eso debe ser una decisión
   explícita, no un accidente de la implementación actual.

5. **Revisión profesional obligatoria.** El prompt maestro ya exige
   que el informe distinga dato/hallazgo/interpretación y no
   diagnostique por foto — pero un informe generado por IA para un
   paciente real debería pasar por revisión de un fisioterapeuta antes
   de entregarse, al menos mientras se valida el sistema.

## Estructura de archivos

```
kala/
├── package.json
├── .env.example
├── server/
│   ├── index.js          → servidor Express + llamada a la API de Claude
│   └── promptMaestro.js  → texto institucional del prompt maestro KALA
└── public/
    ├── index.html        → wizard de 3 pasos
    ├── css/styles.css    → identidad visual KALA (negro/blanco/terracota)
    └── js/
        ├── questionnaire-config.js  → preguntas del cuestionario (editar aquí)
        ├── pose-capture.js          → MediaPipe + cálculo de ángulos
        └── app.js                   → controlador de la UI

```

## Próximos pasos sugeridos

- Añadir persistencia (base de datos) para guardar cada evaluación con
  fecha, y así construir las gráficas de evolución ("¿estoy mejor?")
  que fue el objetivo comercial de esta decisión de arquitectura.
- Añadir autenticación simple (login del paciente o del profesional).
- Reemplazar `html2pdf.js` por generación de PDF en servidor si se
  necesita más control tipográfico/paginado fiel al informe modelo
  (ej. con Puppeteer imprimiendo la misma plantilla HTML).
- Overlay visual (silueta guía) sobre el video de la cámara para forzar
  mejor encuadre en cada una de las 4 fotos.
