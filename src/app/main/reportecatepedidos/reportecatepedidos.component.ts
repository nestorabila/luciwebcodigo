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
import { ConfirmationService, MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { DetallePedido } from 'src/app/model/detalle-pedido';
import { Pedido } from 'src/app/model/pedido';
import { DetalleInsumoService } from 'src/app/servicio/detalle-insumo.service';
import { InsumoService } from 'src/app/servicio/insumo.service';
import { PedidoService } from 'src/app/servicio/pedido.service';
import { DetallePedidoService } from 'src/app/servicio/detalle-pedido.service';
import { NgChartsModule } from 'ng2-charts';



@Component({
  selector: 'app-reportecatepedidos',
  standalone: true,
    imports: [NgChartsModule,CommonModule, FieldsetModule,AvatarModule,SplitterModule, ReactiveFormsModule, FormsModule],
     providers: [ConfirmationService, MessageService],
  templateUrl: './reportecatepedidos.component.html',
  styleUrl: './reportecatepedidos.component.css'
})
export class ReportecatepedidosComponent {
  get totalPedidos(): number {
  return this.listaPedido.length;
}

get totalPendientes(): number {
  return this.listaPedido.filter(p => p.estado === 1).length;
}

get totalEnProceso(): number {
  return this.listaPedido.filter(p => p.estado === 2).length;
}

// Efectividad: porcentaje de pedidos completados o entregados sobre el total
get efectividad(): number {
  if (this.listaPedido.length === 0) return 0;
  const completados = this.listaPedido.filter(p => p.estado === 3 || p.estado === 4).length;
  return Math.round((completados / this.listaPedido.length) * 100);
}

listaPedidosProximos: Pedido[] = [];
chartData: any;
chartOptions: any;
cargarPedidosProximos() {
  this.pedidoService.ObtenerPedidosProximos().subscribe(res => {
    this.listaPedidosProximos = res;

    this.generarGrafico(); // luego definimos esta función
  });
}
generarGrafico() {
  const labels: string[] = [];
  const data: number[] = [];
  const backgroundColors: string[] = [];

  const hoy = new Date();

  this.listaPedidosProximos.forEach(pedido => {
    const fechaEntrega = new Date(pedido.fecha_entrega!);
    const diasFaltantes = Math.ceil((fechaEntrega.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));

    let color = '';
    if (diasFaltantes <= 0) {
      color = 'rgba(255, 0, 0, 0.8)';
    } else if (diasFaltantes <= 1) {
      color = 'rgba(255, 69, 0, 0.8)';
    } else if (diasFaltantes <= 3) {
      color = 'rgba(255, 165, 0, 0.8)';
    } else {
      color = 'rgba(0, 128, 0, 0.8)';
    }

    const nombre = pedido.negocio?.razon_social || pedido.persona_registrado;

    labels.push(nombre); // 🔥 Solo nombre o razón social, sin días
    data.push(5 - Math.min(diasFaltantes, 5));
    backgroundColors.push(color);
  });

  this.chartData = {
    labels,
    datasets: [{
      label: 'Urgencia de Entrega',
      data,
      backgroundColor: backgroundColors
    }]
  };

  this.chartOptions = {
    responsive: true,
    indexAxis: 'x',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context:any) => {
            const urgenciaMap: Record<number, string> = {
              0: 'Muy Lejos',
              1: 'Baja',
              2: 'Media',
              3: 'Alta',
              4: 'Crítica',
              5: 'Vencido'
            };
            const urgencia = urgenciaMap[context.parsed.y] || context.parsed.y;

            const pedidoIndex = context.dataIndex;
            const pedido = this.listaPedidosProximos[pedidoIndex];
            const fechaEntrega = new Date(pedido.fecha_entrega!);
            const hoy = new Date();
            const diasFaltantes = Math.ceil((fechaEntrega.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));

            return `Urgencia: ${urgencia} | Tiempo restante: ${diasFaltantes} día${Math.abs(diasFaltantes) === 1 ? '' : 's'}`;
          }
        }
      }
    },
    scales: {
      y: {
        title: { display: true, text: 'Urgencia' },
        ticks: {
          stepSize: 1,
          callback: (value: number) => {
            switch(value) {
              case 0: return 'Muy Lejos';
              case 1: return 'Baja';
              case 2: return 'Media';
              case 3: return 'Alta';
              case 4: return 'Crítica';
              case 5: return 'Vencido';
              default: return value;
            }
          }
        }
      }
    }
  };
}
getAvancePedido(idpedido: number): number {
  const detalles = this.todosDetalles[idpedido];

  if (!detalles || detalles.length === 0) return 0;

  const completados = detalles.filter(d => d.estado === 1).length;
  const total = detalles.length;

  const porcentaje = (completados / total) * 100;

  return Math.round(porcentaje); // Redondeamos para mostrar número limpio
}


