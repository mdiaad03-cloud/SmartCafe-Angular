import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MenuItem } from '../../models/menu-item.model';

// أسماء مشروبات صورها بإسم تاني
const photos: Record<string, string> = {
  'iced caramel macchiato': 'caramel-macchiato',
  'iced white chocolate mocha': 'iced-spanish-latte',
  'flat white': 'cappuccino',
  'latte': 'cappuccino',
  'mocha': 'mocha-frappuccino',
  'java chip frappuccino': 'mocha-frappuccino',
  'strawberry acai refresher': 'strawberry-refresher',
  'mango dragonfruit refresher': 'karkadeh-berry-cooler'
};

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.css']
})
export class ProductCardComponent {
  @Input() drink!: MenuItem;
  @Input() disabled: boolean = false;
  @Output() add = new EventEmitter<MenuItem>();

  get photo(): string {
    let image = this.drink.image;
    if (image && (image.startsWith('/') || image.startsWith('http://') || image.startsWith('https://'))) {
      return image;
    }
    let drinkName = this.drink.name.toLowerCase().trim();
    let fileName = photos[drinkName] || drinkName.replace(/[^a-z0-9]+/g, '-');
    return 'assets/drinks/' + fileName + '.jpg';
  }

  get category(): string {
    return this.drink.category?.name || 'Other';
  }

  fallback(event: Event) {
    let image = event.target as HTMLImageElement;
    if (image.src.endsWith('/default-drink.jpg')) return;
    image.src = 'assets/drinks/default-drink.jpg';
  }
}
