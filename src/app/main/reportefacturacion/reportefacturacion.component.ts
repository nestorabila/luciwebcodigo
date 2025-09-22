import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DetallePedido } from 'src/app/model/detalle-pedido';
import { Factura } from 'src/app/model/factura';
import { Pedido } from 'src/app/model/pedido';
import { CatalogoService } from 'src/app/servicio/catalogo.service';
import { CategoriaService } from 'src/app/servicio/categoria.service';
import { DetallePedidoService } from 'src/app/servicio/detalle-pedido.service';
import { FacturaService } from 'src/app/servicio/factura.service';
import { PedidoService } from 'src/app/servicio/pedido.service';
import { VentaService } from 'src/app/servicio/venta.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-reportefacturacion',
  imports: [  ReactiveFormsModule, FormsModule,   CommonModule],
       providers: [ConfirmationService, MessageService],
  templateUrl: './reportefacturacion.component.html',
  styleUrl: './reportefacturacion.component.css'
})
export class ReportefacturacionComponent {

          listaFactura: Factura[]=[];
          listaPedido: Pedido[]=[];
          listaDetallePedido: DetallePedido[]=[];
        
        
        constructor(private pedidoService: PedidoService, private ventaService: VentaService, private facturaSerivice: FacturaService, private cataService: CatalogoService,  private detPedidoService: DetallePedidoService,   private proveService: CatalogoService, private cateService: CategoriaService, private confirmationService: ConfirmationService, private messageService: MessageService) {
       
        }
   
// Nueva estructura: método de pago → estado → facturas
listaFacturaAgrupada: { 
  metodoPago: string, 
  estados: { estado: string, facturas: Factura[] }[] 
}[] = [];

agruparFacturasPorMetodoYEstado() {
  const grupos: { [mp: string]: { [estado: string]: Factura[] } } = {};

  this.listaFactura.forEach(f => {
    const mp = f.metodo_pago?.nombre ?? 'Sin Método';
    const estado = f.estado === 1 ? 'Activo' : 'Anulada';

    if (!grupos[mp]) grupos[mp] = {};
    if (!grupos[mp][estado]) grupos[mp][estado] = [];

    grupos[mp][estado].push(f);
  });

  this.listaFacturaAgrupada = Object.keys(grupos).map(mpKey => ({
    metodoPago: mpKey,
    estados: Object.keys(grupos[mpKey]).map(estKey => ({
      estado: estKey,
      facturas: grupos[mpKey][estKey]
    }))
  }));
}
personasPorRolEstado: {
  [rol: string]: {
    [estado: string]: Factura[];
  };
} = {};
// En tu modelFactura
modelFactura() {
  const params = {
    rol: this.rolFiltro || '',
    nombre: this.nombreFiltro || '',
    estado: this.estadoFiltro || '',
    fechaDesde: this.fechaDesdeFiltro || '',
    fechaHasta: this.fechaHastaFiltro || ''
  };
 
    this.facturaSerivice.ListarReporteFactura(params).subscribe((fall) => {

    this.listaFactura = fall;
    this.agruparFacturasPorMetodoYEstado();

this.personasPorRolEstado = this.listaFactura.reduce(
  (acc: Record<string, Record<string, Factura[]>>, persona: Factura) => {
    const nombreRol = persona.metodo_pago?.nombre || 'Sin Rol';
    const estadoStr = persona.estado === 1 ? 'Activo' : 'Anulado';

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

   modelPedido() {
    this.pedidoService.ListarPedido().subscribe((fall) => {
      console.log("lista factura:",fall);
      this.listaPedido = fall
    });
  }
   

  
  ObtenerPedido!: Pedido;
         modelDetallePedidoID() {
        if (this.ObtenerPedido) {
          this.detPedidoService.ListarDetallePedidoID(this.ObtenerPedido.idpedido!).subscribe((fall) => {
            this.listaDetallePedido= fall;
            console.log("detalle Pedidos obteniendo:: ", this.ObtenerPedido.hora, fall);
            
            
          });
        } else {
          console.warn('No hay para cargar');
        }
         }
     
          ngOnInit(): void {
          this.modelPedido()
          this.modelDetallePedidoID();
          this.modelFactura();
          }

exportarPDF() {
  const doc = new jsPDF('p', 'pt', 'a4');

  // Fecha y hora actual
  const fechaHora = new Date().toLocaleString();

  // Construcción de filas
  const columnas = [
    { header: 'Nro', dataKey: 'nro' },
    { header: 'Cliente', dataKey: 'cliente' },
    { header: 'Razón Social', dataKey: 'razon' },
    { header: 'Precio Venta', dataKey: 'precio' },
    { header: 'Fecha', dataKey: 'fecha' },
    { header: 'Hora', dataKey: 'hora' },
    { header: 'Registrado', dataKey: 'registrado' }
  ];

  const filas: any[] = [];
  let contador = 1;

  this.listaFacturaAgrupada.forEach(grupo => {
    filas.push({
      nro: { content: `Método de Pago: ${grupo.metodoPago}`, colSpan: 7, styles: { halign: 'left', fillColor: [220, 220, 220], fontStyle: 'bold' } }
    });

    grupo.estados.forEach(subgrupo => {
      filas.push({
        nro: { content: `Estado: ${subgrupo.estado}`, colSpan: 7, styles: { halign: 'left', fillColor: [240, 240, 240] } }
      });

      subgrupo.facturas.forEach(factura => {
        filas.push({
          nro: contador++,
          cliente: `${factura.pedido?.negocio?.persona?.nombre || ''} ${factura.pedido?.negocio?.persona?.ap_paterno || ''} ${factura.pedido?.negocio?.persona?.ap_materno || ''}`,
          razon: factura.pedido?.negocio?.razon_social || '',
          precio: `Bs. ${factura.precio_total}`,
          fecha: factura.fecha,
          hora: factura.hora,
          registrado: factura.persona_registrado
        });
      });
    });
  });

  autoTable(doc, {
    columns: columnas,
    body: filas,
    startY: 130, // dejar espacio al encabezado
    styles: { fontSize: 8 },
    theme: 'grid',
    didDrawPage: (data) => {
      // 🔹 Encabezado elegante
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('REPORTE DE SEGUIMIENTO DE VENTAS', doc.internal.pageSize.getWidth() / 2, 40, { align: 'center' });

      doc.setFontSize(11);
      doc.setFont('helvetica', 'italic');
      doc.text('“Estos son los reportes de las ventas según el seguimiento realizado”', doc.internal.pageSize.getWidth() / 2, 65, { align: 'center' });

      // Línea separadora debajo del encabezado
      doc.setDrawColor(0);
      doc.setLineWidth(0.5);
      doc.line(40, 75, doc.internal.pageSize.getWidth() - 40, 75);

      // Datos del sistema
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generado por: Sistema LiciWeb`, 40, 95);
      doc.text(`Fecha y Hora: ${fechaHora}`, 40, 110);

      // 🔹 Pie de página
      const pageCount = "1";
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.text(
        `Página ${data.pageNumber} de ${pageCount}`,
        doc.internal.pageSize.getWidth() - 40,
        doc.internal.pageSize.getHeight() - 20,
        { align: 'right' }
      );
    }
  });

  doc.save('reporte_seguimiento_ventas.pdf');
}

exportarExcel() {
  const wb = XLSX.utils.book_new();
  const ws_data: any[] = [];

  // Encabezado elegante (similar al PDF)
  ws_data.push(['REPORTE DE SEGUIMIENTO DE VENTAS']);
  ws_data.push(['Estos son los reportes de las ventas según el seguimiento realizado']);
  ws_data.push([`Generado por: Sistema LiciWeb`]);
  ws_data.push([`Fecha y Hora: ${new Date().toLocaleString()}`]);
  ws_data.push([]); // fila vacía antes de la tabla

  // Columnas
  ws_data.push(['Nro', 'Cliente', 'Razón Social', 'Precio Venta', 'Fecha', 'Hora']);

  let contador = 1;

  // Recorrer listaFacturaAgrupada y mantener agrupación
  this.listaFacturaAgrupada.forEach(grupo => {
    // Método de pago (fila con colspan visual: solo primera columna, luego vacías)
    ws_data.push([`Método de Pago: ${grupo.metodoPago}`, '', '', '', '', '']);

    grupo.estados.forEach(subgrupo => {
      // Estado
      ws_data.push([`Estado: ${subgrupo.estado}`, '', '', '', '', '']);

      // Facturas
      subgrupo.facturas.forEach(factura => {
        ws_data.push([
          contador++,
          `${factura.pedido?.negocio?.persona?.nombre || ''} ${factura.pedido?.negocio?.persona?.ap_paterno || ''} ${factura.pedido?.negocio?.persona?.ap_materno || ''}`,
          factura.pedido?.negocio?.razon_social || '',
          `Bs. ${factura.precio_total}`,
          factura.fecha,
          factura.hora
        ]);
      });
    });
  });

  // Crear hoja
  const ws = XLSX.utils.aoa_to_sheet(ws_data);

  // Opciones de ancho de columnas (opcional, para que se vea mejor)
  const wscols = [
    { wch: 5 },   // Nro
    { wch: 30 },  // Cliente
    { wch: 25 },  // Razón Social
    { wch: 15 },  // Precio Venta
    { wch: 12 },  // Fecha
    { wch: 10 }   // Hora
  ];
  ws['!cols'] = wscols;

  XLSX.utils.book_append_sheet(wb, ws, 'Reporte');
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  FileSaver.saveAs(new Blob([wbout], { type: 'application/octet-stream' }), 'reporte_seguimiento_ventas.xlsx');
}


rolFiltro: string = '';
nombreFiltro: string = '';
estadoFiltro: string = '';
fechaDesdeFiltro: string = '';
fechaHastaFiltro: string = '';








          descargarFactura(idfactura: number) {
  this.facturaSerivice.getFacturaPDF(idfactura).subscribe((blob) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `factura_${idfactura}.pdf`; // nombre del archivo
    a.click();
    window.URL.revokeObjectURL(url);
  }, error => {
    console.error('Error al descargar factura', error);
  });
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
