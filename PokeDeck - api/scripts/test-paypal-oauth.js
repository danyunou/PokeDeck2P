require('dotenv').config();
const https = require('https');

const mode = (process.env.PAYPAL_ENV || 'sandbox').toLowerCase().trim();
const host = mode === 'live' ? 'api-m.paypal.com' : 'api-m.sandbox.paypal.com';

const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
const secret   = process.env.PAYPAL_SECRET?.trim();

if (!clientId || !secret) {
  console.error('Faltan credenciales en .env');
  process.exit(1);
}

const auth = Buffer.from(`${clientId}:${secret}`).toString('base64');
const data = 'grant_type=client_credentials';

const options = {
  hostname: host,
  path: '/v1/oauth2/token',
  method: 'POST',
  headers: {
    'Authorization': `Basic ${auth}`,
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(data),
  },
};

const req = https.request(options, (res) => {
  let body = '';
  res.on('data', c => body += c);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Body  :', body);
  });
});
req.on('error', (e) => console.error('Error:', e));
req.write(data);
req.end();