modoDetalle: boolean = false;

nombreFiltro: string = '';
estadoFiltro: string = '';
fechaDesdeFiltro: string = '';
fechaHastaFiltro: string = '';

listaPedido: Pedido[] = [];
todosDetalles: { [idpedido: number]: DetallePedido[] } = {};

ListaAgrupada: { [estado: string]: Pedido[] } = {};

constructor(
  private pedidoService: PedidoService,
  private detpedidoService: DetallePedidoService,
  private httpClient: HttpClient,
  private formBuilder: FormBuilder
) {}

ngOnInit(): void {
  this.modelPedido();
  this.cargarPedidosProximos();
}

// Agrupar por estado y cargar detalles si se requiere
modelPedido() {
  const params: any = {};

  if (this.nombreFiltro) {
    params.nombre = this.nombreFiltro;
  }

  if (this.estadoFiltro) {
    params.estado = this.estadoFiltro;
  }

  if (this.fechaDesdeFiltro) {
    params.fechaDesde = this.fechaDesdeFiltro;
  }

  if (this.fechaHastaFiltro) {
    params.fechaHasta = this.fechaHastaFiltro;
  }

  this.pedidoService.ListarReportePedido(params).subscribe((fall) => {
    this.listaPedido = fall.sort((a, b) => b.idpedido! - a.idpedido!);

    this.ListaAgrupada = this.listaPedido.reduce((grupos: any, pedido: Pedido) => {
      let estadoTexto = '';

      switch (pedido.estado) {
        case 0: estadoTexto = 'Cancelado'; break;
        case 1: estadoTexto = 'Pendiente'; break;
        case 2: estadoTexto = 'En proceso'; break;
        case 3: estadoTexto = 'Completado'; break;
        case 4: estadoTexto = 'Entregado'; break;
        default: estadoTexto = 'Desconocido';
      }

      if (!grupos[estadoTexto]) {
        grupos[estadoTexto] = [];
      }

      grupos[estadoTexto].push(pedido);
      return grupos;
    }, {});

    // Si está activado el modo detalle, cargar detalles
    if (this.modoDetalle) {
      this.listarDetalleTodos();
    } else {
      this.todosDetalles = {};
    }
  });
}

// Obtener todos los detalles agrupados por idpedido
listarDetalleTodos() {
  this.detpedidoService.ListarDetallePedido().subscribe((datos) => {
    this.todosDetalles = {};

    for (let d of datos) {
      if (!this.todosDetalles[d.idpedido!]) {
        this.todosDetalles[d.idpedido!] = [];
      }
      this.todosDetalles[d.idpedido!].push(d);
    }
  });
}
getDiasRestantes(fechaEntrega: string | Date | null): number {
  if (!fechaEntrega) return 0;

  const hoy = new Date();

  // Asegurarse que sea Date (en caso sea string)
  const entrega = new Date(fechaEntrega);

  if (isNaN(entrega.getTime())) return 0; // si la fecha no es válida

  const diffMs = entrega.getTime() - hoy.getTime();
  const diffDias = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return diffDias > 0 ? diffDias : 0;
}

