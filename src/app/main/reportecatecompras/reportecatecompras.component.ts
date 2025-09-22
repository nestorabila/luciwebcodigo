import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, ViewChild } from '@angular/core';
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
import { ChartOptions, ChartType, ChartDataset } from 'chart.js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { DetallePedido } from 'src/app/model/detalle-pedido';
import { Pedido } from 'src/app/model/pedido';
import { DetalleInsumoService } from 'src/app/servicio/detalle-insumo.service';
import { InsumoService } from 'src/app/servicio/insumo.service';
import { PedidoService } from 'src/app/servicio/pedido.service';
import { DetallePedidoService } from 'src/app/servicio/detalle-pedido.service';
import { NgChartsModule } from 'ng2-charts';
import { Insumo } from 'src/app/model/insumo';
import { DetalleInsumo } from 'src/app/model/detalle-insumo';
declare module 'jspdf' {
  interface jsPDF {
    lastAutoTable?: {
      finalY?: number;
    };
  }
}

@Component({
  selector: 'app-reportecatecompras',
   standalone: true,
    imports: [NgChartsModule,CommonModule, FieldsetModule,AvatarModule,SplitterModule, ReactiveFormsModule, FormsModule],
     providers: [ConfirmationService, MessageService],
  templateUrl: './reportecatecompras.component.html',
  styleUrl: './reportecatecompras.component.css'
})
export class ReportecatecomprasComponent {
modoDetalle: boolean = false;

idcompraFiltro!: number;
fechaDesdeFiltro: string = '';
fechaHastaFiltro: string = '';

listaCompra: Insumo[] = [];
todosDetalles: { [idcompra: number]: DetalleInsumo[] } = {};

constructor(
  private compraService: InsumoService,
  private detcompraService: DetalleInsumoService,
  private httpClient: HttpClient,
  private formBuilder: FormBuilder
) {}
public lineChartType: 'line' = 'line';
  public lineChartData: {
    labels: string[];
    datasets: ChartDataset<'line', number[]>[];
  } = {
    labels: [],
    datasets: []
  };

  public lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        position: 'top',
      },
    }
  };
graficarCompras(periodo: 'dia' | 'mes' = 'mes') {
    this.compraService.GraficarCompras(periodo).subscribe(data => {
      const etiquetas: string[] = [];
      const valores: number[] = [];

      data.forEach(item => {
        const fecha = new Date(item.periodo);
const opciones: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
etiquetas.push(fecha.toLocaleDateString('es-BO', opciones));

        valores.push(parseFloat(item.precio_total));
      });

      this.lineChartData = {
        labels: etiquetas,
        datasets: [
          {
            data: valores,
            label: 'Gasto Total Bs',
            tension: 0.4,
            borderColor: 'rgba(75,192,192,1)',
            backgroundColor: 'rgba(75,192,192,0.2)',
            fill: true,
          }
        ]
      };
    });
  }
  totalSemana: number = 0;
totalMes: number = 0;
totalGeneral: number = 0;

calcularTotales() {
  const hoy = new Date();
  const inicioSemana = new Date(hoy);
  inicioSemana.setDate(hoy.getDate() - hoy.getDay()); // Domingo
  const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1); // 1ro del mes

  this.totalSemana = 0;
  this.totalMes = 0;
  this.totalGeneral = 0;

  for (let compra of this.listaCompra) {
    const fechaCompra = new Date(compra.fecha);

   const total = compra.precio_total ?? 0;

    this.totalGeneral += total;

    if (fechaCompra >= inicioMes) {
      this.totalMes += total;
    }

    if (fechaCompra >= inicioSemana) {
      this.totalSemana += total;
    }
  }

  // Redondear a 2 decimales
  this.totalSemana = +this.totalSemana.toFixed(2);
  this.totalMes = +this.totalMes.toFixed(2);
  this.totalGeneral = +this.totalGeneral.toFixed(2);
}

ngOnInit(): void {
  this.modelCompra();
  this.graficarCompras('dia');
  this.calcularTotales();
}

proveedoresAgrupados: any[] = [];

modelCompra() {
  const params: any = {};

  if (this.idcompraFiltro) {
    params.nombre = this.idcompraFiltro;
  }

  if (this.fechaDesdeFiltro) {
    params.fechaDesde = this.fechaDesdeFiltro;
  }

  if (this.fechaHastaFiltro) {
    params.fechaHasta = this.fechaHastaFiltro;
  }

  this.compraService.ListarReporteCompra(params).subscribe((fall) => {
    this.listaCompra = fall.sort((a, b) => b.idcompra! - a.idcompra!);
    this.agruparPorProveedor();
    this.calcularTotales();
  });

  if (this.modoDetalle) {
    this.listarDetalleTodos();
  } else {
    this.todosDetalles = {};
  }
}

