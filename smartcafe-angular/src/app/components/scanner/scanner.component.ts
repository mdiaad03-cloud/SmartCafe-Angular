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

  ngOnInit() {
    this.cafe.getTables().subscribe({
      next: tables => {
        for (let table of tables) {
          if (!table.number) table.number = table.id;
        }
        this.tables = tables.sort((a, b) => a.number - b.number);
      },
      error: () => this.error = 'Could not load tables. You can still scan a code.'
    });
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

  copyLink() {
    navigator.clipboard.writeText(this.link)
      .then(() => this.copied = true)
      .catch(() => this.error = 'Could not copy. Copy the link above.');
  }

  // Takes the table code or the whole link, and uses the last part after /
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

  startCamera() {
    this.error = '';
    try {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(stream => {
          this.camera = stream;
          this.scanning = true;
          let video = this.video.nativeElement;
          video.srcObject = stream;
          return video.play().then(() => this.scanFrames(video));
        })
        .catch(() => this.cameraFailed());
    } catch {
      this.cameraFailed();
    }
  }

  // Every 300ms we take a picture from the camera and look for a QR code in it
  scanFrames(video: HTMLVideoElement) {
    return import('jsqr').then(module => {
      let readQr = module.default;
      let canvas = document.createElement('canvas');
      let context = canvas.getContext('2d')!;
      this.timer = window.setInterval(() => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);
        let image = context.getImageData(0, 0, canvas.width, canvas.height);
        let code = readQr(image.data, image.width, image.height);
        if (code) this.join(code.data);
      }, 300);
    });
  }

  cameraFailed() {
    this.stopCamera();
    this.error = 'Camera unavailable. Enter the table link or code below.';
  }

  stopCamera() {
    this.scanning = false;
    clearInterval(this.timer);
    this.camera?.getTracks().forEach(track => track.stop());
  }
}
