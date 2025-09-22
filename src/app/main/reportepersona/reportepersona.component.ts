import { Component } from '@angular/core';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FilterService, FilterMatchMode, ConfirmationService, MessageService } from 'primeng/api';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { NgxPaginationModule } from 'ngx-pagination';
import { AvatarModule } from 'primeng/avatar';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import { FieldsetModule } from 'primeng/fieldset';
import { InputSwitchModule } from 'primeng/inputswitch';
import { RadioButtonModule } from 'primeng/radiobutton';
import { SplitterModule } from 'primeng/splitter';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { HttpClient } from '@angular/common/http';
import { Persona } from 'src/app/model/persona';
import { CredencialService } from 'src/app/servicio/credencial.service';
import { PersonaService } from 'src/app/servicio/persona.service';
import { RolService } from 'src/app/servicio/rol.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-reportepersona',
   imports: [FieldsetModule,AvatarModule,SplitterModule, TooltipModule, InputSwitchModule, NgxPaginationModule,  RadioButtonModule, ReactiveFormsModule, FormsModule, InputTextModule, CommonModule, ConfirmPopupModule, ToastModule, ButtonModule],
       providers: [ConfirmationService, MessageService],
  templateUrl: './reportepersona.component.html',
  styleUrls: ['./reportepersona.component.css'],
})
export class ReportepersonaComponent {
 listaPersona: Persona[] = [];
   constructor(private PerService: PersonaService, private credeService: CredencialService,
     private rolService: RolService,  private httpClient: HttpClient, private formBuilder: FormBuilder) {
     } 
personasPorRolEstado: {
  [rol: string]: {
    [estado: string]: Persona[];
  };
} = {};

  modelPersona() {
  const params = {
    rol: this.rolFiltro || '',
    nombre: this.nombreFiltro || '',
    estado: this.estadoFiltro || '',
    fechaDesde: this.fechaDesdeFiltro || '',
    fechaHasta: this.fechaHastaFiltro || ''
  };

  this.PerService.ListarReportePersona(params).subscribe((fall) => {
   this.listaPersona = fall
  .filter(p => p.rol?.idrol !== 1)
  .sort((a, b) => b.idpersona - a.idpersona);

this.personasPorRolEstado = this.listaPersona.reduce(
  (acc: Record<string, Record<string, Persona[]>>, persona: Persona) => {
    const nombreRol = persona.rol?.nombre || 'Sin Rol';
    const estadoStr = persona.estado === 1 ? 'Activo' : 'Bloqueado';

    if (!acc[nombreRol]) {
      acc[nombreRol] = {};
    }
    if (!acc[nombreRol][estadoStr]) {
      acc[nombreRol][estadoStr] = [];
    }
    acc[nombreRol][estadoStr].push(persona);
    return acc;
  },
  {}
);



  });
}
rolFiltro: string = '';
nombreFiltro: string = '';
estadoFiltro: string = '';
fechaDesdeFiltro: string = '';
fechaHastaFiltro: string = '';

 ngOnInit(): void {
  this.modelPersona()
 }
exportarExcel() {
  const fechaActual = new Date();
  const fechaTexto = fechaActual.toLocaleDateString();
  const horaTexto = fechaActual.toLocaleTimeString();

  const rolNombre = this.obtenerNombreRol(this.rolFiltro);
  const estadoNombre = this.obtenerNombreEstado(this.estadoFiltro);

  const filtrosTexto = `Tipo de reporte:   Rol: ${rolNombre}   - buscador: ${this.nombreFiltro || 'Todos'}   - Estado: ${estadoNombre}   - Desde: ${this.fechaDesdeFiltro || '---'}   Hasta: ${this.fechaHastaFiltro || '---'}`;

  // Construir encabezado
  const encabezado = [
    ['REPORTE DE PERSONAS'],               // Título
    ['Sistema: LUCIWEB', '', '', '', '', `Fecha: ${fechaTexto}`, `Hora: ${horaTexto}`],  // Info general
    [filtrosTexto],                        // Filtros
    [''],                                  // Línea vacía
  ];

  // Obtener los datos desde la tabla HTML
  const tablaHtml = document.getElementById('tablaPersonas');
  const hojaTabla = XLSX.utils.table_to_sheet(tablaHtml);

  // Convertir encabezado a hoja
  const hojaEncabezado = XLSX.utils.aoa_to_sheet(encabezado);

  // Combinar celdas para título y filtros (ajustar según tus columnas)
  hojaEncabezado['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },  // Merge título
    { s: { r: 2, c: 0 }, e: { r: 2, c: 6 } },  // Merge filtros
  ];

  // Combinar hojas: añadir los datos después del encabezado
  const datos = XLSX.utils.sheet_to_json(hojaTabla, { header: 1 }) as any[][];
  XLSX.utils.sheet_add_aoa(hojaEncabezado, datos, { origin: -1 });  // origin -1 = añadir al final

  // Crear libro y guardar
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, hojaEncabezado, 'Reporte');

