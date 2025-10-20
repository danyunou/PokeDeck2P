const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true,      // Obligatorio para cualquier producto
        trim: true           // Elimina espacios en blanco innecesarios
    },
    descripcion: String,
    precio: {
        type: Number,
        required: true,
        min: 0               // Asegura que el precio no sea negativo
    },
    imageUrl: {              // Campo claro para la URL de la imagen
        type: String,
        required: true
    },
    stock: {
        type: Number,
        default: 0,
        min: 0
    },
    // Campos específicos para categorizar los productos de PokeDeck
    category: {              // Ej: 'Carta Individual', 'Caja Sellada', 'Accesorios'
        type: String,
        required: true
    },
    set: String,             // Nombre del set (colección), crucial para el filtrado
    rarity: String,          // Ej: 'Común', 'Rara', 'Holo'
    
    // Puedes añadir más campos específicos como 'pokemonName', 'hp', etc. si es necesario
});

module.exports = mongoose.model('Product', productSchema);