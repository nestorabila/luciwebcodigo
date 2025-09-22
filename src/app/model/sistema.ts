import { Ciudad } from "./ciudad";
export interface Sistema {
    idsistema: number,
    telefono: string,
    nit: string,
    direccion: string,
    long: number,
    lat: number,
    ciudad?: Ciudad,
}
