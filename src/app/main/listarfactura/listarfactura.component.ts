import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, QueryList, ViewChildren } from '@angular/core';
import { ReactiveFormsModule, FormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { ConfirmationService, MenuItem, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { Categoria } from 'src/app/model/categoria';

import { CategoriaService } from 'src/app/servicio/categoria.service';

import { SplitButton } from 'primeng/splitbutton';
import { MenuModule } from 'primeng/menu';
import { Dialog } from 'primeng/dialog';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { FieldsetModule } from 'primeng/fieldset';
import { AvatarModule } from 'primeng/avatar';
import { SplitterModule } from 'primeng/splitter';
import { NgxPaginationModule } from 'ngx-pagination';
import { Catalogo } from 'src/app/model/catalogo';
import { DetallePedido } from 'src/app/model/detalle-pedido';
import { Negocio } from 'src/app/model/negocio';
import { Pedido } from 'src/app/model/pedido';
import { CatalogoService } from 'src/app/servicio/catalogo.service';
import { DetallePedidoService } from 'src/app/servicio/detalle-pedido.service';
import { NegocioService } from 'src/app/servicio/negocio.service';
import { PedidoService } from 'src/app/servicio/pedido.service';
import { InputSwitchModule } from 'primeng/inputswitch';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { VentaService } from 'src/app/servicio/venta.service';
import { FacturaService } from 'src/app/servicio/factura.service';
import { Factura } from 'src/app/model/factura';
import { MetodoPago } from 'src/app/model/metodo-pago';
import { PuntoVenta } from 'src/app/model/punto-venta';
interface Column {
  field: string;
  header: string;
}
@Component({
  selector: 'app-listarfactura',
  imports: [ProgressSpinnerModule, Dialog, NgxPaginationModule, SplitterModule, InputSwitchModule, FieldsetModule,AvatarModule,ConfirmDialog , MenuModule, ToastModule, ReactiveFormsModule, FormsModule,  InputTextModule, CommonModule, ConfirmPopupModule, ToastModule, ButtonModule],
     providers: [ConfirmationService, MessageService],
  templateUrl: './listarfactura.component.html',
  styleUrl: './listarfactura.component.css'
})
export class ListarfacturaComponent {

  
    pag= 1;
      mostrarDetalle = false;
      toggleDetalle() {
        this.mostrarDetalle = !this.mostrarDetalle;
      }
        listaFactura: Factura[]=[];
        listaMetodoPago: MetodoPago[]=[];
        listaPuntoVenta: PuntoVenta[]=[];
        listaPedido: Pedido[]=[];
        listaDetallePedido: DetallePedido[]=[];
      
          facturaForm: any = new FormGroup({
              idfactura: new FormControl(''),
              fecha: new FormControl(''),
              hora: new FormControl(''),
              cuf:  new FormControl(''),
              pedido:  new FormControl('', Validators.required),
              metodo_pago:  new FormControl('' , Validators.required),
            })
      constructor(private ventaService: VentaService, private facturaSerivice: FacturaService, private cataService: CatalogoService, private negocioService: NegocioService, private NegocioService: NegocioService, private PedidoService: PedidoService, private detPedidoService: DetallePedidoService,   private proveService: CatalogoService, private cateService: CategoriaService, private confirmationService: ConfirmationService, private messageService: MessageService) {
     
      }
 

  
  loading: boolean = false;
     modelPedido() {
  this.loading = true;
  this.PedidoService.ListarPedido().subscribe((fall) => {
    this.listaPedido = fall
      .filter(a => a.estado === 3)
      .sort((a, b) => b.idpedido! - a.idpedido!); 
    this.loading = false;
  });
}

    modelMeotodoPago() {
  this.ventaService.ListarMetodoPago().subscribe((fall) => {
    this.listaMetodoPago = fall
  });
}
    
modelPuntoVenta() {
  this.ventaService.ListarPuntoVenta().subscribe((fall) => {
    console.log("lista puno venta:",fall);
    
    this.listaPuntoVenta = fall
  });
}
 
modelFactura() {
  this.facturaSerivice.ListarFactura().subscribe((fall) => {
    console.log("lista factura:",fall);
    this.listaFactura = fall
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
          const token = localStorage.getItem('token');
        this.modelPedido();
        this.modelDetallePedidoID();
        this.modelFactura();
        this.modelMeotodoPago();
        this.modelPuntoVenta();
        }
// ListarfacturaComponent.ts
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

xper!:any;
registrarFactura() {
  const nombrePersona = localStorage.getItem('nombreCompleto') || 'Desconocido';
  const pedidoSeleccionado = this.facturaForm.get('pedido')?.value as Pedido;
  const metodoPagoSeleccionado = this.facturaForm.get('metodo_pago')?.value as MetodoPago;
      const fecha = new Date();
      const hora = fecha.toTimeString().split(' ')[0];
      
    this.xper = {
      pedido: pedidoSeleccionado,
      metodo_pago: metodoPagoSeleccionado,
      punto_venta: this.listaPuntoVenta[0], 
      persona_registrado: nombrePersona,
      fecha: fecha,
      hora: hora,
      estado: 1,
    },

    this.facturaSerivice.RegistrarFactura(this.xper)
      .subscribe(() => {
        this.modelFactura();
        this.modelPedido();
        this. guardarRegistro();
        this.facturaForm.reset();
      });
  }

filtro: string = ''; 
  buscarVenta() {
    if (this.filtro.trim()) {
      this.facturaSerivice.buscarFactura(this.filtro).subscribe((result) => {
        this.listaFactura = result;
      });
    } else {
      this.modelFactura(); // Si el filtro está vacío, recargar todas las personas
    }

  }
   perInfo = '';
    eliminarNegocio!: Factura;
    vistaEliminar(fall: Factura ){
      this.perInfo = fall.pedido?.negocio?.persona?.nombre!;
      this.eliminarNegocio = fall;
      
    }
  
    AnularFactura() {
    if (this.eliminarNegocio && this.eliminarNegocio.idfactura) {
      this.facturaSerivice.AnularFactura(this.eliminarNegocio.idfactura).subscribe({
        next: () => {
         this.modelFactura();
          this.messageService.add({
            severity: 'success',
            summary: '¡Anulacion exitosa!',
            detail: `${this.perInfo} Venta anulada correctamente.`,
            life: 3000
          });
        },
       
      });
    }
  }
  
  confirm2(event: Event) {
          this.confirmationService.confirm({
              target: event.target as EventTarget,
             message: `¿Estás seguro de anular la venta de: ${this.perInfo}?`,
              header: 'Confirmar Anulacion',
              icon: 'pi pi-info-circle',
              rejectLabel: 'Cancel',
              rejectButtonProps: {
                  label: 'Cancelar',
                  severity: 'secondary',
                  outlined: true,
              },
              acceptButtonProps: {
                  label: 'Anular',
                  severity: 'danger',
              },
  
              accept: () => {
                this.AnularFactura(); 
                
               },
             reject: () => {
                this.messageService.add({severity: 'warn', summary: 'Operación cancelada', detail: `No se eliminó ${this.perInfo}.`,
             life: 3000
             });
              }
  
          });
      }


 visible: boolean = false;
  
      showDialog() {
          this.visible = true;
      }
  
      guardarRegistro() {
    this.visible = false;
    this.messageService.add({
      severity: 'success',
      summary: 'Guardado',
      detail: 'El registro fue guardado exitosamente.',
      life: 3000
    });
  }
  
  cancelarRegistro() {
    this.visible = false;
    this.messageService.add({
      severity: 'info',
      summary: 'Cancelado',
      detail: 'No se realizó ninguna operación.',
      life: 3000
    });
        
  }

    
 mostrarFiltros: boolean = false;

toggleFiltros(): void {
  this.mostrarFiltros = !this.mostrarFiltros;
}
  
}
