import { Credencial } from "./credencial";
import { Rol } from "./rol";

export interface Persona {
    idpersona: number;
	cedula: string
	 nombre: string;
	 ap_paterno: string;
	 ap_materno: string;
	 direccion: string;
	 telefono: number;
	 fotografia: string;
	 fecha: Date;
	 hora: string,
	 correo: string;
	 genero: string;
	 estado: number;
     rol?: Rol;
	 credencial?: Credencial;
}