agruparPorProveedor() {
  const agrupado: { [key: string]: any[] } = {};

  for (let compra of this.listaCompra) {
    const nombre = compra.proveedor?.razon_social || 'Sin proveedor';
    if (!agrupado[nombre]) {
      agrupado[nombre] = [];
    }
    agrupado[nombre].push(compra);
  }

  // Convertimos a arreglo para recorrerlo en la plantilla
  this.proveedoresAgrupados = Object.entries(agrupado).map(([nombre, compras]) => ({
    proveedor: nombre,
    compras: compras
  }));
}


// Obtener todos los detalles agrupados por idpedido
listarDetalleTodos() {
  this.detcompraService.ListarDetalleCompra().subscribe((datos) => {
    this.todosDetalles = {};

    for (let d of datos) {
      if (!this.todosDetalles[d.idcompra!]) {
        this.todosDetalles[d.idcompra!] = [];
      }
      this.todosDetalles[d.idcompra!].push(d);
    }
  });
}
exportarPDF() {
  const doc = new jsPDF('l', 'mm', 'a4'); // orientación horizontal
const pageWidth = doc.internal.pageSize.getWidth();
const now = new Date();
const fechaHora = now.toLocaleString();

// Datos
const title = 'REPORTE DE SEGUIMIENTO DE COMPRAS Y DETALLES';
const subtitulo = 'Resumen de compras realizadas y sus respectivos detalles';
const sistema = 'Sistema LuciWeb';
const generadoPor = 'Generado por: Norma Maizares';
const precioTotal = this.listaCompra.reduce((acc, c) => acc + c.precio_total!, 0).toFixed(2);
const totalCompras = 'Precio total de compras: ' + precioTotal + ' Bs.';
const frase = 'Este reporte fue generado con fines de control y seguimiento de las compras registradas en el sistema.';

// Estilos
doc.setFont('helvetica', 'bold');
doc.setFontSize(18);
doc.text(title, pageWidth / 2, 18, { align: 'center' });

doc.setFont('helvetica', 'normal');
doc.setFontSize(12);
doc.text(subtitulo, pageWidth / 2, 25, { align: 'center' });

doc.setFont('helvetica', 'italic');
doc.setFontSize(10);
doc.text(frase, pageWidth / 2, 33, { align: 'center' });

// Datos adicionales a la derecha
const rightX = pageWidth - 20;
let rightY = 15;

doc.setFont('helvetica', 'normal');
doc.setFontSize(10);
doc.text(sistema, rightX, rightY, { align: 'right' });
doc.text(generadoPor, rightX, rightY + 7, { align: 'right' });

doc.text('Fecha y hora de generación:', rightX, rightY + 21, { align: 'right' });
doc.text(fechaHora, rightX, rightY + 28, { align: 'right' });
doc.text(totalCompras, rightX, rightY + 35, { align: 'right' });

// Línea separadora inferior
doc.setDrawColor(50); // línea sutil
doc.setLineWidth(0.3);
doc.line(10, 45, pageWidth - 10, 45);


 let finalY = 65; // Posición inicial debajo del encabezado

for (const grupo of this.proveedoresAgrupados) {
  // 1. Texto del proveedor
  doc.setFontSize(10);
  doc.setFont(undefined!, 'bold');
  doc.text(`Proveedor: ${grupo.proveedor}`, 10, finalY);

  finalY += 6;

  // 2. Encabezado y cuerpo de la tabla de compras por proveedor
  const headMain = [['#', 'Cod', 'Cantidad Total', 'Precio Total', 'Fecha Registro']];
  const bodyMain = grupo.compras.map((compra: { fecha: string | number | Date; idcompra: any; cantidad_total: any; precio_total: any; hora: any; }, index: number) => {
    const fechaLiteral = new Date(compra.fecha!).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    return [
      index + 1,
      `COD-${compra.idcompra}`,
      `${compra.cantidad_total} Uds.`,
      `${compra.precio_total} Bs.`,
      `${fechaLiteral} ${compra.hora || ''}`
    ];
  });

  autoTable(doc, {
    head: headMain,
    body: bodyMain,
    startY: finalY,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [230, 230, 230], textColor: 0 },
    theme: 'grid',
    margin: { left: 10, right: 10 }
  });

  finalY = doc.lastAutoTable!.finalY! + 2;

  // 3. Detalles si modoDetalle está activo
  if (this.modoDetalle) {
    for (const compra of grupo.compras) {
      const detalles = this.todosDetalles[compra.idcompra!];
      if (!detalles || detalles.length === 0) continue;

      doc.setFontSize(9);
      doc.setFont(undefined!, 'normal');
      doc.text(`Detalles de COD-${compra.idcompra}`, 12, finalY + 6);

      const headDetalle = [['Producto', 'Empaque', 'C-Unitario', 'Total Uds', 'P-Unitario', 'Subtotal', 'Obs.']];
      const bodyDetalle = detalles.map(det => [
        det.producto?.nombre || '—',
        `${det.cantidad_e} ${det.empaque?.nombre || ''}`,
        det.cantidad_u,
        `${det.cantidad_t} uds`,
        `${det.precio_u} Bs.`,
        `${det.precio_t} Bs.`,
        det.observacion || 'sin obs'
      ]);

      autoTable(doc, {
        head: headDetalle,
        body: bodyDetalle,
        startY: finalY + 10,
        styles: { fontSize: 7 },
        theme: 'striped',
        headStyles: { fillColor: [240, 240, 240], textColor: 0 },
        margin: { left: 12, right: 10 }
      });

      finalY = doc.lastAutoTable!.finalY! + 5;
    }
  }
}


  doc.save('reporte-compras.pdf');
}

