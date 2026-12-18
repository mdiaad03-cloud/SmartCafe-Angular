import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CafeService } from '../../service/cafe.service';
import { CartService } from '../../service/cart.service';
import { CafeTable } from '../../models/cafe-table.model';

@Component({
  selector: 'app-scanner',
  templateUrl: './scanner.component.html',
  styleUrls: ['./scanner.component.css']
})
export class ScannerComponent implements OnInit, OnDestroy {
  @ViewChild('video') video!: ElementRef<HTMLVideoElement>;
  tables: CafeTable[] = [];
  selectedTable?: CafeTable;
  text: string = '';
  error: string = '';
  copied: boolean = false;
  scanning: boolean = false;
  camera?: MediaStream;
  timer: number = 0;

  constructor(
    public cart: CartService,
    private cafe: CafeService,
    private router: Router
  ) {}

  async ngOnInit() {
    try {
      let tables = await this.cafe.getTables();
      this.tables = tables.sort((a, b) => a.number - b.number);
    } catch {
      this.error = 'Could not load tables. You can still scan a code.';
    }
  }

  ngOnDestroy() {
    this.stopCamera();
  }

  get link(): string {
    if (!this.selectedTable) return '';
    return location.origin + '/table/' + this.selectedTable.qrToken;
  }

  tableStatus(table: CafeTable): string {
    if (this.cart.session?.tableId === table.id) return 'Current';
    if (table.status === 'OCCUPIED') return 'In use';
    return 'Available';
  }

  selectTable(table: CafeTable) {
    this.selectedTable = table;
    this.copied = false;
  }

  async copyLink() {
    try {
      await navigator.clipboard.writeText(this.link);
      this.copied = true;
    } catch {
      this.error = 'Could not copy. Copy the link above.';
    }
  }

  join(text: string) {
    let token = text.trim().split('/').pop();
    if (!token) {
      this.error = 'Enter a valid table code or link.';
      return;
    }
    this.stopCamera();
    this.cart.showScanner = false;
    this.cart.showCart = false;
    this.router.navigate(['/table', token]);
  }

  async startCamera() {
    this.error = '';
    try {
      let video = this.video.nativeElement;
      this.camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!video.isConnected) return this.stopCamera();

      this.scanning = true;
      video.srcObject = this.camera;
      await video.play();
      await this.scanFrames(video);
    } catch {
      this.stopCamera();
      this.error = 'Camera unavailable. Enter the table link or code below.';
    }
  }

  async scanFrames(video: HTMLVideoElement) {
    let readQr = (await import('jsqr')).default;
    if (!this.scanning) return;
    let canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error();

    this.timer = window.setInterval(() => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);
      let image = context.getImageData(0, 0, canvas.width, canvas.height);
      let code = readQr(image.data, image.width, image.height);
      if (code) this.join(code.data);
    }, 300);
  }

  stopCamera() {
    this.scanning = false;
    clearInterval(this.timer);
    this.camera?.getTracks().forEach(track => track.stop());
  }
}
