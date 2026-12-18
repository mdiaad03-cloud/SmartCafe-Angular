import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Category } from '../models/category.model';
import { MenuItem } from '../models/menu-item.model';
import { CafeTable } from '../models/cafe-table.model';
import { TableSession } from '../models/table-session.model';
import { CartItem } from '../models/cart-item.model';
import { Order } from '../models/order.model';
import { OrderItem } from '../models/order-item.model';

@Injectable({ providedIn: 'root' })
export class CafeService {
  private url = '/api';

  constructor(private http: HttpClient) {}

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.url + '/category/getAllCategories');
  }

  getItems(): Observable<MenuItem[]> {
    return this.http.get<MenuItem[]>(this.url + '/item/getAllCategories');
  }

  getTables(): Observable<CafeTable[]> {
    return this.http.get<CafeTable[]>(this.url + '/tables');
  }

  getTable(qrToken: string): Observable<CafeTable> {
    return this.http.get<CafeTable>(this.url + '/tables/' + encodeURIComponent(qrToken));
  }

  addTable(number: number, seats: number): Observable<CafeTable> {
    let body = { number: number, seats: seats, status: 'AVAILABLE' };
    return this.http.post<CafeTable>(this.url + '/tables/addTable', body);
  }

  startSession(tableId: number): Observable<TableSession> {
    return this.http.post<TableSession>(this.url + '/session/start/' + tableId, null);
  }

  getActiveSession(tableId: number): Observable<TableSession | null> {
    return this.http.get<TableSession | null>(this.url + '/session/active/' + tableId);
  }

  endSession(tableId: number): Observable<any> {
    return this.http.put(this.url + '/session/end/' + tableId, null, { responseType: 'text' });
  }

  getCart(sessionId: number): Observable<CartItem[]> {
    return this.http.get<CartItem[]>(this.url + '/cart/' + sessionId);
  }

  addToCart(sessionId: number, menuItemId: number, addedBy: string): Observable<any> {
    let params = { quantity: 1, addedBy: addedBy };
    return this.http.post(this.url + '/cart/add/' + sessionId + '/' + menuItemId, null, { params: params });
  }

  removeFromCart(itemId: number): Observable<string> {
    return this.http.delete(this.url + '/cart/remove/' + itemId, { responseType: 'text' });
  }

  createOrder(tableId: number): Observable<Order> {
    return this.http.post<Order>(this.url + '/orders/create/' + tableId, null);
  }

  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(this.url + '/orders');
  }

  getOrderItems(orderId: number): Observable<OrderItem[]> {
    return this.http.get<OrderItem[]>(this.url + '/orders/' + orderId + '/items');
  }

  changeStatus(orderId: number, status: string): Observable<Order> {
    return this.http.put<Order>(this.url + '/orders/' + orderId + '/status', null, { params: { status: status } });
  }
}
