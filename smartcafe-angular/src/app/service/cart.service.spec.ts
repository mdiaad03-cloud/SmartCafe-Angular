import { CartService } from './cart.service';
import { CartItem } from '../models/cart-item.model';

describe('CartService', () => {
  let category = { id: 1, name: 'Coffee' };
  let latte = { id: 1, name: 'Latte', price: 85, category: category, available: true };
  let cart: CartService;

  function row(id: number, addedBy: string, quantity: number): CartItem {
    return { id: id, menuItem: latte, quantity: quantity, addedBy: addedBy };
  }

  beforeEach(() => {
    cart = new CartService();
    cart.session = { tableId: 1, tableNumber: 1, sessionId: 1, qrToken: 'abc' };
    cart.rows = [row(1, 'Sam', 2), row(2, 'Ali', 1)];
  });

  it('calculates count, subtotal, service and total', () => {
    expect(cart.count).toBe(3);
    expect(cart.subtotal).toBe(255);
    expect(cart.service).toBe(31);
    expect(cart.total).toBe(286);
  });

  it('groups rows by person', () => {
    expect(cart.people).toEqual(['Sam', 'Ali']);
    expect(cart.totalFor('Sam')).toBe(170);
  });

  it('clears the rows when the session is cleared', () => {
    cart.setSession(null);
    expect(cart.rows).toEqual([]);
    expect(localStorage.getItem('smartcafe_session')).toBe('null');
  });
});
