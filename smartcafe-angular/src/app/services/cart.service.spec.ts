import { CartService } from './cart.service';

describe('CartService', () => {
  const latte = { id: 1, name: 'Latte', price: 85, category: 'Coffee', available: true };
  const tea = { ...latte, id: 2, name: 'Tea' };
  let cart: CartService;

  beforeEach(() => { cart = new CartService(); cart.session = null; });

  it('groups drinks by id and removes the row at zero', () => {
    cart.add(latte);
    cart.add(tea);
    cart.add({ ...latte });
    expect(cart.count).toBe(3);
    expect(cart.items.length).toBe(2);
    expect(cart.items[0].quantity).toBe(2);
    cart.remove(latte.id);
    cart.remove(latte.id);
    cart.remove(latte.id);
    expect(cart.items).toEqual([{ drink: tea, quantity: 1 }]);
  });

  it('rejects unavailable drinks and limits total quantity across drinks', () => {
    cart.add({ ...latte, available: false });
    expect(cart.count).toBe(0);
    cart.add(tea);
    for (let i = 0; i < 12; i++) cart.add(latte);
    expect(cart.count).toBe(10);
    expect(cart.isFull).toBeTrue();
    cart.clear();
    expect(cart.count).toBe(0);
    expect(cart.isFull).toBeFalse();
  });
});
