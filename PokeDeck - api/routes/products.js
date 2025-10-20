const express = require('express');
const router = express.Router();
const Product = require('../models/productModel');
const { getAllProducts } = require('../controllers/productsController');

// Obtener productos
router.get('/', getAllProducts);

router.get('/:id', async (req, res) => {
  try {
    const producto = await Product.findById(req.params.id);
    if (!producto) return res.status(404).json({ error: 'No encontrado' });
    res.json(producto);
  } catch (err) {
    res.status(500).json({ error: 'Error al buscar producto' });
  }
});

module.exports = router;