exportarExcel() {
  const workbook = XLSX.utils.book_new();

  Object.keys(this.ListaAgrupada).forEach((estado) => {
    const hoja: any[][] = [];

    // Encabezado general
    hoja.push([`ESTADO: ${estado.toUpperCase()}`]);
    hoja.push([
      '#',
      'Datos del Cliente (nombres y razón social)',
      'Cantidad Total',
      'Precio Total',
      'Fecha Hora Registro',
      'Fecha Entrega',
      'T-R',
      'Avance'
    ]);

    // Filas principales
    this.ListaAgrupada[estado].forEach((pedido, index) => {
      hoja.push([
        index + 1,
        `${pedido.negocio?.persona?.nombre || ''} ${pedido.negocio?.persona?.ap_paterno || ''} ${pedido.negocio?.persona?.ap_materno || ''} - (${pedido.negocio?.razon_social || ''})`.trim(),
        (pedido.cantidad_total! / 12) + ' docenas',
        pedido.precio_total + ' Bs',
        pedido.fecha ? new Date(pedido.fecha).toLocaleDateString() + ' ' + (pedido.hora || '') : 'Sin fecha',
        pedido.fecha_entrega ? new Date(pedido.fecha_entrega).toLocaleDateString() : 'Sin fecha',
        pedido.fecha_entrega ? this.getDiasRestantes(pedido.fecha_entrega) + ' días' : 'Sin fecha',
        this.modoDetalle && this.todosDetalles[pedido.idpedido!] ? this.getAvancePedido(pedido.idpedido!) + ' %' : '---',
      ]);

      // Agregar detalles si están disponibles
      if (this.modoDetalle && this.todosDetalles[pedido.idpedido!] && this.todosDetalles[pedido.idpedido!].length > 0) {
        hoja.push(['', 'Detalles del pedido:']);
        hoja.push([
          '', '#', 'Nombre', 'Descripción', 'Cantidad(U)', 'Precio(U)', 'Subtotal', 'Estado'
        ]);

        this.todosDetalles[pedido.idpedido!].forEach((det, i) => {
          hoja.push([
            '',
            i + 1,
            det.catalogo?.nombre || '',
            det.catalogo?.descripcion || '',
            det.cantidad,
            det.catalogo?.precio + ' Bs',
            det.precio_subtotal + ' Bs',
            det.estado === 1 ? 'completado' : 'pendiente',
          ]);
        });

        hoja.push(['']); // espacio después del detalle
      }
    });

    // Crear hoja y añadir al libro
    const ws = XLSX.utils.aoa_to_sheet(hoja);
    XLSX.utils.book_append_sheet(workbook, ws, estado.substring(0, 31)); // nombre limitado a 31 caracteres
  });

  // Generar archivo
  const fecha = new Date().toISOString().split('T')[0];
  const nombreArchivo = `ReportePedidos_${fecha}.xlsx`;
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

  FileSaver.saveAs(new Blob([excelBuffer], { type: 'application/octet-stream' }), nombreArchivo);
}

