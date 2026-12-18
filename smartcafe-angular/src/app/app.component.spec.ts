import { fakeAsync, flushMicrotasks, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MenuComponent } from './pages/menu/menu.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ProductCardComponent } from './components/product-card/product-card.component';
import { CartService } from './services/cart.service';

describe('Cafe menu',()=>{
  beforeEach(async ()=>{
    await TestBed.configureTestingModule({
      imports:[FormsModule,RouterTestingModule,HttpClientTestingModule],
      declarations:[NavbarComponent,MenuComponent,ProductCardComponent]
    }).compileComponents();
  });

  it('searches by name and category and disables unavailable products',fakeAsync(()=>{
    const cart=TestBed.inject(CartService);
    cart.session=null;
    const fixture=TestBed.createComponent(MenuComponent);
    const http=TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const category={id:1,name:'Coffee'};
    http.expectOne('/api/category/getAllCategories').flush([category]);
    http.expectOne('/api/item/getAllCategories').flush([
      {id:1,name:'Latte',category,price:85,available:true},
      {id:2,name:'Mocha',category,price:90,available:false}
    ]);
    flushMicrotasks();
    fixture.detectChanges();
    const page=fixture.nativeElement as HTMLElement;
    const cards=page.querySelectorAll('app-product-card');
    expect(cards.length).toBe(2);
    expect(cards[1].querySelector('button')).toBeNull();
    expect(cards[1].textContent).toContain('Out of stock');
    cart.searchText=' LAT ';
    expect(fixture.componentInstance.filteredDrinks.length).toBe(1);
    cart.searchText='coffee';
    expect(fixture.componentInstance.filteredDrinks.length).toBe(2);
    cards[0].querySelector('button')!.click();
    expect(cart.showScanner).toBeTrue();
    expect(cart.count).toBe(0);
    http.verify();
    fixture.destroy();
  }));

  it('shows the combined table quantity and rounds service once',()=>{
    const cart=TestBed.inject(CartService);
    cart.session={tableNumber:3,tableId:5,sessionId:9,qrToken:'table-3'};
    const menuItem={id:1,name:'Latte',category:{id:1,name:'Coffee'},price:85,available:true};
    cart.rows=[{id:1,quantity:2,menuItem,addedBy:'Sam'},{id:2,quantity:1,menuItem,addedBy:'Ali'}];
    const fixture=TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Table 3 (3)');
    expect(cart.subtotal).toBe(255);
    expect(cart.service).toBe(31);
  });
});
