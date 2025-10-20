import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductosService } from '../../services/productos.service';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CarritoService } from '../../services/carrito.service'; // <-- ¡IMPORTACIÓN AÑADIDA!

@Component({
  selector: 'app-catalogo',
  standalone: true,
  templateUrl: './catalogo.component.html',
  styleUrls: ['./catalogo.component.css'],
  imports: [CommonModule, FormsModule]
})
export class CatalogoComponent implements OnInit {
  productos: any[] = [];
  // Eliminado: rol: string = '';

  constructor(
    private productosService: ProductosService,
    private router: Router,
    private carritoService: CarritoService // <-- ¡INYECCIÓN AÑADIDA!
  ) {}

  ngOnInit(): void {
    // Eliminado: this.rol = localStorage.getItem('rol') || '';
    
    this.productosService.obtenerProductos().subscribe({
      next: data => {
        this.productos = data;
        console.log('Productos cargados:', this.productos);
      },
      error: err => console.error('Error al obtener productos', err)
    });
  }

  agregarAlCarrito(producto: any) {
    // La lógica de añadir y guardar ahora reside en el CarritoService.
    this.carritoService.agregarProducto(producto);
    console.log(`✅ Producto '${producto.nombre}' añadido al carrito.`);
  }

  irAlCarrito() {
    this.router.navigate(['/carrito']);
  }

  // Eliminado: irAInventario() y cerrarSesion()

  verMas(id: string) {
    this.router.navigate(['/producto', id]);
  }
}
