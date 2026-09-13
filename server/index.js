// server/index.js
// Backend mínimo para KALA · Evaluación Funcional Digital.
//
// Por qué existe un backend (y no se llama a la API de Claude directo
// desde el navegador): la API key de Anthropic NUNCA debe viajar al
// cliente. Este servidor es el único que la conoce (vía variable de
// entorno ANTHROPIC_API_KEY) y es quien construye el prompt real y
// llama a la API.

require("dotenv").config();
const express = require("express");
const path = require("path");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const Anthropic = require("@anthropic-ai/sdk");
const { PROMPT_MAESTRO } = require("./promptMaestro");

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

if (!process.env.ANTHROPIC_API_KEY) {
  console.error(
    "ANTHROPIC_API_KEY no está configurada. Copia .env.example a .env y completa tu clave antes de generar informes."
  );
}

// Detrás de un proxy/hosting (Render, Railway, etc.) para que el rate
// limiter identifique al cliente por su IP real y no por la del proxy.
app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "25mb" })); // 4 fotos en base64 pesan
app.use(express.static(path.join(__dirname, "..", "public")));

// El endpoint de generación de informe llama a la API de Claude (con
// costo por request e imágenes). Limitamos peticiones por IP para evitar
// abuso/costos descontrolados en producción.
const limitadorInforme = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiadas solicitudes. Intenta de nuevo en unos minutos." }
});

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Traduce las respuestas del cuestionario + los ángulos calculados en
// texto estructurado que se antepone al prompt maestro, en el formato
// de "DATOS DE ENTRADA" que el prompt exige.
function construirBloqueDatos(respuestas) {
  const r = (id) => respuestas[id] ?? "No disponible";
  return `
DATOS DE ENTRADA (aportados por el paciente/formulario web):

- Nombre completo: ${r("nombre_completo")}
- Edad: ${r("edad")}
- Deporte: ${r("deporte_posicion")}
- Lado dominante: ${r("lado_dominante")}
- Peso: ${r("peso")}
- Estatura: ${r("estatura")}
- Años practicando: ${r("anios_practicando")}
- Frecuencia de entrenamiento: ${r("frecuencia_entrenamiento")}
- Lesiones previas: ${r("lesiones_previas")}
- Cirugías: ${r("cirugias")}
- Diagnósticos médicos conocidos (referidos): ${r("diagnosticos_medicos")}
- Dolor actual: ${r("dolor_actual")}
- EVA/NPRS 0-10: ${r("eva_npr")}
- Irradiación: ${r("irradiacion")}
- Factores agravantes: ${r("factores_agravantes")}
- Factores que alivian: ${r("factores_alivio")}
- Medicación relevante: ${r("medicacion")}
- Objetivo del deportista: ${r("objetivo_asesoria")}
- Observaciones adicionales: ${r("observaciones")}
- Próxima fecha competitiva clave: ${r("fecha_competitiva")}

CUESTIONARIO CLÍNICO-BIOMECÁNICO KALA (respuestas del atleta):

- Hemicuerpo con molestia principal: ${r("hemicuerpo")}
- Segmento de la molestia principal: ${r("segmento_molestia")}
- Compensación percibida en el lado contrario: ${r("compensacion_contraria")}
- Comportamiento ante la temperatura: ${r("comportamiento_temperatura")}
- Edema/presión capsular: ${r("edema_capsular")}
- Colapso del apoyo podal en sentadilla/zancada: ${r("colapso_apoyo")}
- Bruxismo / tensión mandibular: ${r("bruxismo")}
- Falta de fuerza de agarre (grip): ${r("falta_grip")}
- Palanca dominante en sentadillas/saltos: ${r("palancas_fuerza")}
- Quién ejecutará el plan correctivo: ${r("ejecutor_plan")}
- Material disponible: ${Array.isArray(respuestas.material_disponible) ? respuestas.material_disponible.join(", ") : r("material_disponible")}

DATOS DEL INFORME:
- Profesional evaluador: ${r("profesional_evaluador")}
- Sede: ${r("sede")}
- Fecha de evaluación: ${r("fecha_evaluacion")}
`.trim();
}

// Traduce los ángulos calculados por MediaPipe (ver public/js/pose-capture.js)
// en las tablas de mediciones instrumentales que el prompt maestro pide
// diferenciar explícitamente como "medición de aplicación", no diagnóstico.
function construirBloqueMediciones(fotos) {
  const nombresPlano = {
    frontal: "Plano Frontal (postura estática)",
    sagital_derecho: "Plano Sagital Derecho",
    sagital_izquierdo: "Plano Sagital Izquierdo",
    posterior: "Plano Posterior"
  };

  let texto = "MEDICIONES INSTRUMENTALES (obtenidas por aplicación de análisis de pose sobre las fotografías, no son un diagnóstico):\n\n";

  for (const [id, datos] of Object.entries(fotos)) {
    texto += `### ${nombresPlano[id] || id}\n`;
    if (datos.confianzaBaja || !datos.angulos || Object.keys(datos.angulos).length === 0) {
      texto += "No cuantificado (la aplicación no detectó una pose confiable en esta imagen; el análisis de esta foto debe basarse solo en observación visual).\n\n";
      continue;
    }
    for (const [segmento, valor] of Object.entries(datos.angulos)) {
      if (typeof valor === "object") {
        texto += `- ${segmento}: izquierdo ${valor.izquierdo}°, derecho ${valor.derecho}°\n`;
      } else {
        texto += `- ${segmento}: ${valor}°\n`;
      }
    }
    texto += "\n";
  }

  return texto.trim();
}

app.post("/api/generar-informe", limitadorInforme, async (req, res) => {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ error: "El servidor no tiene configurada la clave de la API de Claude." });
    }

    const { respuestas, fotos } = req.body;

    if (!respuestas || !fotos) {
      return res.status(400).json({ error: "Faltan respuestas o fotos en la solicitud." });
    }

    const bloqueDatos = construirBloqueDatos(respuestas);
    const bloqueMediciones = construirBloqueMediciones(fotos);

    // Construimos el contenido del mensaje: texto + hasta 4 imágenes.
    const content = [
      { type: "text", text: bloqueDatos },
      { type: "text", text: bloqueMediciones },
      { type: "text", text: "A continuación, las 4 fotografías estándar del atleta (frontal, sagital derecho, sagital izquierdo, posterior), en ese orden. Analízalas siguiendo la sección 5 (ANÁLISIS DE LAS IMÁGENES) del prompt maestro." }
    ];

    const ordenFotos = ["frontal", "sagital_derecho", "sagital_izquierdo", "posterior"];
    for (const id of ordenFotos) {
      const foto = fotos[id];
      if (!foto || !foto.dataUrl) continue;
      const base64 = foto.dataUrl.split(",")[1];
      const mediaType = foto.dataUrl.match(/data:(.*?);base64/)?.[1] || "image/jpeg";
      content.push({
        type: "image",
        source: { type: "base64", media_type: mediaType, data: base64 }
      });
    }

    const respuesta = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: PROMPT_MAESTRO,
      messages: [{ role: "user", content }]
    });

    const textoInforme = respuesta.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    res.json({ markdown: textoInforme });
  } catch (err) {
    console.error("Error generando informe:", err);
    res.status(500).json({ error: "Error generando el informe. Revisa los logs del servidor." });
  }
});

app.listen(PORT, () => {
  console.log(`KALA · Evaluación Funcional Digital corriendo en http://localhost:${PORT}`);
});
