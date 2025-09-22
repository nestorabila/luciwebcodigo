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

@Component({
  selector: 'app-reportecatecatalogo',
  standalone: true,
    imports: [CommonModule, FieldsetModule,AvatarModule,SplitterModule, ReactiveFormsModule, FormsModule],
     providers: [ConfirmationService, MessageService],
  templateUrl: './reportecatecatalogo.component.html',
  styleUrl: './reportecatecatalogo.component.css'
})
export class ReportecatecatalogoComponent {
   
  listaCategoria: Categoria[]=[];
  listaCatalogo: Catalogo[]=[];
   constructor(private categoriaService: CategoriaService, private cataService: CatalogoService, private httpClient: HttpClient, private formBuilder: FormBuilder) {} 
  modelCategoria() {
  this.categoriaService.ListarCategoria().subscribe((fall) => {
    this.listaCategoria = fall.filter(p => p.estado === 1);
    fall.sort((a, b) => b.idcategoria - a.idcategoria);
    
  });
}
ListaAgrupada: {
  [Categoria: string]: {
    [estado: string]: Catalogo[];
  };
} = {};

modelCatalogo() {
  // Se mandan todos los filtros con valores explícitos (incluso 0 si corresponde)
  const params: any = {};

  if (this.tipoFiltro !== undefined && this.tipoFiltro !== '') {
    params.categoria = this.tipoFiltro;
  }

  if (this.nombreFiltro !== undefined && this.nombreFiltro !== '') {
    params.nombre = this.nombreFiltro;
  }

  if (this.estadoFiltro !== undefined && this.estadoFiltro !== '') {
    params.estado = this.estadoFiltro;
  }

  if (this.destacadoFiltro !== undefined && this.destacadoFiltro !== '') {
    params.destacado = this.destacadoFiltro;
  }

  if (this.fechaDesdeFiltro) {
    params.fechaDesde = this.fechaDesdeFiltro;
  }

  if (this.fechaHastaFiltro) {
    params.fechaHasta = this.fechaHastaFiltro;
  }

  this.cataService.ListarReporteCatalogo(params).subscribe((fall) => {
    this.listaCatalogo = fall
      .sort((a, b) => b.idcatalogo - a.idcatalogo);

    // Agrupación por Categoria y estado
    this.ListaAgrupada = this.listaCatalogo.reduce(
      (acc: Record<string, Record<string, Catalogo[]>>, catalogo: Catalogo) => {
        const nombreCategoria = catalogo.categoria?.nombre || 'Sin Categoría';
        const estadoTexto = catalogo.estado === 1 ? 'Activo' : 'Inactivo';

        if (!acc[nombreCategoria]) {
          acc[nombreCategoria] = {};
        }

        if (!acc[nombreCategoria][estadoTexto]) {
          acc[nombreCategoria][estadoTexto] = [];
        }

        acc[nombreCategoria][estadoTexto].push(catalogo);
        return acc;
      },
      {}
    );
  });
}

// Total general de catálogos
get totalCatalogos(): number {
  return this.listaCatalogo.length;
}

// Total de catálogos activos
get catalogosActivos(): number {
  return this.listaCatalogo.filter(c => c.estado === 1).length;
}

// Total de catálogos inactivos
get catalogosInactivos(): number {
  return this.listaCatalogo.filter(c => c.estado === 0).length;
}

// Total de categorías
get totalCategorias(): number {
  return this.listaCategoria.length;
}

// Total de catálogos destacados
get catalogosDestacados(): number {
  return this.listaCatalogo.filter(c => c.destacado === 1).length;
}

// Total de catálogos no destacados
get catalogosNoDestacados(): number {
  return this.listaCatalogo.filter(c => c.destacado === 0).length;
}

