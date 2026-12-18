import { OnInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { Table } from '../../drink';
import { ApiService } from '../../services/api.service';
import { Router } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({selector:'app-scanner',templateUrl:'./scanner.component.html'})
export class ScannerComponent implements OnInit,OnDestroy {
  @ViewChild('video') video!:ElementRef<HTMLVideoElement>;
  text='';
  error='';
  tables:Table[]=[];
  selected?:Table;
  loading=true;
  scanning=false;
  copied=false;
  tableError='';
  private camera?:MediaStream;
  private timer=0;
  private closed=false;

  constructor(public cart:CartService,private router:Router,private api:ApiService){}

  async ngOnInit(){
    try {
      this.tables=await this.api.getTables();
      this.tables.sort((a,b)=>a.number-b.number);
      this.selected=this.tables.find(t=>t.id===this.cart.session?.tableId);
      if (!this.tables.length) this.tableError='No tables available.';
    } catch {
      this.tableError='Could not load tables. You can still scan a code.';
    } finally {
      this.loading=false;
    }
  }

  get link(){
    if (!this.selected) return '';
    return location.origin+'/table/'+encodeURIComponent(this.selected.qrToken);
  }

  async copyLink(){
    try {
      await navigator.clipboard.writeText(this.link);
      this.copied=true;
    } catch {
      this.text=this.link;
      this.error='Copy the link from the field below.';
    }
  }

  async scan(){
    this.scanning=true;
    this.error='';
    try {
      const video=this.video.nativeElement;
      const camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      this.camera=camera;
      if (this.closed || !this.scanning) return this.stop();
      video.srcObject=camera;
      await video.play();
      const scan=(await import('jsqr')).default;
      if (this.closed || !this.scanning) return;
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d')!;
      canvas.width=560;
      canvas.height=Math.round(video.videoHeight*560/video.videoWidth);
      this.timer=window.setInterval(()=>{
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        const image=ctx.getImageData(0,0,canvas.width,canvas.height);
        const result=scan(image.data,image.width,image.height);
        if (result) this.join(result.data);
      },300);
    } catch {
      this.stop();
      this.error='Camera unavailable. Enter the table link or code below.';
    }
  }

  join(text:string){
    const token=text.trim().match(/^(?:(?:https?:\/\/[^/]+)?\/table\/)?([a-zA-Z0-9_-]+)\/?(?:[?#].*)?$/)?.[1];
    if (!token){
      this.error='Enter a valid table code or link.';
      return;
    }
    this.stop();
    this.cart.showCart=false;
    this.cart.showScanner=false;
    if (this.router.url==='/table/'+token && !this.cart.session){
      this.router.navigateByUrl('/',{skipLocationChange:true}).then(()=>this.router.navigate(['/table',token]));
      return;
    }
    this.router.navigate(['/table',token]);
  }

  stop(){
    this.scanning=false;
    clearInterval(this.timer);
    this.camera?.getTracks().forEach(track=>track.stop());
  }

  ngOnDestroy(){
    this.closed=true;
    this.stop();
  }
}
