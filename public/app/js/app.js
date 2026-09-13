import { analizarFoto } from "./pose-capture.js";

const state = {
  paso: 1,
  respuestas: {},
  fotos: {} // { frontal: { dataUrl, angulos }, sagital_derecho: {...}, ... }
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ---------------------------------------------------------------------
// PASO 1 — Cuestionario
// ---------------------------------------------------------------------

function renderCampo(pregunta) {
  const wrap = document.createElement("div");
  wrap.className = "campo";

  const label = document.createElement("label");
  label.textContent = pregunta.etiqueta + (pregunta.requerido ? " *" : "");
  label.setAttribute("for", pregunta.id);
  wrap.appendChild(label);

  let input;
  switch (pregunta.tipo) {
    case "texto":
      input = document.createElement("input");
      input.type = "text";
      break;
    case "texto_largo":
      input = document.createElement("textarea");
      input.rows = 3;
      break;
    case "numero":
      input = document.createElement("input");
      input.type = "number";
      if (pregunta.min !== undefined) input.min = pregunta.min;
      if (pregunta.max !== undefined) input.max = pregunta.max;
      break;
    case "fecha":
      input = document.createElement("input");
      input.type = "date";
      break;
    case "si_no":
      input = document.createElement("select");
      ["", "Sí", "No"].forEach((v) => {
        const opt = document.createElement("option");
        opt.value = v;
        opt.textContent = v || "Seleccionar…";
        input.appendChild(opt);
      });
      break;
    case "seleccion_unica":
      input = document.createElement("select");
      const vacio = document.createElement("option");
      vacio.value = "";
      vacio.textContent = "Seleccionar…";
      input.appendChild(vacio);
      pregunta.opciones.forEach((op) => {
        const opt = document.createElement("option");
        opt.value = op;
        opt.textContent = op;
        input.appendChild(opt);
      });
      break;
    case "seleccion_multiple":
      input = document.createElement("div");
      input.className = "checkbox-group";
      pregunta.opciones.forEach((op) => {
        const id = `${pregunta.id}__${op.replace(/\W+/g, "_")}`;
        const row = document.createElement("label");
        row.className = "checkbox-row";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.value = op;
        cb.id = id;
        cb.dataset.groupId = pregunta.id;
        row.appendChild(cb);
        row.append(" " + op);
        input.appendChild(row);
      });
      break;
    default:
      input = document.createElement("input");
      input.type = "text";
  }

  if (input.id === undefined || input.id === "") input.id = pregunta.id;
  wrap.appendChild(input);
  return wrap;
}

function renderCuestionario() {
  const contenedor = $("#paso-1 .bloques");
  contenedor.innerHTML = "";

  const todosLosBloques = [...QUESTIONNAIRE, DATOS_CLINICOS_COMPLEMENTARIOS, DATOS_ADMINISTRATIVOS];

  todosLosBloques.forEach((bloque) => {
    const seccion = document.createElement("section");
    seccion.className = "bloque";
    const h2 = document.createElement("h2");
    h2.textContent = bloque.titulo;
    seccion.appendChild(h2);
    bloque.preguntas.forEach((p) => seccion.appendChild(renderCampo(p)));
    contenedor.appendChild(seccion);
  });
}

function recolectarRespuestas() {
  const todosLosBloques = [...QUESTIONNAIRE, DATOS_CLINICOS_COMPLEMENTARIOS, DATOS_ADMINISTRATIVOS];
  const respuestas = {};
  let faltanRequeridos = [];

  todosLosBloques.forEach((bloque) => {
    bloque.preguntas.forEach((p) => {
      if (p.tipo === "seleccion_multiple") {
        const seleccionadas = [...$$(`input[data-group-id="${p.id}"]:checked`)].map((el) => el.value);
        respuestas[p.id] = seleccionadas.length ? seleccionadas : "No disponible";
      } else {
        const el = document.getElementById(p.id);
        const valor = el ? el.value.trim() : "";
        respuestas[p.id] = valor || "No disponible";
        if (p.requerido && !valor) faltanRequeridos.push(p.etiqueta);
      }
    });
  });

  return { respuestas, faltanRequeridos };
}

// ---------------------------------------------------------------------
// PASO 2 — Captura de fotos + pose
// ---------------------------------------------------------------------

let indiceFotoActual = 0;
let streamActivo = null;
let autoAvanceTimeout = null;

const SEGUNDOS_AUTO_AVANCE = 2;

function cancelarAutoAvance() {
  if (autoAvanceTimeout) {
    clearTimeout(autoAvanceTimeout);
    autoAvanceTimeout = null;
  }
}

// Tras una captura con pose confiable, la foto se acepta sola y el
// wizard pasa a la siguiente automáticamente (o genera el informe si
// era la última), sin que el atleta tenga que tocar "Siguiente" cada
// vez. Si la confianza fue baja, no se auto-avanza: mostrarResultadoAngulos
// ya le pide repetir la foto, y "Siguiente" queda como escape manual.
function programarAutoAvance() {
  cancelarAutoAvance();
  $("#foto-resultado").insertAdjacentHTML(
    "beforeend",
    `<p class="auto-avance">Foto aceptada. Continuando en ${SEGUNDOS_AUTO_AVANCE}s… <button type="button" id="btn-continuar-ahora" class="btn-enlace">Continuar ahora</button></p>`
  );
  $("#btn-continuar-ahora")?.addEventListener("click", avanzarFoto);
  autoAvanceTimeout = setTimeout(avanzarFoto, SEGUNDOS_AUTO_AVANCE * 1000);
}

function avanzarFoto() {
  cancelarAutoAvance();
  if (indiceFotoActual < FOTOS_REQUERIDAS.length - 1) {
    indiceFotoActual++;
    renderPasoFotos();
    if (!streamActivo) iniciarCamara();
  } else {
    irAPaso(3);
    generarInforme();
  }
}

function renderPasoFotos() {
  cancelarAutoAvance();
  const foto = FOTOS_REQUERIDAS[indiceFotoActual];
  $("#foto-titulo").textContent = foto.etiqueta;
  $("#foto-instruccion").textContent = foto.instruccion;
  $("#foto-progreso").textContent = `${indiceFotoActual + 1} / ${FOTOS_REQUERIDAS.length}`;

  const previa = state.fotos[foto.id];
  $("#foto-resultado").innerHTML = "";
  $("#video-captura").style.display = "block";
  $("#canvas-captura").style.display = "none";
  $("#btn-capturar").style.display = "inline-block";
  $("#btn-repetir").style.display = "none";
  $("#btn-siguiente-foto").disabled = !previa;

  if (previa) {
    mostrarResultadoAngulos(previa.angulos, previa.confianzaBaja);
  }
}

async function iniciarCamara() {
  try {
    streamActivo = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    $("#video-captura").srcObject = streamActivo;
  } catch (err) {
    $("#foto-resultado").innerHTML = `<p class="error">No se pudo acceder a la cámara: ${err.message}. Puedes subir una foto en su lugar.</p>`;
  }
}

function detenerCamara() {
  if (streamActivo) {
    streamActivo.getTracks().forEach((t) => t.stop());
    streamActivo = null;
  }
}

function mostrarResultadoAngulos(angulos, confianzaBaja) {
  const cont = $("#foto-resultado");
  if (confianzaBaja || !angulos) {
    cont.innerHTML = `<p class="advertencia">No se detectó una pose confiable en esta imagen. Se recomienda repetir la foto con mejor encuadre e iluminación (esta foto quedará marcada como "No cuantificado" si continúas).</p>`;
    return;
  }
  const filas = Object.entries(angulos)
    .map(([nombre, val]) => {
      if (typeof val === "object") {
        return `<tr><td>${nombre}</td><td>${val.izquierdo}°</td><td>${val.derecho}°</td></tr>`;
      }
      return `<tr><td>${nombre}</td><td colspan="2">${val}°</td></tr>`;
    })
    .join("");
  cont.innerHTML = `
    <table class="tabla-angulos">
      <thead><tr><th>Segmento</th><th>Izquierdo</th><th>Derecho</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>`;
}

async function capturarFoto() {
  const video = $("#video-captura");
  const canvas = $("#canvas-captura");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);

  video.style.display = "none";
  canvas.style.display = "block";
  $("#btn-capturar").style.display = "none";
  $("#btn-repetir").style.display = "inline-block";

  $("#foto-resultado").innerHTML = `<p>Analizando pose…</p>`;
  const { angulos, confianzaBaja } = await analizarFoto(canvas);

  const foto = FOTOS_REQUERIDAS[indiceFotoActual];
  state.fotos[foto.id] = {
    dataUrl: canvas.toDataURL("image/jpeg", 0.85),
    angulos: angulos || {},
    confianzaBaja
  };

  mostrarResultadoAngulos(angulos, confianzaBaja);
  $("#btn-siguiente-foto").disabled = false;
  if (!confianzaBaja) programarAutoAvance();
}

