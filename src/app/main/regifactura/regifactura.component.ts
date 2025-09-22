import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

@Component({
  selector: 'app-regifactura',
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './regifactura.component.html',
  styleUrl: './regifactura.component.css'
})
export class RegifacturaComponent {
  mostrarOpciones = false;

  opciones = {
    whatsapp: false,
    correo: false,
    descargar: false
  };

  guardarFactura() {
    this.mostrarOpciones = true;
  }

  aceptarOpciones() {
    console.log('Opciones seleccionadas:', this.opciones);
    // Aquí puedes manejar las acciones para cada opción marcada
  }
}
