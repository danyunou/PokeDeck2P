const path = require('path');
const express = require('express');
const cors = require('cors');
const productsRouter = require('./routes/products');
const cartRoutes = require('./routes/cart'); 
require('./db/connection');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });


const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/pokedeck_db', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const app = express();
app.use(cors());
app.use(express.json());
app.use(require('cors')({ origin: 'http://localhost:4200' }));
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public'))); 

app.use('/productos', productsRouter);
app.use('/assets', express.static(path.resolve(__dirname, 'assets')));
app.use('/api/cart', cartRoutes);

app.use('/facturas', express.static(path.join(__dirname, 'facturas')));

const paypalRoutes = require('./routes/paypal');
app.use('/api/paypal', paypalRoutes);

const PORT = 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));