// questionnaire-config.js
// Fuente única de verdad del cuestionario clínico-biomecánico KALA.
// Cambiar preguntas aquí las actualiza automáticamente en el formulario
// y en el payload que se envía al backend.

const QUESTIONNAIRE = [
  {
    id: "datos_generales",
    titulo: "Bloque 1 · Datos generales y calendario deportivo",
    preguntas: [
      { id: "nombre_completo", tipo: "texto", etiqueta: "Nombre completo", requerido: true },
      { id: "edad", tipo: "numero", etiqueta: "Edad", requerido: true },
      { id: "deporte_posicion", tipo: "texto", etiqueta: "Deporte principal y posición / categoría", requerido: true },
      { id: "fecha_competitiva", tipo: "fecha", etiqueta: "Próxima fecha competitiva clave (peak de rendimiento)" },
      {
        id: "objetivo_asesoria",
        tipo: "seleccion_unica",
        etiqueta: "Objetivo de la asesoría",
        opciones: [
          "Retorno tras dolor / molestia aguda",
          "Corrección de asimetría o sobrecarga crónica",
          "Optimización biomecánica y potencia sin dolor actual"
        ],
        requerido: true
      }
    ]
  },
  {
    id: "mapeo_incognita",
    titulo: "Bloque 2 · Mapeo de la incógnita (X) y despeje contralateral",
    preguntas: [
      {
        id: "hemicuerpo",
        tipo: "seleccion_unica",
        etiqueta: "Hemicuerpo de la molestia o rigidez principal",
        opciones: ["Derecho", "Izquierdo", "Central / Bilateral"],
        requerido: true
      },
      {
        id: "segmento_molestia",
        tipo: "seleccion_unica",
        etiqueta: "Segmento de la molestia principal",
        opciones: [
          "Pie/Tobillo", "Rodilla", "Cadera/Ingle", "Espalda Baja",
          "Escápula/Hombro", "Codo/Muñeca", "Cuello/Mandíbula"
        ],
        requerido: true
      },
      {
        id: "compensacion_contraria",
        tipo: "seleccion_unica",
        etiqueta: "Si el dolor está en un lado, ¿qué segmento del lado CONTRARIO sientes más tenso o bloqueado?",
        opciones: [
          "Pantorrilla / Gemelo opuesto",
          "Glúteo o cadera contraria",
          "Hombro / Escápula contraria",
          "No percibo compensación evidente"
        ]
      }
    ]
  },
  {
    id: "termodinamica",
    titulo: "Bloque 3 · Dinámica de fluidos y termodinámica tisular",
    preguntas: [
      {
        id: "comportamiento_temperatura",
        tipo: "seleccion_unica",
        etiqueta: "Comportamiento ante la temperatura",
        opciones: [
          "El dolor o rigidez cede con calor o movimiento continuo.",
          "El dolor aumenta con calor; el hielo o reposo alivia punzadas agudas."
        ]
      },
      {
        id: "edema_capsular",
        tipo: "seleccion_unica",
        etiqueta: "¿Sientes rigidez interna tipo \"bloqueo con presión o hinchazón\" dentro de la articulación (como si faltara espacio)?",
        opciones: ["Sí, articulación hinchada / pesada", "No, molestia puramente muscular/tendinosa"]
      }
    ]
  },
  {
    id: "cadenas_ascendentes",
    titulo: "Bloque 4 · Cadenas ascendentes y factores clave",
    preguntas: [
      {
        id: "colapso_apoyo",
        tipo: "seleccion_unica",
        etiqueta: "¿Hacia dónde colapsa tu peso en sentadilla o zancada?",
        opciones: [
          "Bóveda interna (pie plano / valgo)",
          "Borde externo del pie (pie supinador)",
          "Talón / Bóveda posterior"
        ]
      },
      { id: "bruxismo", tipo: "si_no", etiqueta: "¿Sufres de bruxismo / tensión mandibular o chasquidos al abrir la boca?" },
      { id: "falta_grip", tipo: "si_no", etiqueta: "¿Sientes falta de fuerza de agarre (grip) en muñeca o antebrazo?" },
      {
        id: "palancas_fuerza",
        tipo: "seleccion_unica",
        etiqueta: "Al hacer sentadillas o saltos, ¿el esfuerzo lo sientes principalmente en:",
        opciones: [
          "Cuádriceps (rodilla dependiente)",
          "Glúteos y cadena posterior (cadera dependiente)",
          "Lumbares / espalda baja"
        ]
      }
    ]
  },
  {
    id: "entorno_recuperacion",
    titulo: "Bloque 5 · Entorno de recuperación (equipo y hábitos)",
    preguntas: [
      {
        id: "ejecutor_plan",
        tipo: "seleccion_unica",
        etiqueta: "¿Quién ejecutará el plan correctivo?",
        opciones: [
          "Yo solo en gimnasio / casa",
          "Mi fisioterapeuta / readaptador local",
          "Mi entrenador / preparador físico"
        ]
      },
      {
        id: "material_disponible",
        tipo: "seleccion_multiple",
        etiqueta: "Material disponible",
        opciones: [
          "Bandas elásticas / Minibands",
          "Barra olímpica y discos",
          "Flossing band / Foam roller",
          "Solo peso corporal"
        ]
      }
    ]
  }
];

