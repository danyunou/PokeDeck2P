import { Injectable } from '@angular/core';
// Eliminamos la importación de HttpClient

const CARRO_KEY = 'carrito'; // Clave fija para localStorage

@Injectable({
  providedIn: 'root'
})
export class CarritoService {

  // Eliminamos la inyección de HttpClient del constructor
  constructor() { }

  // 1. OBTENER CARRO DEL LOCAL STORAGE
  obtenerCarrito(): any[] {
    // Usamos la clave fija 'CARRO_KEY' para consistencia
    const carritoJson = localStorage.getItem(CARRO_KEY);
    return carritoJson ? JSON.parse(carritoJson) : [];
  }

  // 2. GUARDAR CARRO EN LOCAL STORAGE
  guardarCarrito(carrito: any[]): void {
    localStorage.setItem(CARRO_KEY, JSON.stringify(carrito));
  }
  
  // 3. AGREGAR PRODUCTO AL CARRO (Necesario para el catálogo)
  agregarProducto(producto: any): void {
    let carrito = this.obtenerCarrito();
    // Asumimos que los productos tienen un campo '_id' para identificación única
    const itemIndex = carrito.findIndex(item => item._id === producto._id);

    if (itemIndex > -1) {
      // Si el producto ya está, aumenta la cantidad
      carrito[itemIndex].cantidad = (carrito[itemIndex].cantidad || 1) + 1;
    } else {
      // Si el producto no está, agrégalo con cantidad 1
      carrito.push({
        ...producto,
        cantidad: 1 
      });
    }

    this.guardarCarrito(carrito);
  }

  // 4. CALCULAR TOTAL
  calcularTotal(carrito: any[]): number {
    return carrito.reduce((acc, item) => acc + item.precio * (item.cantidad || 1), 0);
  }

  // 5. VACIAR CARRITO
  vaciarCarrito(): void {
    localStorage.removeItem(CARRO_KEY);
  }
  
  // ELIMINADO: pagarConXML (la lógica de pago se maneja directamente en CarritoComponent con PayPal)
}
