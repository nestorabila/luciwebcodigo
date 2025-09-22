import { MetodoPago } from "./metodo-pago";
import { Pedido } from "./pedido";
import { PuntoVenta } from "./punto-venta";

export interface Factura {
    idfactura: number,
	cuf: string,
	fecha: Date,
	hora: string,
	persona_registrado: string,
	qr: string,
	estado: number,
	pedido?: Pedido,
	metodo_pago?: MetodoPago,
	punto_venta?: PuntoVenta,
	precio_total?: number
}
