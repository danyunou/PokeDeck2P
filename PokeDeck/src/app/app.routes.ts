import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
        import('./components/catalogo/catalogo.component').then(m => m.CatalogoComponent),
  },

  {
    path: 'catalogo',
    loadComponent: () =>
        import('./components/catalogo/catalogo.component').then(m => m.CatalogoComponent),
  },
  {
    path: 'carrito',
    loadComponent: () =>
      import('./components/carrito/carrito.component').then(m => m.CarritoComponent),
  },
  {
    path: 'producto/:id',
    loadComponent: () =>
        import('./components/producto-detalle/producto-detalle.component').then(m => m.ProductoDetalleComponent),
  }
];
