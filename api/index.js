// api/index.js
// Punto de entrada para Vercel: expone la app Express como función
// serverless. Vercel invoca esta función con (req, res) en cada
// request, exactamente la firma que ya tiene una app de Express.
module.exports = require("../server/index.js");
