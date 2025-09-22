import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Sistema } from '../model/sistema';
import { environment } from '../../environments/environment';
@Injectable({
  providedIn: 'root'
})
export class SistemaService {

private apiURL = environment.apiUrl;
  
  constructor(private http: HttpClient) { }

  ListarSistema(): Observable<Sistema[]> {
    return this.http.get<Sistema[]>(this.apiURL + "/listarSistema");
  }
 

  ModificarSistema(Sistema: Sistema): Observable<any> {
    const modURL = this.apiURL + "/modificarSistema/" + Sistema.idsistema;
    return this.http.put<Sistema>(modURL, Sistema);
  }
  
 
}