  const nombreArchivo = `Reporte_personas_${fechaTexto.replace(/\//g, '-')}.xlsx`;
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });

  FileSaver.saveAs(new Blob([excelBuffer], { type: 'application/octet-stream' }), nombreArchivo);
}


exportarPDF() {
  const doc = new jsPDF();
  const fechaActual = new Date();
  const fechaTexto = fechaActual.toLocaleDateString();
  const horaTexto = fechaActual.toLocaleTimeString();

  doc.setFontSize(16);
  doc.setTextColor(40, 40, 40);
  doc.text('REPORTE DE PERSONAS', 105, 20, { align: 'center' });

  doc.setDrawColor(100);
  doc.line(15, 25, 195, 25);

  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  doc.text('Sistema: LUCIWEB', 15, 30);
  doc.text('Generado por: Norma Maizares', 15, 35);
  doc.text(`Fecha: ${fechaTexto}`, 150, 30);
  doc.text(`Hora: ${horaTexto}`, 150, 35);

  const rolNombre = this.obtenerNombreRol(this.rolFiltro);
  const estadoNombre = this.obtenerNombreEstado(this.estadoFiltro);
  const textoFiltros = `Tipo de reporte:   Rol: ${rolNombre}   - buscador: ${this.nombreFiltro || 'Todos'}   - Estado: ${estadoNombre}   - Desde: ${this.fechaDesdeFiltro || '---'}   Hasta: ${this.fechaHastaFiltro || '---'}`;
  doc.setFontSize(9);
  doc.setTextColor(30, 30, 30);
  doc.text(textoFiltros, 15, 51);

  let y = 60;
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(9);
  doc.text('Este reporte contiene la lista detallada de personas registradas en el sistema.', 15, y);
  y += 6;

  const columnas = ['#', 'Cédula', 'Nombre', 'Contacto', 'Usuario', 'Dirección', 'Género', 'Fecha', 'Hora'];

  // Recorremos los datos como se ven en el HTML
  for (const rol of Object.entries(this.personasPorRolEstado)) {
    const rolNombre = rol[0];
    const estados = rol[1];

   // Cabecera de rol estilizada en PDF
doc.setFontSize(10);
doc.setTextColor(40, 40, 40);

// Línea arriba
doc.line(15, y, 195, y); // Línea horizontal de lado a lado
y += 4;

// Texto centrado
doc.text(`ROL: ${rolNombre.toUpperCase()}`, 105, y, { align: 'center' });
y += 4;

// Línea abajo
doc.line(15, y, 195, y); // Línea horizontal de lado a lado
y += 6; // Espaciado antes del siguiente contenido

    for (const estado of Object.entries(estados)) {
      const estadoNombre = estado[0];
      const personas = estado[1] as any[];

      // Cabecera de estado
      let estadoColor: number[] = [200, 200, 200];
      if (estadoNombre === 'Activo') estadoColor = [200, 255, 200];
      else if (estadoNombre === 'Bloqueado') estadoColor = [255, 200, 200];

      autoTable(doc, {
        startY: y,
        head: [[`Estado: ${estadoNombre}`]],
        body: [],
        theme: 'plain',
        styles: {
          
          textColor: [0, 0, 0],
          halign: 'left',
          fontStyle: 'bold'
        },
        headStyles: {
          
          textColor: [0, 0, 0],
          fontStyle: 'bold'
        }
      });
      y = (doc as any).lastAutoTable.finalY + 2;

      // Encabezados de tabla
      const filas = personas.map((xdat, index) => [
        index + 1,
        xdat.cedula,
        `${xdat.nombre} ${xdat.ap_paterno} ${xdat.ap_materno}`,
        `${xdat.telefono} ${xdat.correo}`,
        xdat.credencial?.usuario || 'Sin usuario',
        xdat.direccion || 'Sin dirección',
        xdat.genero === 'H' ? 'Hombre' : xdat.genero === 'M' ? 'Mujer' : 'Sin especificar',
        xdat.fecha,
        xdat.hora
      ]);

      autoTable(doc, {
        startY: y,
        head: [columnas],
        body: filas,
        styles: { fontSize: 7 },
        headStyles: { fillColor: [44, 62, 80], textColor: 255 },
      });
      y = (doc as any).lastAutoTable.finalY + 8;
    }
  }

  doc.save(`Reporte_personas_${fechaTexto.replace(/\//g, '-')}.pdf`);
}



obtenerNombreRol(codigo: string): string {
  switch (codigo) {
    case '2': return 'Cliente';
    case '3': return 'Responsable Ventas';
    case '4': return 'Producción';
    case '5': return 'Proveedor';
    default: return 'Todos';
  }
}

obtenerNombreEstado(codigo: string): string {
  switch (codigo) {
    case '1': return 'Activo';
    case '0': return 'Bloqueado';
    default: return 'Todos';
  }
}



  mostrarFiltros: boolean = false;

toggleFiltros(): void {
  this.mostrarFiltros = !this.mostrarFiltros;
}


mostrarFiltros1: boolean = false;

generarReporte(): void {
  this.mostrarFiltros1 = !this.mostrarFiltros1;
}

}