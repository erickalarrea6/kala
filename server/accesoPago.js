// server/accesoPago.js
// Cookie firmada (HMAC) que certifica que un pago de PayPal fue capturado,
// para dar acceso a /app/ sin necesitar una base de datos ni sesiones en
// memoria (el servidor puede reiniciarse sin invalidar el acceso ya pagado).

const crypto = require("crypto");

const NOMBRE_COOKIE = "kala_acceso";
const DIAS_VALIDEZ = 30;

function obtenerSecreto() {
  const secreto = process.env.SESSION_SECRET;
  if (!secreto) {
    throw new Error("SESSION_SECRET no está configurado.");
  }
  return secreto;
}

function firmar(orderId) {
  const firma = crypto.createHmac("sha256", obtenerSecreto()).update(orderId).digest("hex");
  return `${orderId}.${firma}`;
}

function valorCookieValido(valor) {
  if (!valor || typeof valor !== "string" || !valor.includes(".")) return false;
  const [orderId, firma] = valor.split(".");
  const esperada = crypto.createHmac("sha256", obtenerSecreto()).update(orderId).digest("hex");
  const bufA = Buffer.from(firma, "hex");
  const bufB = Buffer.from(esperada, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function otorgarAcceso(res, orderId) {
  res.cookie(NOMBRE_COOKIE, firmar(orderId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DIAS_VALIDEZ * 24 * 60 * 60 * 1000
  });
}

function tieneAccesoValido(req) {
  const cookie = req.cookies ? req.cookies[NOMBRE_COOKIE] : null;
  return valorCookieValido(cookie);
}

// Middleware: protege el documento HTML de la app (no sus assets), exigiendo
// la cookie de acceso otorgada tras un pago capturado con éxito.
function exigirAcceso(req, res, next) {
  if (tieneAccesoValido(req)) return next();
  return res.redirect("/#comprar");
}

// Misma verificación para endpoints de API: responde JSON en vez de
// redirigir, porque una respuesta de redirección rompería el `fetch()`
// del frontend (esperaría JSON y recibiría HTML).
function exigirAccesoApi(req, res, next) {
  if (tieneAccesoValido(req)) return next();
  return res.status(402).json({ error: "Se requiere completar el pago para generar el informe." });
}

module.exports = { otorgarAcceso, exigirAcceso, exigirAccesoApi, NOMBRE_COOKIE };
