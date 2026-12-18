import { Component, OnInit } from '@angular/core';
import { Table } from '../../drink';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-qr',
  templateUrl: './qr.component.html'
})
export class QrComponent implements OnInit {
  tables:Table[]=[];
  images:Record<number, string>={};
  links:Record<number, string>={};
  copiedTableId:number=0;
  tableNumber?:number;
  seats:number=4;
  error:string="";
  busy:boolean=false;
  siteUrl=location.origin;

  constructor(private api:ApiService){}

  ngOnInit(){
    this.loadTables();
  }

  get canPrint(){
    if (this.busy || !this.tables.length) return false;
    const firstTable=this.tables[0];
    return !!this.images[firstTable.id];
  }

  async loadTables(){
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
    this.error="";
    this.images={};
    this.copiedTableId=0;
    try {
      const url=new URL(this.siteUrl);
      const validProtocol=url.protocol==='https:' || url.protocol==='http:';
      if (!validProtocol || url.username || url.password) throw new Error();
      const qr=await import('qrcode');
      for (const table of this.tables){
        this.links[table.id]=url.origin+'/table/'+encodeURIComponent(table.qrToken);
        this.images[table.id]=await qr.toDataURL(this.links[table.id], {width:600, margin:4});
      }
    } catch {
      this.error='Check the website address and try again.';
    }
  }

  validNumber(value:number){
    return Number.isInteger(value) && value>0;
  }

  async addTable(){
    if (this.busy) return;
    if (!this.tableNumber || !this.validNumber(this.tableNumber) || !this.validNumber(this.seats)){
      this.error='Enter a positive table number and seat count.';
      return;
    }
    if (this.tables.some(table=>table.number===this.tableNumber)){
      this.error='This table number already exists.';
      return;
    }
    this.busy=true;
    try {
      await this.api.addTable(this.tableNumber, this.seats);
      this.tableNumber=undefined;
      await this.loadTables();
    } catch {
      this.error='Could not add this table.';
    } finally {
      this.busy=false;
    }
  }

  async copyLink(id:number){
    try {
      await navigator.clipboard.writeText(this.links[id]);
      this.copiedTableId=id;
    } catch {
      this.error='Use the table link to copy its address.';
    }
  }

  print(){
    window.print();
  }
}