exportarEXCEL() {
  const now = new Date();
  const fechaHora = now.toLocaleString();

  const title = 'REPORTE DE SEGUIMIENTO DE COMPRAS Y DETALLES';
  const subtitulo = 'Resumen de compras realizadas y sus respectivos detalles';
  const sistema = 'Sistema LuciWeb';
  const generadoPor = 'Generado por: Norma Maizares';
  const frase = 'Este reporte fue generado con fines de control y seguimiento de las compras registradas en el sistema.';
  const precioTotal = this.listaCompra.reduce((acc, c) => acc + c.precio_total!, 0).toFixed(2);

  // Encabezado personalizado como filas
  const encabezado: any[][] = [
    [title],
    [subtitulo],
    [frase],
    [],
    [sistema, '', '', '', generadoPor],
    ['Fecha y hora de generación:', fechaHora],
    ['Precio total de compras:', precioTotal + ' Bs.'],
    [],
    ['LISTA DE COMPRAS'],
    ['#', 'Cod', 'Proveedor', 'Cantidad Total', 'Precio Total', 'Fecha Registro']
  ];

  // Cuerpo de compras
  const cuerpoCompras = this.listaCompra.map((compra, index) => {
    const fechaLiteral = new Date(compra.fecha!).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    return [
      index + 1,
      `COD-${compra.idcompra}`,
      compra.proveedor?.razon_social || '—',
      `${compra.cantidad_total} Uds.`,
      `${compra.precio_total} Bs.`,
      `${fechaLiteral} ${compra.hora || ''}`
    ];
  });

  // Unimos encabezado y cuerpo
  let datosExcel: any[][] = [...encabezado, ...cuerpoCompras];

  // Agregamos los detalles si está en modoDetalle
  if (this.modoDetalle) {
    for (const [id, detalles] of Object.entries(this.todosDetalles)) {
      const compra = this.listaCompra.find(c => c.idcompra == Number(id));
      if (!compra) continue;

      datosExcel.push([]);
      datosExcel.push([`Detalles de COD-${compra.idcompra} - ${compra.proveedor?.razon_social || ''}`]);
      datosExcel.push(['Producto', 'Empaque', 'C-Unitario', 'Total Uds', 'P-Unitario', 'Subtotal', 'Obs.']);

      for (const det of detalles) {
        datosExcel.push([
          det.producto?.nombre || '—',
          `${det.cantidad_e} ${det.empaque?.nombre || ''}`,
          det.cantidad_u,
          `${det.cantidad_t} uds`,
          `${det.precio_u} Bs.`,
          `${det.precio_t} Bs.`,
          det.observacion || 'sin obs'
        ]);
      }
    }
  }

  // Crear hoja y libro Excel
  const worksheet = XLSX.utils.aoa_to_sheet(datosExcel);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Reporte Compras');

  // Exportar archivo
  const nombreArchivo = 'reporte-compras.xlsx';
  const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
  FileSaver.saveAs(blob, nombreArchivo);
}

  mostrarFiltros: boolean = false;

toggleFiltros(): void {
  this.mostrarFiltros = !this.mostrarFiltros;
}


mostrarFiltros1: boolean = false;

generarReporte(): void {
  this.mostrarFiltros1 = !this.mostrarFiltros1;
}

mostrarFiltros2: boolean = false;

gastos(): void {
  this.mostrarFiltros2 = !this.mostrarFiltros2;
}
}
