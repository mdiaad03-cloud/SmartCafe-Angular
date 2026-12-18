import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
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

  getCategories() {
    return firstValueFrom(this.http.get<Category[]>(this.url + '/category/getAllCategories'));
  }

  getItems() {
    return firstValueFrom(this.http.get<MenuItem[]>(this.url + '/item/getAllCategories'));
  }

  getItemsPage(lastId: number = 0, page: number = 0, size: number = 6) {
    return firstValueFrom(
      this.http.get<{ content: MenuItem[]; last: boolean; totalElements: number }>(
        this.url + '/item/page',
        { params: { lastId, page, size } }
      )
    );
  }

  async getTables() {
    let tables = await firstValueFrom(this.http.get<CafeTable[]>(this.url + '/tables'));
    for (let table of tables) {
      if (!table.number) table.number = table.id;
    }
    return tables;
  }

  getTable(qrToken: string) {
    return firstValueFrom(this.http.get<CafeTable>(this.url + '/tables/' + encodeURIComponent(qrToken)));
  }

  addTable(number: number, seats: number) {
    let body = { number, seats, status: 'AVAILABLE' };
    return firstValueFrom(this.http.post<CafeTable>(this.url + '/tables/addTable', body));
  }

  startSession(tableId: number) {
    return firstValueFrom(this.http.post<TableSession>(this.url + '/session/start/' + tableId, null));
  }

  getActiveSession(tableId: number) {
    return firstValueFrom(this.http.get<TableSession | null>(this.url + '/session/active/' + tableId));
  }

  endSession(tableId: number) {
    return firstValueFrom(this.http.put(this.url + '/session/end/' + tableId, null, { responseType: 'text' }));
  }

  getCart(sessionId: number) {
    return firstValueFrom(this.http.get<CartItem[]>(this.url + '/cart/' + sessionId));
  }

  addToCart(sessionId: number, menuItemId: number, addedBy: string) {
    let params = { quantity: 1, addedBy };
    return firstValueFrom(this.http.post(this.url + '/cart/add/' + sessionId + '/' + menuItemId, null, { params }));
  }

  removeFromCart(itemId: number) {
    return firstValueFrom(this.http.delete(this.url + '/cart/remove/' + itemId, { responseType: 'text' }));
  }

  createOrder(tableId: number) {
    return firstValueFrom(this.http.post<Order>(this.url + '/orders/create/' + tableId, null));
  }

  getOrders() {
    return firstValueFrom(this.http.get<Order[]>(this.url + '/orders'));
  }

  getOrderItems(orderId: number) {
    return firstValueFrom(this.http.get<OrderItem[]>(this.url + '/orders/' + orderId + '/items'));
  }

  changeStatus(orderId: number, status: string) {
    return firstValueFrom(this.http.put<Order>(this.url + '/orders/' + orderId + '/status', null, { params: { status } }));
  }
}
