import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ProductCardComponent } from './components/product-card/product-card.component';
import { ScannerComponent } from './components/scanner/scanner.component';
import { MenuComponent } from './pages/menu/menu.component';
import { OrderComponent } from './pages/order/order.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { QrComponent } from './pages/qr/qr.component';
import { LoginComponent } from './pages/login/login.component';
import { NotFoundComponent } from './pages/not-found.component';
import { ApiInterceptor } from './services/api.interceptor';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    ProductCardComponent,
    ScannerComponent,
    MenuComponent,
    OrderComponent,
    DashboardComponent,
    QrComponent,
    LoginComponent,
    NotFoundComponent
  ],
  imports: [BrowserModule, FormsModule, HttpClientModule, AppRoutingModule],
  providers: [{provide:HTTP_INTERCEPTORS, useClass:ApiInterceptor, multi:true}],
  bootstrap: [AppComponent]
})
export class AppModule {}
