import { Injectable } from '@angular/core';
import { CartItem } from '../models/cart-item.model';

export interface CartSession {
  sessionId: number;
  tableId: number;
  tableNumber: number;
  qrToken: string;
}

// Small shared state used by the navbar, the table dialog and the menu page.
@Injectable({ providedIn: 'root' })
export class CartService {
  session: CartSession | null = JSON.parse(localStorage.getItem('smartcafe_session') || 'null');
  rows: CartItem[] = [];
  showScanner: boolean = false;
  showCart: boolean = false;
  searchText: string = '';
  category: string = 'All';

  setSession(session: CartSession | null) {
    this.session = session;
    this.rows = [];
    localStorage.setItem('smartcafe_session', JSON.stringify(session));
  }

  get people(): string[] {
    let names: string[] = [];
    for (let row of this.rows) {
      let name = row.addedBy || 'Guest';
      if (!names.includes(name)) names.push(name);
    }
    return names;
  }

  itemsFor(name: string): CartItem[] {
    return this.rows.filter(row => (row.addedBy || 'Guest') === name);
  }

  totalFor(name: string): number {
    let total = 0;
    for (let item of this.itemsFor(name)) {
      total += item.quantity * item.menuItem.price;
    }
    return total;
  }

  get subtotal(): number {
    let total = 0;
    for (let row of this.rows) {
      total += row.quantity * row.menuItem.price;
    }
    return total;
  }

  get service(): number {
    return Math.round(this.subtotal * 0.12);
  }

  get total(): number {
    return this.subtotal + this.service;
  }

  get count(): number {
    let count = 0;
    for (let row of this.rows) {
      count += row.quantity;
    }
    return count;
  }
}
