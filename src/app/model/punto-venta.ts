import { Sistema } from "./sistema"

export interface PuntoVenta {
    idpuntoventa: number
    descripcion: string,
    sistema?: Sistema,
}
