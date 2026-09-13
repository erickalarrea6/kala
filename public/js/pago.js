// public/js/pago.js
// Carga el SDK de PayPal con el Client ID real (lo pide al backend, nunca
// va hardcodeado aquí) y renderiza el botón de pago de $50 en la landing.
// El monto lo decide siempre el servidor (server/paypal.js); este script
// solo dispara la creación/captura de la orden vía la API propia.

(async function iniciarPago() {
  const contenedor = document.getElementById("paypal-button-container");
  const estado = document.getElementById("paypal-estado");
  if (!contenedor) return;

  function mostrarEstado(texto) {
    if (!estado) return;
    estado.textContent = texto;
    estado.hidden = !texto;
  }

  let config;
  try {
    const resp = await fetch("/api/paypal/config");
    config = await resp.json();
  } catch (err) {
    mostrarEstado("No se pudo cargar el pago con PayPal. Intenta recargar la página.");
    return;
  }

  if (!config.clientId) {
    mostrarEstado("El cobro con PayPal aún no está configurado. Escríbenos por WhatsApp para coordinar el pago.");
    return;
  }

  const script = document.createElement("script");
  script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(config.clientId)}&currency=${encodeURIComponent(config.currency)}&intent=capture`;
  script.onload = renderizarBoton;
  script.onerror = () => mostrarEstado("No se pudo cargar PayPal. Verifica tu conexión e intenta de nuevo.");
  document.head.appendChild(script);

  function renderizarBoton() {
    if (!window.paypal) {
      mostrarEstado("No se pudo cargar PayPal. Intenta recargar la página.");
      return;
    }

    window.paypal.Buttons({
      style: { layout: "vertical", color: "black", label: "pay", height: 48 },

      createOrder: async () => {
        mostrarEstado("");
        const resp = await fetch("/api/paypal/crear-orden", { method: "POST" });
        const datos = await resp.json();
        if (!resp.ok) throw new Error(datos.error || "No se pudo iniciar el pago.");
        return datos.id;
      },

      onApprove: async (data) => {
        mostrarEstado("Confirmando tu pago…");
        const resp = await fetch(`/api/paypal/capturar-orden/${data.orderID}`, { method: "POST" });
        const datos = await resp.json();
        if (!resp.ok) {
          mostrarEstado(datos.error || "No se pudo confirmar el pago. Contáctanos por WhatsApp.");
          return;
        }
        mostrarEstado("¡Pago confirmado! Redirigiendo a tu evaluación…");
        window.location.href = datos.redirect || "/app/";
      },

      onError: (err) => {
        console.error("Error con el botón de PayPal:", err);
        mostrarEstado("Ocurrió un error con PayPal. Intenta de nuevo o escríbenos por WhatsApp.");
      }
    }).render("#paypal-button-container");
  }
})();
