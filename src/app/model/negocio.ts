
import { Ciudad } from "./ciudad";
import { Persona } from "./persona";

export interface Negocio {
    idnegocio: number,
    nit : string,
    razon_social: string,
    direccion: string,
    telefono: string,
    fecha: Date,
    hora: string,
    persona_registrado: string,
    persona?: Persona,
    ciudad?: Ciudad,

}
