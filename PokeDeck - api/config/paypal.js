// config/paypal.js
require('dotenv').config();
const checkoutNodeJssdk = require('@paypal/checkout-server-sdk');

function getEnvVar(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Falta variable de entorno: ${name}`);
  return v.trim();
}

function environment() {
  const mode = (process.env.PAYPAL_ENV || 'sandbox').toLowerCase().trim();
  const clientId = getEnvVar('PAYPAL_CLIENT_ID');
  const secret   = getEnvVar('PAYPAL_SECRET'); 

  return mode === 'live'
    ? new checkoutNodeJssdk.core.LiveEnvironment(clientId, secret)
    : new checkoutNodeJssdk.core.SandboxEnvironment(clientId, secret);
}

function client() {
  return new checkoutNodeJssdk.core.PayPalHttpClient(environment());
}

module.exports = { client };
