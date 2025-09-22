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
import { CatalogoService } from 'src/app/servicio/catalogo.service';

import { Catalogo } from 'src/app/model/catalogo';
import { Categoria } from 'src/app/model/categoria';
import { CategoriaService } from 'src/app/servicio/categoria.service';
import { Producto } from 'src/app/model/producto';
import { ProductoService } from 'src/app/servicio/producto.service';
@Component({
  selector: 'app-reporteproducto',
  imports: [CommonModule, FieldsetModule,AvatarModule,SplitterModule, ReactiveFormsModule, FormsModule],
       providers: [ConfirmationService, MessageService],
  templateUrl: './reporteproducto.component.html',
  styleUrl: './reporteproducto.component.css'
})
export class ReporteproductoComponent {
  get totalProductos(): number {
  return this.listaProducto.length;
}

get totalCategorias(): number {
  return this.listaCategoria.length;
}

listaCategoria: Categoria[]=[];
  listaProducto: Producto[]=[];
   constructor(private categoriaService: CategoriaService, private prodService: ProductoService, private httpClient: HttpClient, private formBuilder: FormBuilder) {} 
  modelCategoria() {
  this.categoriaService.ListarCategoria().subscribe((fall) => {
    this.listaCategoria = fall.filter(p => p.estado === 0);
    fall.sort((a, b) => b.idcategoria - a.idcategoria);
    
  });
}
ListaAgrupada: {
  [Categoria: string]: Producto[];
} = {};


modelProducto() {
  // Se mandan todos los filtros con valores explícitos (incluso 0 si corresponde)
  const params: any = {};

  if (this.tipoFiltro !== undefined && this.tipoFiltro !== '') {
    params.categoria = this.tipoFiltro;
  }

  if (this.nombreFiltro !== undefined && this.nombreFiltro !== '') {
    params.nombre = this.nombreFiltro;
  }


  if (this.fechaDesdeFiltro) {
    params.fechaDesde = this.fechaDesdeFiltro;
  }

  if (this.fechaHastaFiltro) {
    params.fechaHasta = this.fechaHastaFiltro;
  }

  this.prodService.ListarReporteProducto(params).subscribe((fall) => {
    this.listaProducto = fall
      .sort((a, b) => b.idproducto - a.idproducto);

    // Agrupación por Categoria y estado
    this.ListaAgrupada = this.listaProducto.reduce(
  (acc: Record<string, Producto[]>, catalogo: Producto) => {
    const nombreCategoria = catalogo.categoria?.nombre || 'Sin Categoría';

    if (!acc[nombreCategoria]) {
      acc[nombreCategoria] = [];
    }

    acc[nombreCategoria].push(catalogo);
    return acc;
  },
  {}
);

  });
}


