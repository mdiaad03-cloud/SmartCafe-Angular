import { Component, OnInit } from '@angular/core';
import { Table } from '../../drink';
import { ApiService } from '../../services/api.service';

@Component({selector:'app-qr',templateUrl:'./qr.component.html'})
export class QrComponent implements OnInit {
  tables:Table[]=[];
  images:Record<number,string>={};
  links:Record<number,string>={};
  copied=0;
  number?:number;
  seats=4;
  error='';
  busy=false;
  base=location.origin;

  constructor(private api:ApiService){}

  async ngOnInit(){
    this.busy=true;
    try {
      this.tables=await this.api.getTables();
      await this.generate();
    } catch {
      this.error='Could not load QR codes. Please refresh.';
    } finally {
      this.busy=false;
    }
  }

  async generate(){
    this.error='';
    this.images={};
    this.copied=0;
    try {
      const url=new URL(this.base);
      if (!['https:','http:'].includes(url.protocol) || url.username || url.password) throw new Error();
      const qr=await import('qrcode');
      for (const t of this.tables){
        this.links[t.id]=url.origin+'/table/'+encodeURIComponent(t.qrToken);
        this.images[t.id]=await qr.toDataURL(this.links[t.id],{width:600,margin:4});
      }
    } catch {
      this.error='Check the website address and try again.';
    }
  }

  async addTable(){
    if (this.busy) return;
    if (!this.number || !Number.isInteger(this.number) || this.number<1 || !Number.isInteger(this.seats) || this.seats<1){
      this.error='Enter a positive table number and seat count.';
      return;
    }
    if (this.tables.some(t=>t.number===this.number)){
      this.error='This table number already exists.';
      return;
    }
    this.busy=true;
    try {
      await this.api.addTable(this.number,this.seats);
      this.number=undefined;
      await this.ngOnInit();
    } catch {
      this.error='Could not add this table.';
    } finally {
      this.busy=false;
    }
  }

  async copyLink(id:number){
    try {
      await navigator.clipboard.writeText(this.links[id]);
      this.copied=id;
    } catch {
      this.error='Use the table link to copy its address.';
    }
  }

  print(){
    window.print();
  }
}
