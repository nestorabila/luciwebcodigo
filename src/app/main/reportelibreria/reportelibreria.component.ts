import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Ciudad } from 'src/app/model/ciudad';
import { Negocio } from 'src/app/model/negocio';
import { CuidadService } from 'src/app/servicio/ciudad.service';
import { NegocioService } from 'src/app/servicio/negocio.service';
import { AvatarModule } from 'primeng/avatar';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import { FieldsetModule } from 'primeng/fieldset';
import { SplitterModule } from 'primeng/splitter';
import { RolService } from 'src/app/servicio/rol.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-reportelibreria',
  standalone: true,
  imports: [CommonModule, FieldsetModule,AvatarModule,SplitterModule, ReactiveFormsModule, FormsModule],
   providers: [ConfirmationService, MessageService],
  templateUrl: './reportelibreria.component.html',
   styleUrls: ['./reportelibreria.component.css']
})
export class ReportelibreriaComponent {

  listaLibreria: Negocio[] = [];
  listaCiudad: Ciudad[]=[];
castToNegocioArray(value: unknown): Negocio[] {
  return value as Negocio[];
}

     constructor(private libreService: NegocioService, private ciudadService: CuidadService,
        private httpClient: HttpClient, private formBuilder: FormBuilder) {
       } 
modelCiudad() {
  this.ciudadService.ListarCuidad().subscribe((res) => {
    console.log('Lista de ciudades:', res); // <-- Log de verificación
    this.listaCiudad = res;
  });
}

modelLibreria() {
  const filtros: any = {};

  if (this.ciudadFiltro) {
    filtros.idciudad = this.ciudadFiltro;
  }
  if (this.nombreFiltro) {
    filtros.razon_social = this.nombreFiltro;
  }
  if (this.fechaDesdeFiltro) {
    filtros.desde = this.fechaDesdeFiltro;
  }
  if (this.fechaHastaFiltro) {
    filtros.hasta = this.fechaHastaFiltro;
  }

  this.libreService.ListarReporteNegocio(filtros).subscribe((res) => {
    console.log('Datos librerías:', res);
    this.listaLibreria = res;

    // Agrupación por ciudad
    this.libreriasPorCiudad = this.groupByCiudad(res);
  });
}

// Agrupar por ciudad


groupByCiudad(data: Negocio[]): Record<string, Negocio[]> {
  const grouped: Record<string, Negocio[]> = {};
  for (const item of data) {
    const nombreCiudad = item.ciudad?.nombre || 'Sin Ciudad';
    if (!grouped[nombreCiudad]) {
      grouped[nombreCiudad] = [];
    }
    grouped[nombreCiudad].push(item);
  }
  return grouped;
}


libreriasPorCiudad: Record<string, Negocio[]> = {};

ngOnInit(): void {
  this.modelCiudad();
  this.modelLibreria();
 }
 ciudadFiltro: string = '';
nombreFiltro: string = '';
fechaDesdeFiltro: string = '';
fechaHastaFiltro: string = '';

exportarExcel() {
  const wb = XLSX.utils.book_new();

  for (const [nombreCiudad, librerias] of Object.entries(this.libreriasPorCiudad)) {
    const datos = librerias.map((xdat, index) => ({
      '#': index + 1,
      'NIT': xdat.nit || 'S/N',
      'Razón Social': xdat.razon_social,
      'Teléfono': xdat.telefono || 'Sin teléfono',
      'Dirección': xdat.direccion || 'Sin dirección',
      'Cliente': `${xdat.persona?.nombre || ''} ${xdat.persona?.ap_paterno || ''} ${xdat.persona?.ap_materno || ''}`.trim() || 'Sin cliente',
      'Fecha': xdat.fecha ? new Date(xdat.fecha).toLocaleDateString() : 'Sin fecha',
      'Hora': xdat.hora || 'Sin hora'
    }));

    const hoja = XLSX.utils.json_to_sheet(datos);
    XLSX.utils.book_append_sheet(wb, hoja, nombreCiudad);
  }

  const fechaActual = new Date();
  const nombreArchivo = `Reporte_Librerias_${fechaActual.toLocaleDateString().replace(/\//g, '-')}.xlsx`;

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
  doc.text('REPORTE DE LIBRERÍAS', 105, 20, { align: 'center' });

  doc.setDrawColor(100);
  doc.line(15, 25, 195, 25);

  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  doc.text('Sistema: LUCIWEB', 15, 30);
  doc.text('Generado por: Norma Maizares', 15, 35);
  doc.text(`Fecha: ${fechaTexto}`, 150, 30);
  doc.text(`Hora: ${horaTexto}`, 150, 35);

  const ciudadNombre = this.obtenerNombreCiudad(this.ciudadFiltro);
  const textoFiltros = `Filtros - Ciudad: ${ciudadNombre}  - Nombre: ${this.nombreFiltro || 'Todos'}  - Desde: ${this.fechaDesdeFiltro || '---'}  Hasta: ${this.fechaHastaFiltro || '---'}`;
  doc.setFontSize(9);
  doc.setTextColor(30, 30, 30);
  doc.text(textoFiltros, 15, 51);

  let y = 60;
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(9);
  doc.text('Este reporte contiene la lista detallada de librerías registradas.', 15, y);
  y += 6;

  const columnas = ['#', 'NIT', 'Razón Social', 'Teléfono', 'Dirección', 'Cliente', 'Fecha', 'Hora'];

  for (const ciudad of Object.entries(this.libreriasPorCiudad)) {
    const nombreCiudad = ciudad[0];
    const librerias = ciudad[1];

    // Encabezado ciudad
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.line(15, y, 195, y); y += 4;
    doc.text(`CIUDAD: ${nombreCiudad.toUpperCase()}`, 105, y, { align: 'center' }); y += 4;
    doc.line(15, y, 195, y); y += 6;

    const filas = librerias.map((xdat, index) => [
      index + 1,
      xdat.nit || 'S/N',
      xdat.razon_social,
      xdat.telefono || 'Sin teléfono',
      xdat.direccion || 'Sin dirección',
      `${xdat.persona?.nombre || ''} ${xdat.persona?.ap_paterno || ''} ${xdat.persona?.ap_materno || ''}`.trim() || 'Sin cliente',
      xdat.fecha ? new Date(xdat.fecha).toLocaleDateString() : 'Sin fecha',
  xdat.hora || 'Sin hora'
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

  doc.save(`Reporte_librerias_${fechaTexto.replace(/\//g, '-')}.pdf`);
}
obtenerNombreCiudad(codigo: string): string {
  const idCiudad = Number(codigo);
  const ciudad = this.listaCiudad.find(c => c.idciudad === idCiudad);
  return ciudad ? ciudad.nombre : 'Todas';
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