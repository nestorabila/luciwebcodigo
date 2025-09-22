import { DetallePedido } from "./detalle-pedido";
import { Negocio } from "./negocio";

export interface Pedido {
    idpedido?: number,
    fecha: Date,
    hora: string,
    fecha_entrega: Date | null; 
    persona_registrado: string,
    estado: number,
    negocio?: Negocio,
    detalle_pedido?: DetallePedido,
    cantidad_total?: number,
    precio_total?: number
}
