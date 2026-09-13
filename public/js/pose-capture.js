// pose-capture.js
// Captura guiada de las 4 fotos estándar + detección de landmarks con
// MediaPipe Tasks Vision (PoseLandmarker, modelo "lite", corre 100% en
// el navegador del paciente/atleta, sin enviar video a ningún servidor).
//
// IMPORTANTE — validar con Roberto:
// La convención de ángulo usada aquí es "inclinación del segmento
// respecto a la vertical", replicando el estilo de columnas que se ve
// en las capturas de referencia (ej. "L Hip 38.8° / R Ankle -55.4°").
// Esto es una aproximación razonable, no una certificación clínica.
// Antes de usarlo en producción, comparar en paralelo con la app de
// referencia en 5-10 pacientes reales y ajustar el signo/offset de cada
// segmento si es necesario (ver función `anguloRespectoVertical`).

import { FilesetResolver, PoseLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

let poseLandmarker = null;

// Índices de landmarks del modelo BlazePose (33 puntos) que usamos.
const LM = {
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13, R_ELBOW: 14,
  L_WRIST: 15, R_WRIST: 16,
  L_HIP: 23, R_HIP: 24,
  L_KNEE: 25, R_KNEE: 26,
  L_ANKLE: 27, R_ANKLE: 28,
  L_HEEL: 29, R_HEEL: 30,
  L_FOOT_INDEX: 31, R_FOOT_INDEX: 32
};

async function initPoseLandmarker() {
  if (poseLandmarker) return poseLandmarker;
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
      delegate: "GPU"
    },
    runningMode: "IMAGE",
    numPoses: 1
  });
  return poseLandmarker;
}

// Ángulo (en grados) del segmento p1->p2 respecto a la vertical (eje Y).
// Positivo = el punto p2 se inclina hacia la derecha de la imagen.
function anguloRespectoVertical(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const anguloRad = Math.atan2(dx, -dy); // -dy porque en imagen Y crece hacia abajo
  return +(anguloRad * (180 / Math.PI)).toFixed(1);
}

// Ángulo articular clásico (en grados) en el vértice B, entre BA y BC.
function anguloArticular(a, b, c) {
  const ba = { x: a.x - b.x, y: a.y - b.y };
  const bc = { x: c.x - b.x, y: c.y - b.y };
  const dot = ba.x * bc.x + ba.y * bc.y;
  const magBA = Math.hypot(ba.x, ba.y);
  const magBC = Math.hypot(bc.x, bc.y);
  const cos = Math.min(1, Math.max(-1, dot / (magBA * magBC)));
  return +((Math.acos(cos) * 180) / Math.PI).toFixed(1);
}

const CONFIANZA_MINIMA = 0.5;

function landmarkConfiable(landmarks, idx) {
  const lm = landmarks[idx];
  return lm && (lm.visibility === undefined || lm.visibility >= CONFIANZA_MINIMA);
}

// Calcula el set de ángulos bilaterales usado en el informe KALA
// (Hombro, Codo, Tronco, Cadera, Rodilla, Tobillo) a partir de un único
// frame. Cualquier segmento con landmarks de baja confianza se marca
// como "No cuantificado", respetando la regla del prompt maestro.
function calcularAngulos(landmarks) {
  const resultado = {};

  const pares = [
    { nombre: "Hombro", l: [LM.L_HIP, LM.L_SHOULDER], r: [LM.R_HIP, LM.R_SHOULDER] },
    { nombre: "Codo", l: [LM.L_SHOULDER, LM.L_ELBOW], r: [LM.R_SHOULDER, LM.R_ELBOW] },
    { nombre: "Tronco", l: [LM.L_HIP, LM.L_SHOULDER], r: [LM.R_HIP, LM.R_SHOULDER] },
    { nombre: "Cadera", l: [LM.L_KNEE, LM.L_HIP], r: [LM.R_KNEE, LM.R_HIP] },
    { nombre: "Rodilla", l: [LM.L_ANKLE, LM.L_KNEE], r: [LM.R_ANKLE, LM.R_KNEE] },
    { nombre: "Tobillo", l: [LM.L_FOOT_INDEX, LM.L_ANKLE], r: [LM.R_FOOT_INDEX, LM.R_ANKLE] }
  ];

  for (const par of pares) {
    const [lA, lB] = par.l;
    const [rA, rB] = par.r;
    const izqOk = landmarkConfiable(landmarks, lA) && landmarkConfiable(landmarks, lB);
    const derOk = landmarkConfiable(landmarks, rA) && landmarkConfiable(landmarks, rB);

    resultado[par.nombre] = {
      izquierdo: izqOk ? anguloRespectoVertical(landmarks[lA], landmarks[lB]) : "No cuantificado",
      derecho: derOk ? anguloRespectoVertical(landmarks[rA], landmarks[rB]) : "No cuantificado"
    };
  }

  // Ángulos articulares clásicos de rodilla (flexión real), útiles como
  // complemento porque el informe modelo también evalúa profundidad de
  // sentadilla, no solo inclinación.
  if (
    landmarkConfiable(landmarks, LM.L_HIP) &&
    landmarkConfiable(landmarks, LM.L_KNEE) &&
    landmarkConfiable(landmarks, LM.L_ANKLE)
  ) {
    resultado.FlexionRodillaIzquierda = anguloArticular(
      landmarks[LM.L_HIP], landmarks[LM.L_KNEE], landmarks[LM.L_ANKLE]
    );
  }
  if (
    landmarkConfiable(landmarks, LM.R_HIP) &&
    landmarkConfiable(landmarks, LM.R_KNEE) &&
    landmarkConfiable(landmarks, LM.R_ANKLE)
  ) {
    resultado.FlexionRodillaDerecha = anguloArticular(
      landmarks[LM.R_HIP], landmarks[LM.R_KNEE], landmarks[LM.R_ANKLE]
    );
  }

  return resultado;
}

// Corre la detección sobre un <img> o <canvas> ya cargado y devuelve
// { angulos, landmarks, confianzaBaja } — confianzaBaja=true si no se
// detectó ninguna persona o la confianza general es muy baja.
async function analizarFoto(imageElement) {
  const landmarker = await initPoseLandmarker();
  const resultado = landmarker.detect(imageElement);

  if (!resultado.landmarks || resultado.landmarks.length === 0) {
    return { angulos: null, landmarks: null, confianzaBaja: true };
  }

  const landmarks = resultado.landmarks[0];
  const angulos = calcularAngulos(landmarks);
  return { angulos, landmarks, confianzaBaja: false };
}

export { initPoseLandmarker, analizarFoto, calcularAngulos, LM };
