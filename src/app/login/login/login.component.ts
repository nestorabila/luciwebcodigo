import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Credencial } from 'src/app/model/credencial';
import { CredencialService } from 'src/app/servicio/credencial.service';
import { AfterViewInit } from '@angular/core';

@Component({
    selector: 'app-login',
    imports: [CommonModule, FormsModule],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.css']
})
export class LoginComponent  {
 isDarkMode = false;

toggleTheme() {
  this.isDarkMode = !this.isDarkMode;

  if (this.isDarkMode) {
    document.documentElement.classList.add('dark');  
  } else {
    document.documentElement.classList.remove('dark'); 
  }
}

 mostrarMensaje = false;
desapareciendo = false;

mostrarAlerta(texto: string, tipo: 'success' | 'error') {
  this.mensaje = texto;
  this.tipoMensaje = tipo;
  this.mostrarMensaje = true;
  this.desapareciendo = false;

 
}

    // Referencia al elemento sidebar en el DOM
  @ViewChild('sidebar') sidebar!: ElementRef<HTMLElement>;

   toggleSidebar() {
    console.log('toggleSidebar called');

    if (!this.sidebar) {
      console.log('sidebar ElementRef is undefined or not yet available');
      return;
    }

    const sidebarEl = this.sidebar.nativeElement;
    console.log('sidebar element:', sidebarEl);

    sidebarEl.classList.toggle('-translate-x-full');
    sidebarEl.classList.toggle('translate-x-0');

    console.log('Classes after toggle:', sidebarEl.className);
  }



  cargando: boolean = false;

  credenciales: Credencial = {
    usuario: '',
    contrasena: '',
  

  };
  mensaje: string = '';
  tipoMensaje: 'success' | 'error' | '' = '';

  constructor(private router: Router, private credencialService: CredencialService) { }

ingresar() {
  this.cargando = true;
  this.mensaje = '';

  console.log('Enviando credenciales:', this.credenciales.usuario, this.credenciales.contrasena);

  this.credencialService.iniciarSesion(this.credenciales.usuario, this.credenciales.contrasena).subscribe({
    next: (response) => {
      this.cargando = false;
      console.log('Respuesta del backend:', response);

      if (response && response.token) {
        const rol = response.rol;
        const estado = response.estado;
        console.log('Rol recibido:', rol);
        console.log('Estado recibido:', estado);

        if (estado === 0) {
          this.mostrarAlerta('Su cuenta fue bloqueada. No puede acceder.', 'error');
          return;
        }

        if (rol === 'Administrador' || rol === 'Responsable_ventas') {
          localStorage.setItem('token', response.token);
          localStorage.setItem('usuario', response.usuario);
          localStorage.setItem('rol', rol);
          localStorage.setItem('nombreCompleto', response.nombreCompleto);
          localStorage.setItem('correo', response.correo);

          setTimeout(() => {
            this.router.navigate(['/luciweb']);
          });
        } else {
          this.mostrarAlerta('Acceso denegado: Rol no autorizado para la plataforma web.', 'error');
          localStorage.removeItem('token');
          localStorage.removeItem('rol');
        }
      } else {
        this.mostrarAlerta('Respuesta sin token válido', 'error');
      }
    },
    error: (error) => {
      this.cargando = false;
      console.error('Error al iniciar sesión:', error);
      if (error.status === 401) {
        this.mostrarAlerta('Usuario o contraseña incorrecto, intentalo otra vez', 'error');
      } else if (error.status === 403) {
        this.mostrarAlerta('Cuenta deshabilitada', 'error');
      } else {
        this.mostrarAlerta('Ocurrió un error. Por favor, intenta de nuevo.', 'error');
      }
    }
  });
}


  

}