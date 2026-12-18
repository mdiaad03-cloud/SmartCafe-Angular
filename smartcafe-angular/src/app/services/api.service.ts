import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CartRow, Category, MenuItem, Order, OrderItem, Table } from '../drink';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http:HttpClient){}

  getDrinks(){
    return firstValueFrom(this.http.get<MenuItem[]>('/api/item/getAllCategories'));
  }

  getCategories(){
    return firstValueFrom(this.http.get<Category[]>('/api/category/getAllCategories'));
  }

  async getTables(){
    const tables=await firstValueFrom(this.http.get<Table[]>('/api/tables'));
    for (const table of tables){
      if (!table.number) table.number=table.id;
    }
    return tables;
  }

  getTable(token:string){
    return firstValueFrom(this.http.get<Table>('/api/tables/'+encodeURIComponent(token)));
  }

  addTable(number:number, seats:number){
    const table={number, seats, status:'AVAILABLE'};
    return firstValueFrom(this.http.post<Table>('/api/tables/addTable', table));
  }

  startSession(tableId:number){
    return firstValueFrom(this.http.post<{id:number}>('/api/session/start/'+tableId, null));
  }

  getSession(tableId:number){
    return firstValueFrom(this.http.get<{id:number, status:string}>('/api/session/active/'+tableId));
  }

  endSession(tableId:number){
    return firstValueFrom(this.http.put('/api/session/end/'+tableId, null));
  }

  getCart(sessionId:number){
    return firstValueFrom(this.http.get<CartRow[]>('/api/cart/'+sessionId));
  }

  addToCart(sessionId:number, drinkId:number, addedBy:string){
    const params={quantity:1, addedBy};
    return firstValueFrom(this.http.post('/api/cart/add/'+sessionId+'/'+drinkId, null, {params}));
  }

  removeItem(itemId:number){
    return firstValueFrom(this.http.delete('/api/cart/remove/'+itemId, {responseType:'text'}));
  }

  sendOrder(tableId:number){
    return firstValueFrom(this.http.post<Order>('/api/orders/create/'+tableId, null));
  }

  getOrders(){
    return firstValueFrom(this.http.get<Order[]>('/api/orders'));
  }

  getOrderItems(orderId:number){
    return firstValueFrom(this.http.get<OrderItem[]>('/api/orders/'+orderId+'/items'));
  }

  changeStatus(orderId:number, status:string){
    return firstValueFrom(this.http.put<Order>('/api/orders/'+orderId+'/status', null, {params:{status}}));
  }

  pay(orderId:number, method:string){
    return firstValueFrom(this.http.post<Order>('/api/orders/'+orderId+'/pay', null, {params:{method}}));
  }
}
