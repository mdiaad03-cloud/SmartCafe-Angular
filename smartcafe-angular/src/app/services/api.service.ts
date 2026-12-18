import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CartRow, MenuItem, Order, OrderItem, Table } from '../drink';

@Injectable({providedIn:'root'})
export class ApiService {
  constructor(private http:HttpClient){}

  getDrinks(){
    return firstValueFrom(this.http.get<MenuItem[]>('/api/item/getAllCategories'));
  }

  getCategories(){
    return firstValueFrom(this.http.get<{id:number,name:string}[]>('/api/category/getAllCategories'));
  }

  async getTables(){
    const tables=await firstValueFrom(this.http.get<Table[]>('/api/tables'));
    return tables.map(t=>({...t,number:t.number || t.id}));
  }

  getTable(token:string){
    return firstValueFrom(this.http.get<Table>('/api/tables/'+encodeURIComponent(token)));
  }

  addTable(number:number,seats:number){
    return firstValueFrom(this.http.post<Table>('/api/tables/addTable',{number,seats,status:'AVAILABLE'}));
  }

  startSession(id:number){
    return firstValueFrom(this.http.post<{id:number}>('/api/session/start/'+id,null));
  }

  getSession(id:number){
    return firstValueFrom(this.http.get<{id:number,status:string}>('/api/session/active/'+id));
  }

  endSession(id:number){
    return firstValueFrom(this.http.put('/api/session/end/'+id,null));
  }

  getCart(id:number){
    return firstValueFrom(this.http.get<CartRow[]>('/api/cart/'+id));
  }

  addToCart(id:number,drinkId:number,addedBy:string){
    const params={quantity:1,addedBy};
    return firstValueFrom(this.http.post('/api/cart/add/'+id+'/'+drinkId,null,{params}));
  }

  removeItem(id:number){
    return firstValueFrom(this.http.delete('/api/cart/remove/'+id,{responseType:'text'}));
  }

  sendOrder(tableId:number){
    return firstValueFrom(this.http.post<Order>('/api/orders/create/'+tableId,null));
  }

  getOrders(){
    return firstValueFrom(this.http.get<Order[]>('/api/orders'));
  }

  getOrderItems(id:number){
    return firstValueFrom(this.http.get<OrderItem[]>('/api/orders/'+id+'/items'));
  }

  changeStatus(id:number,status:string){
    return firstValueFrom(this.http.put<Order>('/api/orders/'+id+'/status',null,{params:{status}}));
  }

  pay(id:number,method:string){
    return firstValueFrom(this.http.post<Order>('/api/orders/'+id+'/pay',null,{params:{method}}));
  }
}
