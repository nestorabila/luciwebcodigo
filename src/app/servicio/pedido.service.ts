import { Injectable } from '@angular/core';
import { Pedido } from '../model/pedido';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Negocio } from '../model/negocio';
import { environment } from '../../environments/environment';
@Injectable({
  providedIn: 'root'
})
export class PedidoService {

  private apiURL = environment.apiUrl;
    
    constructor(private http: HttpClient) { }
  
    ListarPedido(): Observable<Pedido[]> {
      return this.http.get<Pedido[]>(this.apiURL + "/listarPedido");
    }
   
    ListarReportePedido(params?: any): Observable<Pedido[]> {
       return this.http.get<Pedido[]>(this.apiURL + "/listarReportePedido", { params });
     }

    //  aui llamar al nuevo metodo
    ObtenerPedidosProximos(): Observable<Pedido[]> {
  return this.http.get<Pedido[]>(this.apiURL + "/reportePedidosProximos");
}

    RegistrarPedido(Pedido: Pedido): Observable<any> {
      return this.http.post<Pedido>(this.apiURL + "/registrarPedido", Pedido);
    }
    ModificarPedido(Pedido: Pedido): Observable<any> {
        const modURL = this.apiURL + "/modificarPedido/" + Pedido.idpedido;
        return this.http.put<Pedido>(modURL, Pedido);
      }
  ListarPedidosFiltradas(filtro: string): Observable<Pedido[]> {
     return this.http.get<Pedido[]>(`${this.apiURL}/listarPedidoFiltradas?filtro=${filtro}`);
   }

    cambiarEstadoPedido( fall: Pedido): Observable<any> {
         let url = this.apiURL + "/cambiarEstadoPedido/"+ fall.idpedido;  
         return this.http.put(url, fall);
     }
     // metodo de buscar Pedido aqui:
     buscarPedidos(filtro: string): Observable<Pedido[]> {
       return this.http.get<Pedido[]>(`${this.apiURL}/buscarPedido?filtro=${filtro}`);
     }
}