  ngOnInit(): void {
  this.modelCategoria();
  this.modelProducto();
 }

tipoFiltro: string = '';
nombreFiltro: string = '';
fechaDesdeFiltro: string = '';
fechaHastaFiltro: string = '';

exportarPDF() {
  const doc = new jsPDF('landscape', 'pt', 'A4');
  const fechaActual = new Date();
  const fecha = fechaActual.toLocaleDateString();
  const hora = fechaActual.toLocaleTimeString();

  const pageWidth = doc.internal.pageSize.getWidth();

  // Título del reporte centrado
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  const titulo = 'REPORTE DE PRODUCTOS POR CATEGORÍA';
  const tituloWidth = doc.getTextWidth(titulo);
  doc.text(titulo, (pageWidth - tituloWidth) / 2, 40);

  // Subtítulos centrados
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const lines = [
    `Sistema: LUCIweb`,
    `Fecha de generación: ${fecha}`,
    `Hora: ${hora}`,
    `Generado por: Norma Maizares`
  ];

  let posY = 60;
  lines.forEach(line => {
    const lineWidth = doc.getTextWidth(line);
    doc.text(line, (pageWidth - lineWidth) / 2, posY);
    posY += 15;
  });

  // Separador centrado con margen 40 a cada lado
  doc.setLineWidth(0.5);
  doc.line(40, posY, pageWidth - 40, posY);

  posY += 15;

  // Recorremos cada categoría en la agrupación
  Object.keys(this.ListaAgrupada).forEach((categoria) => {
    doc.setFontSize(11);
    doc.setTextColor(40);
    doc.text(`CATEGORÍA: ${categoria.toUpperCase()}`, 40, posY);
    posY += 20;

    const productos = this.ListaAgrupada[categoria];
    const rows = productos.map((prod, index) => [
      (index + 1).toString(),
      prod.nombre,
      prod.descripcion || 'sin descripcion',
      prod.fecha ? new Date(prod.fecha).toLocaleDateString() : '',
      prod.hora || ''
    ]);

    autoTable(doc, {
      startY: posY,
      head: [['#', 'Nombre', 'Descripción', 'Fecha', 'Hora']],
      body: rows,
      styles: { fontSize: 8 },
      theme: 'grid',
      margin: { left: 40, right: 40 },
      didDrawPage: (data) => {
        posY = data.cursor!.y + 20;
      }
    });
  });

  // Frase de cierre formal centrada
  doc.setFontSize(9);
  doc.setTextColor(70);
  const cierre = 'Este reporte fue generado automáticamente por el sistema LUCIweb para fines informativos.';
  const cierreWidth = doc.getTextWidth(cierre);
  doc.text(cierre, (pageWidth - cierreWidth) / 2, posY);

  // Guardar PDF
  doc.save(`ReporteProductosPorCategoria_${fecha}.pdf`);
}
exportarExcel() {
  const fechaActual = new Date();
  const fechaStr = fechaActual.toLocaleDateString();
  const horaStr = fechaActual.toLocaleTimeString();

  // Creamos un libro de Excel nuevo
  const wb = XLSX.utils.book_new();

  // Datos para el encabezado (será hoja separada)
  const headerData = [
    ['REPORTE DE PRODUCTOS POR CATEGORÍA'],
    [],
    ['Sistema:', 'LUCIweb'],
    ['Fecha de generación:', fechaStr],
    ['Hora:', horaStr],
    ['Generado por:', 'Norma Maizares'],
    []
  ];

  // Añadimos hoja temporal para encabezado y luego las categorías
  const wsHeader = XLSX.utils.aoa_to_sheet(headerData);
  XLSX.utils.book_append_sheet(wb, wsHeader, 'Encabezado');

  // Por cada categoría creamos una hoja con productos
  Object.keys(this.ListaAgrupada).forEach(categoria => {
    const productos = this.ListaAgrupada[categoria];

    // Cabecera tabla
    const tablaHeader = [['#', 'Nombre', 'Descripción', 'Fecha', 'Hora']];

    // Filas de productos
    const tablaData = productos.map((prod, index) => [
      index + 1,
      prod.nombre,
      prod.descripcion || 'sin descripcion',
      prod.fecha ? new Date(prod.fecha).toLocaleDateString() : '',
      prod.hora || ''
    ]);

    // Combinamos encabezado y datos
    const hojaData = [
      [`CATEGORÍA: ${categoria.toUpperCase()}`],
      [],
      ...tablaHeader,
      ...tablaData
    ];

    const ws = XLSX.utils.aoa_to_sheet(hojaData);

    // Opcional: ajustar ancho columnas para mejor presentación
    const wscols = [
      { wch: 5 },   // #
      { wch: 30 },  // Nombre
      { wch: 50 },  // Descripción
      { wch: 15 },  // Fecha
      { wch: 15 }   // Hora
    ];
    ws['!cols'] = wscols;

    // Añadimos la hoja al libro con el nombre de la categoría (corta)
    XLSX.utils.book_append_sheet(wb, ws, categoria.substring(0, 30));
  });

  // Guardar archivo Excel
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/octet-stream' });
  FileSaver.saveAs(blob, `ReporteProductosPorCategoria_${fechaStr}.xlsx`);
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