exportarPDF() {
  const doc = new jsPDF('landscape', 'pt', 'A4');
  const fechaActual = new Date();
  const fecha = fechaActual.toLocaleDateString();
  const hora = fechaActual.toLocaleTimeString();

const primaryColor = '#003366';
const secondaryColor = '#666666'; 

const pageWidth = doc.internal.pageSize.getWidth();
doc.setFontSize(16);
doc.setTextColor(primaryColor);
doc.setFont('helvetica', 'bold');
doc.text('Reporte de Seguimiento de Pedidos', pageWidth / 2, 40, { align: 'center' });
doc.setFontSize(11);
doc.setTextColor(secondaryColor);
doc.setFont('helvetica', 'normal');
doc.text(`Sistema: LUCIweb`, 40, 60);
doc.text(`Fecha de generación: ${fecha}`, pageWidth / 2, 75, { align: 'center' });
doc.text(`Hora: ${hora}`, pageWidth / 2, 90, { align: 'center' });
doc.text(`Generado por: Norma Maizares`, pageWidth - 40, 105, { align: 'right' });
doc.setDrawColor(0, 51, 102); 
doc.setLineWidth(1);
doc.line(40, 115, pageWidth - 40, 115);

let posY = 130;


 Object.keys(this.ListaAgrupada).forEach((estado) => {
  doc.setFontSize(11);
  doc.setTextColor(40);
  doc.text(`ESTADO: ${estado.toUpperCase()}`, 40, posY);
  posY += 15;

  // Definir anchos fijos para cada columna (en puntos)
  const columnWidths = {
    0: 10,   // #
    1: 210,  // Datos del Cliente
    2: 96,   // Cantidad Total
    3: 90,   // Precio Total
    4: 160,   // Fecha Hora Registro
    5: 100,   // Fecha Entrega
    6: 40,   // T-R (tiempo restante)
    7: 30,   // Avance
  };

  autoTable(doc, {
    startY: posY,
    head: [['#', 'Datos del Cliente (libreria)', 'Cantidad Total', 'Precio Total', 'Fecha,hora registro', 'Fecha Entrega', 'T-R', 'Avance']],
    body: [],
    styles: {
      fontSize: 8,
      overflow: 'ellipsize', // o 'linebreak' si quieres salto de línea
      cellPadding: 2,
    },
    columnStyles: Object.fromEntries(
      Object.entries(columnWidths).map(([key, width]) => [Number(key), { cellWidth: width }])
    ),
    theme: 'grid',
    margin: { left: 40, right: 40 },
  });

  posY += 20;

  this.ListaAgrupada[estado].forEach((pedido, index) => {
    autoTable(doc, {
      startY: posY,
      head: [],
      body: [[
        index + 1,
        `${pedido.negocio?.persona?.nombre || ''} ${pedido.negocio?.persona?.ap_paterno || ''} ${pedido.negocio?.persona?.ap_materno || ''} - (${pedido.negocio?.razon_social || ''})`.trim(),
        (pedido.cantidad_total! / 12) + ' docenas',
        pedido.precio_total + ' Bs',
        (pedido.fecha ? new Date(pedido.fecha).toLocaleDateString() + ' ' + (pedido.hora || '') : 'Sin fecha') + ' - ' + pedido.persona_registrado,
        pedido.fecha_entrega ? new Date(pedido.fecha_entrega).toLocaleDateString() : 'Sin fecha',
        pedido.fecha_entrega ? this.getDiasRestantes(pedido.fecha_entrega) + ' días' : 'Sin fecha',
        this.modoDetalle && this.todosDetalles[pedido.idpedido!] ? this.getAvancePedido(pedido.idpedido!) + ' %' : '---',
      ]],
      styles: {
        fontSize: 8,
        overflow: 'ellipsize', // recorta texto que no quepa
        cellPadding: 2,
      },
      columnStyles: Object.fromEntries(
        Object.entries(columnWidths).map(([key, width]) => [Number(key), { cellWidth: width }])
      ),
      theme: 'grid',
      margin: { left: 40, right: 40 },
      didDrawPage: (data) => {
        posY = data.cursor!.y + 5;
      }
    });

    if (this.modoDetalle && this.todosDetalles[pedido.idpedido!] && this.todosDetalles[pedido.idpedido!].length > 0) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`Detalles del pedido`, 40, posY);
      posY += 15;

      const rowsDetalles = this.todosDetalles[pedido.idpedido!].map((det, i) => [
        i + 1,
        det.catalogo?.nombre || '',
        det.catalogo?.descripcion || '',
        det.cantidad,
        det.catalogo?.precio + ' Bs',
        det.precio_subtotal + ' Bs',
        det.estado === 1 ? 'completado' : 'pendiente',
      ]);

      // Anchos para detalles, puedes ajustar si quieres
      const columnWidthsDetalles = {
        0: 10,
        1: 100,
        2: 180,
        3: 120,
        4: 130,
        5: 130,
        6: 80,
      };

      autoTable(doc, {
        startY: posY,
        head: [['#', 'Nombre', 'Descripcion', 'Cantidad(U)', 'Precio(U)', 'Subtotal', 'Estado']],
        body: rowsDetalles,
        styles: {
          fontSize: 7,
          overflow: 'ellipsize',
          cellPadding: 2,
        },
        columnStyles: Object.fromEntries(
          Object.entries(columnWidthsDetalles).map(([key, width]) => [Number(key), { cellWidth: width }])
        ),
        theme: 'striped',
        margin: { left: 40, right: 40 },
        didDrawPage: (data) => {
          posY = data.cursor!.y + 15;
        }
      });
    }

    posY += 10;
  });

  posY += 20;
});



  // Frase de cierre
  doc.setFontSize(9);
  doc.setTextColor(70);
  doc.text('Este reporte fue generado automáticamente por el sistema LUCIweb para fines informativos.', 40, posY);

  doc.save(`ReportePedidos_${fecha.replace(/\//g, '-')}.pdf`);
}