// Datos clínicos adicionales que exige el prompt maestro y que el
// cuestionario del atleta no cubre. Se piden aparte (los completa el
// profesional o el paciente si aplica) para no perder el detalle clínico
// que el informe modelo sí incluye (peso, EVA, cirugías, etc.).
const DATOS_CLINICOS_COMPLEMENTARIOS = {
  id: "datos_clinicos_complementarios",
  titulo: "Datos clínicos complementarios (opcional, pero recomendado)",
  preguntas: [
    { id: "lado_dominante", tipo: "seleccion_unica", etiqueta: "Lado dominante", opciones: ["Derecho", "Izquierdo", "Ambidiestro"] },
    { id: "peso", tipo: "numero", etiqueta: "Peso (kg)" },
    { id: "estatura", tipo: "numero", etiqueta: "Estatura (cm)" },
    { id: "anios_practicando", tipo: "numero", etiqueta: "Años practicando el deporte" },
    { id: "frecuencia_entrenamiento", tipo: "texto", etiqueta: "Frecuencia de entrenamiento" },
    { id: "lesiones_previas", tipo: "texto_largo", etiqueta: "Lesiones previas" },
    { id: "cirugias", tipo: "texto_largo", etiqueta: "Cirugías" },
    { id: "diagnosticos_medicos", tipo: "texto_largo", etiqueta: "Diagnósticos médicos conocidos (referidos por el paciente)" },
    { id: "dolor_actual", tipo: "si_no", etiqueta: "¿Dolor actual?" },
    { id: "eva_npr", tipo: "numero", etiqueta: "EVA/NPRS actual (0-10)", min: 0, max: 10 },
    { id: "irradiacion", tipo: "si_no", etiqueta: "¿Irradiación del dolor?" },
    { id: "factores_agravantes", tipo: "texto_largo", etiqueta: "Factores agravantes" },
    { id: "factores_alivio", tipo: "texto_largo", etiqueta: "Factores que alivian" },
    { id: "medicacion", tipo: "texto", etiqueta: "Medicación relevante (si fue informada)" },
    { id: "observaciones", tipo: "texto_largo", etiqueta: "Observaciones adicionales" }
  ]
};

// Metadatos administrativos del informe (no clínicos), necesarios para
// la portada del PDF.
const DATOS_ADMINISTRATIVOS = {
  id: "datos_administrativos",
  titulo: "Datos del informe",
  preguntas: [
    { id: "profesional_evaluador", tipo: "texto", etiqueta: "Profesional evaluador", requerido: true },
    { id: "sede", tipo: "seleccion_unica", etiqueta: "Sede", opciones: ["Urdesa Norte", "Samborondón"], requerido: true },
    { id: "fecha_evaluacion", tipo: "fecha", etiqueta: "Fecha de evaluación", requerido: true }
  ]
};

const FOTOS_REQUERIDAS = [
  { id: "frontal", etiqueta: "Foto 1 · Plano Frontal", instruccion: "Vista anterior: pies, rodillas y pelvis alineados a la cámara." },
  { id: "sagital_derecho", etiqueta: "Foto 2 · Plano Sagital Derecho", instruccion: "Vista lateral derecha: tobillo, fémur, ángulo de torso/columna." },
  { id: "sagital_izquierdo", etiqueta: "Foto 3 · Plano Sagital Izquierdo", instruccion: "Vista lateral izquierda: comparativa de flexión de tobillo y cadera." },
  { id: "posterior", etiqueta: "Foto 4 · Plano Posterior", instruccion: "Vista trasera: tendón de Aquiles, bóvedas podales y nivel escapular/hombros." }
];

if (typeof module !== "undefined") {
  module.exports = { QUESTIONNAIRE, DATOS_CLINICOS_COMPLEMENTARIOS, DATOS_ADMINISTRATIVOS, FOTOS_REQUERIDAS };
}
