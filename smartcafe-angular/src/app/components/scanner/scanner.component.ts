import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Table } from '../../drink';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-scanner',
  templateUrl: './scanner.component.html'
})
export class ScannerComponent implements OnInit, OnDestroy {
  @ViewChild('video') video!:ElementRef<HTMLVideoElement>;
  tables:Table[]=[];
  selectedTable?:Table;
  text:string="";
  error:string="";
  copied:boolean=false;
  scanning:boolean=false;
  private camera?:MediaStream;
  private timer:number=0;

  constructor(
    public cart:CartService,
    private api:ApiService,
    private router:Router
  ){}

  async ngOnInit(){
    try {
      this.tables=await this.api.getTables();
      this.tables.sort((a, b)=>a.number-b.number);
    } catch {
      this.error="Could not load tables. You can still scan a code.";
    }
  }

  ngOnDestroy(){
    this.stopCamera();
  }

  get link(){
    if (!this.selectedTable) return "";
    return location.origin+"/table/"+this.selectedTable.qrToken;
  }

  tableStatus(table:Table){
    if (this.cart.session?.tableId===table.id) return "Current";
    if (table.status==="OCCUPIED") return "In use";
    return "Available";
  }

  selectTable(table:Table){
    this.selectedTable=table;
    this.copied=false;
  }

  async copyLink(){
    try {
      await navigator.clipboard.writeText(this.link);
      this.copied=true;
    } catch {
      this.error="Could not copy. Copy the link above.";
    }
  }

  // بياخد كود الترابيزة أو اللينك كله، وبياخد آخر جزء بعد /
  join(text:string){
    const token=text.trim().split("/").pop();
    if (!token){
      this.error="Enter a valid table code or link.";
      return;
    }
    this.stopCamera();
    this.cart.showScanner=false;
    this.cart.showCart=false;
    this.router.navigate(["/table", token]);
  }

  async startCamera(){
    this.error="";
    try {
      this.camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
      this.scanning=true;
      const video=this.video.nativeElement;
      video.srcObject=this.camera;
      await video.play();
      const readQr=(await import("jsqr")).default;
      const canvas=document.createElement("canvas");
      const context=canvas.getContext("2d")!;

      // كل 300ms بناخد صورة من الكاميرا وندوّر فيها على QR
      this.timer=window.setInterval(()=>{
        canvas.width=video.videoWidth;
        canvas.height=video.videoHeight;
        context.drawImage(video, 0, 0);
        const image=context.getImageData(0, 0, canvas.width, canvas.height);
        const code=readQr(image.data, image.width, image.height);
        if (code) this.join(code.data);
      }, 300);
    } catch {
      this.stopCamera();
      this.error="Camera unavailable. Enter the table link or code below.";
    }
  }

  stopCamera(){
    this.scanning=false;
    clearInterval(this.timer);
    this.camera?.getTracks().forEach(track=>track.stop());
  }
}
