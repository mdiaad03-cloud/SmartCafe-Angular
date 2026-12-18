import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Drink } from '../../drink';
import { photo } from '../../services/photos';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html'
})
export class ProductCardComponent {
  @Input() drink!:Drink;
  @Input() cartFull:boolean=false;
  @Output() addToCart=new EventEmitter<void>();
  get drinkImage(){
    return photo(this.drink);
  }

  fallback(event:Event){
    const image=event.target as HTMLImageElement;
    if (image.src.endsWith('/default-drink.jpg')) return;
    image.src='assets/drinks/default-drink.jpg';
  }
}