@ViewChild('graficoPedidos', { static: false }) graficoPedidosRef!: ElementRef;

generarInformePDF() {
  const doc = new jsPDF('landscape', 'pt', 'A4');
  const fecha = new Date().toLocaleDateString();
  const hora = new Date().toLocaleTimeString();

  const pageWidth = doc.internal.pageSize.getWidth();
  let posY = 40;

  // Título
  doc.setFontSize(16);
  doc.setTextColor('#003366');
  doc.setFont('helvetica', 'bold');
  doc.text('Informe Resumen de Pedidos', pageWidth / 2, posY, { align: 'center' });
  posY += 20;

  // Info general
  doc.setFontSize(10);
  doc.setTextColor(80);
  doc.setFont('helvetica', 'normal');
  doc.text(`Fecha: ${fecha}`, 40, posY);
  doc.text(`Hora: ${hora}`, pageWidth - 40, posY, { align: 'right' });
  posY += 20;

  // Dibujar resumen
  doc.setFontSize(11);
  doc.setTextColor(40);
  doc.text(`Total Pedidos: ${this.totalPedidos}-P`, 40, posY); posY += 15;
  doc.text(`Pendientes: ${this.totalPendientes}-P`, 40, posY); posY += 15;
  doc.text(`En proceso: ${this.totalEnProceso}-P`, 40, posY); posY += 15;
  doc.text(`Efectividad: ${this.efectividad} %`, 40, posY); posY += 25;

  // Capturar gráfico como imagen
  const canvasEl: HTMLCanvasElement = this.graficoPedidosRef?.nativeElement;

  if (canvasEl) {
    const imgData = canvasEl.toDataURL('image/png', 1.0);
    // Insertar imagen del gráfico
    const imgWidth = 400;
    const imgHeight = 200;
    const imgX = pageWidth - imgWidth - 40;
    const imgY = 100;

    doc.addImage(imgData, 'PNG', imgX, imgY, imgWidth, imgHeight);
  }

  // Mensaje final
  doc.setFontSize(9);
  doc.setTextColor(70);
  doc.text('Este informe fue generado automáticamente por el sistema LUCIweb.', 40, doc.internal.pageSize.getHeight() - 40);

  // Guardar
  doc.save(`InformeResumen_${fecha.replace(/\//g, '-')}.pdf`);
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

seguimiento(): void {
  this.mostrarFiltros2 = !this.mostrarFiltros2;
}

mostrarFiltros3: boolean = false;

resumen(): void {
  this.mostrarFiltros3 = !this.mostrarFiltros3;
}
}
