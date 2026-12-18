import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Drink } from '../../drink';
import { photo } from '../../services/photos';

@Component({
  selector:'app-product-card',
  templateUrl:'./product-card.component.html'
})
export class ProductCardComponent {
  @Input() drink!:Drink;
  @Input() cartFull=false;
  @Output() addToCart=new EventEmitter<void>();
  photo=photo;

  fallback(event:Event){
    const img=event.target as HTMLImageElement;
    if (!img.src.endsWith('/default-drink.jpg')) img.src='assets/drinks/default-drink.jpg';
  }
}
