import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CarritoService } from '../../services/carrito.service';

declare global {
  interface Window { paypal?: any; }
}

@Component({
  selector: 'app-carrito',
  standalone: true,
  templateUrl: './carrito.component.html',
  styleUrls: ['./carrito.component.css'],
  imports: [CommonModule, FormsModule]
})
export class CarritoComponent implements OnInit, OnDestroy {
  carrito: any[] = [];
  total = 0;
  mostrarPayPal = false;
  private paypalScript?: HTMLScriptElement;

  constructor(private router: Router, private carritoService: CarritoService) {}

  ngOnInit() {
    this.carrito = this.carritoService.obtenerCarrito();
    this.total = this.carritoService.calcularTotal(this.carrito);
    if (this.carrito.length > 0 && this.total > 0) {
      this.iniciarPago();
    }
  }

  ngOnDestroy(): void {
    // Limpia el script para evitar dobles cargas al navegar
    if (this.paypalScript && this.paypalScript.parentNode) {
      this.paypalScript.parentNode.removeChild(this.paypalScript);
    }
  }

  aumentar(item: any) {
    if (item.cantidad < item.stock) {
      item.cantidad++;
      this.actualizar();
    }
  }

  disminuir(item: any) {
    if (item.cantidad > 1) {
      item.cantidad--;
      this.actualizar();
    }
  }

  eliminar(item: any) {
    this.carrito = this.carrito.filter(p => p.id !== item.id);
    this.actualizar();
  }

  vaciarCarrito() {
    this.carrito = [];
    this.actualizar();
  }

  actualizar() {
    this.carritoService.guardarCarrito(this.carrito);
    this.total = this.carritoService.calcularTotal(this.carrito);
  }

  volver() {
    this.router.navigate(['/catalogo']);
  }

  private async loadPaypalSdk(): Promise<void> {
    if (window.paypal) return; // ya cargado

    // toma el clientId de tu backend
    const res = await fetch('http://localhost:3000/api/paypal/client-id');
    if (!res.ok) throw new Error('No se pudo obtener el Client ID de PayPal');
    const { clientId } = await res.json();

    return new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      // intent=capture debe coincidir con tu backend
      script.src = `https://www.sandbox.paypal.com/sdk/js?client-id=${clientId}&currency=USD&intent=capture`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Fallo al cargar el SDK de PayPal'));
      document.body.appendChild(script);
      this.paypalScript = script;
    });
  }

  async iniciarPago() {
    if (this.total <= 0) {
      console.warn('Total cero o inválido; no se inicia PayPal.');
      return;
    }

    this.mostrarPayPal = true;

    try {
      await this.loadPaypalSdk();

      // pequeña espera para asegurar que el contenedor esté en el DOM
      setTimeout(() => {
        window.paypal!.Buttons({
          createOrder: async () => {
            const res = await fetch('http://localhost:3000/api/paypal/create-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ total: this.total })
            });

            if (!res.ok) {
              const txt = await res.text();
              console.error('create-order falló:', txt);
              throw new Error('No se pudo crear la orden en el servidor');
            }

            const data = await res.json();
            if (!data?.id) {
              console.error('Respuesta inesperada de create-order:', data);
              throw new Error('El servidor no devolvió un orderID');
            }
            return data.id; // <- PayPal espera un string orderID aquí
          },

          onApprove: async (data: any) => {
            // data.orderID viene del SDK
            const res = await fetch('http://localhost:3000/api/paypal/capture-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderID: data.orderID,
                cart: this.carrito,
                customerInfo: 'Cliente Anónimo'
              })
            });

            if (!res.ok) {
              const txt = await res.text();
              console.error('capture-order falló:', txt);
              throw new Error('No se pudo capturar la orden o generar la factura');
            }

            const response = await res.json();
            console.log('✅ Pago exitoso y factura generada', response);

            // Limpieza del carrito
            this.carrito = [];
            localStorage.removeItem('carrito');
            this.actualizar();

            // descarga de la factura
            if (response?.factura) {
              const url = `http://localhost:3000/facturas/${response.factura}`;
              const a = document.createElement('a');
              a.href = url;
              a.download = response.factura;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
            }
          },

          onError: (err: any) => {
            console.error('PayPal onError:', err);
            alert('Ocurrió un error con PayPal. Revisa la consola para más detalles.');
          },

          onCancel: (data: any) => {
            console.warn('Pago cancelado:', data);
          }

        }).render('#paypal-button-container');
      }, 150);
    } catch (e: any) {
      console.error(e);
      alert(e.message || 'Error al iniciar el pago');
    }
  }
}
