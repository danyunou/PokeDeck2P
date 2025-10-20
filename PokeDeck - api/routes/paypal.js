const express = require('express');
const router = express.Router();
const { client } = require('../config/paypal');
const Product = require('../models/productModel');
const fs = require('fs');
const path = require('path');
const { ObjectId } = require('mongoose').Types;

const { orders: { OrdersCreateRequest, OrdersCaptureRequest } } = require('@paypal/checkout-server-sdk');

// 1) Enviar Client ID al frontend
router.get('/client-id', (req, res) => {
  res.json({ clientId: process.env.PAYPAL_CLIENT_ID });
});

// 2) Crear orden
router.post('/create-order', async (req, res) => {
  try {
    const totalRaw = req.body?.total;
    const total = Number(totalRaw);

    if (!Number.isFinite(total) || total <= 0) {
      return res.status(400).json({ message: 'Total inválido para la orden.' });
    }

    const request = new OrdersCreateRequest();
    request.prefer('return=representation');
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: 'USD',
          value: total.toFixed(2)
        }
      }]
    });

    const response = await client().execute(request);
    return res.json({ id: response.result.id });
  } catch (err) {
    console.error('Error al crear orden PayPal:', err?.message || err);
    // Si PayPal devuelve detalle, intenta exponerlo para depurar
    const details = err?.result || err;
    return res.status(500).json({ message: 'Error al crear orden PayPal', details });
  }
});

// 3) Capturar orden
router.post('/capture-order', async (req, res) => {
  try {
    const { orderID, cart } = req.body;
    if (!orderID) return res.status(400).json({ message: 'orderID es requerido' });
    if (!Array.isArray(cart) || cart.length === 0) {
      return res.status(400).json({ message: 'Carrito vacío o inválido' });
    }

    const request = new OrdersCaptureRequest(orderID);
    request.requestBody({});
    const response = await client().execute(request);

    const transactionId = response?.result?.id || ('ANON-' + Date.now());

    // Generar factura + actualizar stock
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `factura-${transactionId}-${timestamp}.xml`;
    const filePath = path.join(__dirname, `../facturas/${fileName}`);

    let total = 0;
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<factura>\n  <transaccionId>${transactionId}</transaccionId>\n  <productos>\n`;

    const { Types } = require('mongoose'); // asegúrate de tener esto arriba del archivo

for (const item of cart) {
  const cantidad = Number(item.cantidad) || 0;
  const idRaw = String(item._id || item.id || '').trim();

  // valida ID de producto
  if (!Types.ObjectId.isValid(idRaw)) {
    return res.status(400).json({ message: `ID de producto inválido: "${idRaw}"` });
  }
  const _id = new Types.ObjectId(idRaw);

  // busca producto real
  const prod = await Product.findById(_id).lean();
  if (!prod) {
    return res.status(404).json({ message: `Producto no encontrado: ${idRaw}` });
  }
  if (cantidad <= 0) {
    return res.status(400).json({ message: `Cantidad inválida para producto ${idRaw}` });
  }
  if (prod.stock < cantidad) {
    return res.status(400).json({ message: `Stock insuficiente para "${prod.nombre}"` });
  }

  // descuenta stock de forma segura
  const upd = await Product.updateOne(
    { _id, stock: { $gte: cantidad } },
    { $inc: { stock: -cantidad } }
  );
  if (upd.modifiedCount === 0) {
    return res.status(409).json({ message: `No se pudo actualizar stock de "${prod.nombre}" (posible carrera)` });
  }

  // construye XML con datos del servidor
  xml += `    <producto>\n`;
  xml += `      <id>${_id.toHexString()}</id>\n`;
  xml += `      <nombre>${prod.nombre}</nombre>\n`;
  xml += `      <cantidad>${cantidad}</cantidad>\n`;
  xml += `      <precio>${Number(prod.precio).toFixed(2)}</precio>\n`;
  xml += `    </producto>\n`;

  total += cantidad * Number(prod.precio);
}

    xml += `  </productos>\n  <total>${total.toFixed(2)}</total>\n</factura>`;
    fs.writeFileSync(filePath, xml);

    return res.status(200).json({ status: 'success', factura: fileName });
  } catch (err) {
    console.error('Error al capturar o generar factura:', err?.message || err);
    const details = err?.result || err;
    return res.status(500).json({ message: 'Error al capturar pago o generar factura', details });
  }
});



router.get('/debug', (req, res) => {
  const mask = (v) => v ? `${v.slice(0,4)}...${v.slice(-4)} (len:${v.length})` : 'undefined';
  const env = (process.env.PAYPAL_ENV || 'sandbox').toLowerCase().trim();
  const cid = process.env.PAYPAL_CLIENT_ID ? process.env.PAYPAL_CLIENT_ID.trim() : undefined;
  const sec = process.env.PAYPAL_SECRET ? process.env.PAYPAL_SECRET.trim() : undefined;

  res.json({
    env,
    clientId: cid ? mask(cid) : 'undefined',
    secret: sec ? `present (len:${sec.length})` : 'undefined',
  });
});

module.exports = router;