  ngOnInit(): void {
  this.modelCategoria();
  this.modelCatalogo();
 }

tipoFiltro: string = '';
estadoFiltro: string= '';
destacadoFiltro: string='';
nombreFiltro: string = '';
fechaDesdeFiltro: string = '';
fechaHastaFiltro: string = '';




exportarExcel() {
  const fechaActual = new Date();
  const fecha = fechaActual.toLocaleDateString();
  const hora = fechaActual.toLocaleTimeString();

  const workbook: XLSX.WorkBook = XLSX.utils.book_new();
  const allData: any[][] = [];

  // Encabezado del reporte
  allData.push(['REPORTE DE CATÁLOGO']);
  allData.push([]);
  allData.push([`Sistema: LUCIweb`]);
  allData.push([`Fecha de generación: ${fecha}`]);
  allData.push([`Hora: ${hora}`]);
  allData.push([`Generado por: Norma Maizares`]);
  allData.push([]);
  allData.push([]);

  // Recorrer categorías
  Object.keys(this.ListaAgrupada).forEach((categoria) => {
    allData.push([`CATEGORÍA: ${categoria.toUpperCase()}`]);

    const estados = this.ListaAgrupada[categoria];
    Object.keys(estados).forEach((estado) => {
      allData.push([`Estado: ${estado}`]);

      // Encabezado de columnas
      allData.push(['#', 'Nombre', 'Descripción', 'Precio (U)', 'Fecha', 'Hora']);

      // Filas de productos
      estados[estado].forEach((item: any, index: number) => {
        allData.push([
          index + 1,
          item.destacado === 1 ? `${item.nombre}  ::destacado::` : item.nombre,
          item.descripcion || 'sin descripción',
          `${item.precio} Bs.`,
          item.fecha,
          item.hora
        ]);
      });

      allData.push([]);
    });

    allData.push([]);
  });

  // Frase final
  allData.push(['Este reporte fue generado automáticamente por el sistema LUCIweb para fines informativos.']);

  // Crear hoja y archivo
  const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(allData);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Reporte');

  const nombreArchivo = `ReporteCatalogo_${fecha.replace(/\//g, '-')}.xlsx`;
  const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const data: Blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
  FileSaver.saveAs(data, nombreArchivo);
}
exportarPDF() {
  const doc = new jsPDF('landscape', 'pt', 'A4');
  const fechaActual = new Date();
  const fecha = fechaActual.toLocaleDateString();
  const hora = fechaActual.toLocaleTimeString();

  // Título del reporte
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('REPORTE DE CATÁLOGO ', 40, 40);

  // Subtítulo
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Sistema: LUCIweb`, 40, 60);
  doc.text(`Fecha de generación: ${fecha}`, 40, 75);
  doc.text(`Hora: ${hora}`, 40, 90);
  doc.text(`Generado por: Norma Maizares`, 40, 105); // Puedes usar usuario dinámico

  // Separador
  doc.setLineWidth(0.5);
  doc.line(40, 115, doc.internal.pageSize.getWidth() - 40, 115);

  let posY = 130;

  // Recorrer categorías
  Object.keys(this.ListaAgrupada).forEach((categoria) => {
    doc.setFontSize(11);
    doc.setTextColor(40);
    doc.text(`CATEGORÍA: ${categoria.toUpperCase()}`, 40, posY);
    posY += 10;

    const estados = this.ListaAgrupada[categoria];
    Object.keys(estados).forEach((estado) => {
      doc.setFontSize(10);
      doc.setTextColor(60);
      doc.text(`Estado: ${estado}`, 50, posY);
      posY += 5;

      // Encabezado de columnas y datos con '::destacado::' si aplica
      const rows = estados[estado].map((item, index) => [
        index + 1,
        item.destacado === 1 ? `${item.nombre}  ::destacado::` : item.nombre,
        item.descripcion || 'sin descripción',
        `${item.precio} Bs.`,
        item.fecha,
        item.hora
      ]);

      autoTable(doc, {
        startY: posY,
        head: [['#', 'Nombre', 'Descripción', 'Precio (U)', 'Fecha', 'Hora']],
        body: rows,
        styles: { fontSize: 8 },
        theme: 'grid',
        margin: { left: 50, right: 40 },
        didDrawPage: (data: any) => {
          posY = data.cursor.y + 20;
        }
      });
    });
  });

  // Frase de cierre formal
  doc.setFontSize(9);
  doc.setTextColor(70);
  doc.text('Este reporte fue generado automáticamente por el sistema LUCIweb para fines informativos.', 40, posY);

  // Guardar PDF
  doc.save(`ReporteCatalogo_${fecha}.pdf`);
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
