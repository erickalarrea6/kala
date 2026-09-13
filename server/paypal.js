// server/paypal.js
// Integración con la API REST de PayPal (Orders v2) para cobrar la
// Valoración Biomecánica KALA. El dinero se acredita directamente a la
// cuenta de PayPal (Business) dueña de PAYPAL_CLIENT_ID/PAYPAL_CLIENT_SECRET —
// no hay intermediario ni pasarela adicional.

const PAYPAL_ENV = process.env.PAYPAL_ENV === "live" ? "live" : "sandbox";
const PAYPAL_API_BASE =
  PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";

const PRECIO_INFORME = "50.00";
const MONEDA = "USD";

let tokenCache = { valor: null, expiraEn: 0 };

async function obtenerAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("PAYPAL_CLIENT_ID/PAYPAL_CLIENT_SECRET no configurados.");
  }

  if (tokenCache.valor && Date.now() < tokenCache.expiraEn) {
    return tokenCache.valor;
  }

  const credenciales = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const resp = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credenciales}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials"
  });

  if (!resp.ok) {
    throw new Error(`No se pudo autenticar con PayPal (${resp.status}).`);
  }

  const datos = await resp.json();
  tokenCache = {
    valor: datos.access_token,
    // Restamos un margen de 60s para renovar antes de que expire.
    expiraEn: Date.now() + (datos.expires_in - 60) * 1000
  };
  return tokenCache.valor;
}

// Crea la orden de pago. El monto SIEMPRE lo define el servidor (nunca el
// cliente) para que nadie pueda manipular el precio desde el navegador.
async function crearOrden() {
  const accessToken = await obtenerAccessToken();
  const resp = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          description: "Valoración Biomecánica KALA — Informe de Evaluación Funcional",
          amount: { currency_code: MONEDA, value: PRECIO_INFORME }
        }
      ]
    })
  });

  if (!resp.ok) {
    const detalle = await resp.text().catch(() => "");
    throw new Error(`PayPal rechazó la creación de la orden (${resp.status}): ${detalle}`);
  }

  return resp.json();
}

// Captura el pago de una orden ya aprobada por el pagador. Devuelve el
// objeto de PayPal con el estado ("COMPLETED" si el dinero ya se acreditó).
async function capturarOrden(orderId) {
  const accessToken = await obtenerAccessToken();
  const resp = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    }
  });

  const datos = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(`PayPal rechazó la captura del pago (${resp.status}): ${JSON.stringify(datos)}`);
  }

  return datos;
}

module.exports = { crearOrden, capturarOrden, PRECIO_INFORME, MONEDA, PAYPAL_ENV };