function repetirFoto() {
  cancelarAutoAvance();
  const foto = FOTOS_REQUERIDAS[indiceFotoActual];
  delete state.fotos[foto.id];
  $("#video-captura").style.display = "block";
  $("#canvas-captura").style.display = "none";
  $("#btn-capturar").style.display = "inline-block";
  $("#btn-repetir").style.display = "none";
  $("#foto-resultado").innerHTML = "";
  $("#btn-siguiente-foto").disabled = true;
}

// Alternativa a la cámara en vivo: subir un archivo (útil si el atleta
// completa el cuestionario desde otra persona/dispositivo, o si la
// cámara del navegador no está disponible).
function manejarSubidaArchivo(evt) {
  const archivo = evt.target.files[0];
  if (!archivo) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    const img = new Image();
    img.onload = async () => {
      const canvas = $("#canvas-captura");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d").drawImage(img, 0, 0);
      $("#video-captura").style.display = "none";
      canvas.style.display = "block";
      $("#btn-capturar").style.display = "none";
      $("#btn-repetir").style.display = "inline-block";
      $("#foto-resultado").innerHTML = `<p>Analizando pose…</p>`;

      const { angulos, confianzaBaja } = await analizarFoto(canvas);
      const foto = FOTOS_REQUERIDAS[indiceFotoActual];
      state.fotos[foto.id] = {
        dataUrl: canvas.toDataURL("image/jpeg", 0.85),
        angulos: angulos || {},
        confianzaBaja
      };
      mostrarResultadoAngulos(angulos, confianzaBaja);
      $("#btn-siguiente-foto").disabled = false;
      if (!confianzaBaja) programarAutoAvance();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(archivo);
}

// ---------------------------------------------------------------------
// PASO 3 — Generación del informe
// ---------------------------------------------------------------------

async function generarInforme() {
  $("#paso-3 .estado").textContent = "Generando informe con IA… esto puede tardar 20-40 segundos.";
  $("#paso-3 .resultado").innerHTML = "";
  $("#btn-descargar-pdf").style.display = "none";

  const payload = {
    respuestas: state.respuestas,
    fotos: Object.fromEntries(
      Object.entries(state.fotos).map(([id, f]) => [
        id,
        { dataUrl: f.dataUrl, angulos: f.angulos, confianzaBaja: f.confianzaBaja }
      ])
    )
  };

  try {
    const resp = await fetch("/api/generar-informe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.error || `Error del servidor (${resp.status})`);
    }

    const { markdown } = await resp.json();
    state.informeMarkdown = markdown;
    $("#paso-3 .estado").textContent = "";
    $("#paso-3 .resultado").innerHTML = renderizarInformeKala(markdown);
    $("#btn-descargar-pdf").style.display = "inline-block";
  } catch (err) {
    $("#paso-3 .estado").innerHTML = `<p class="error">No se pudo generar el informe: ${err.message}</p>`;
  }
}

// Renderiza el Markdown del informe con la identidad visual KALA.
// Usa `marked` (CDN) si está disponible; si no, cae a un render simple.
function renderizarInformeKala(markdown) {
  const html = window.marked ? window.marked.parse(markdown) : `<pre>${markdown}</pre>`;
  return `<div class="informe-kala">${html}</div>`;
}

function descargarPDF() {
  const elemento = $("#paso-3 .resultado .informe-kala");
  if (!elemento || !window.html2pdf) {
    alert("No se pudo generar el PDF. Verifica que la librería html2pdf esté cargada.");
    return;
  }
  const nombrePaciente = (state.respuestas.nombre_completo || "paciente").replace(/\s+/g, "_");
  html2pdf()
    .set({
      margin: 10,
      filename: `Informe_KALA_${nombrePaciente}.pdf`,
      html2canvas: { scale: 2 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"] }
    })
    .from(elemento)
    .save();
}

// ---------------------------------------------------------------------
// Navegación entre pasos
// ---------------------------------------------------------------------

function irAPaso(n) {
  state.paso = n;
  $$(".paso").forEach((el) => el.classList.remove("activo"));
  $(`#paso-${n}`).classList.add("activo");
  $$(".progreso-item").forEach((el, i) => el.classList.toggle("activo", i === n - 1));

  if (n === 2 && !streamActivo) iniciarCamara();
  if (n !== 2) detenerCamara();
}

function initEventos() {
  $("#btn-ir-fotos").addEventListener("click", () => {
    const { faltanRequeridos } = recolectarRespuestas();
    if (faltanRequeridos.length) {
      alert("Completa los campos obligatorios:\n" + faltanRequeridos.join("\n"));
      return;
    }
    const { respuestas } = recolectarRespuestas();
    state.respuestas = respuestas;
    indiceFotoActual = 0;
    irAPaso(2);
    renderPasoFotos();
  });

  $("#btn-capturar").addEventListener("click", capturarFoto);
  $("#btn-repetir").addEventListener("click", repetirFoto);
  $("#input-subir-foto").addEventListener("change", manejarSubidaArchivo);

  $("#btn-siguiente-foto").addEventListener("click", avanzarFoto);

  $("#btn-volver-cuestionario").addEventListener("click", () => {
    cancelarAutoAvance();
    irAPaso(1);
  });
  $("#btn-descargar-pdf").addEventListener("click", descargarPDF);
  $("#btn-nuevo-informe").addEventListener("click", () => window.location.reload());
}

document.addEventListener("DOMContentLoaded", () => {
  renderCuestionario();
  initEventos();
  irAPaso(1);
});
