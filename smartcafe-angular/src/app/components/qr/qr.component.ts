import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CafeService } from '../../service/cafe.service';
import { AuthService } from '../../service/auth.service';
import { CafeTable } from '../../models/cafe-table.model';

@Component({
  selector: 'app-qr',
  templateUrl: './qr.component.html',
  styleUrls: ['./qr.component.css']
})
export class QrComponent implements OnInit {
  tables: CafeTable[] = [];
  images: Record<number, string> = {};
  links: Record<number, string> = {};
  copiedTableId: number = 0;
  tableNumber?: number;
  seats: number = 4;
  error: string = '';
  busy: boolean = false;
  siteUrl: string = location.origin;

  constructor(
    private cafe: CafeService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    if (!this.auth.isAdmin()) {
      this.router.navigateByUrl('/admin/login');
      return;
    }
    this.loadTables();
  }

  get canPrint(): boolean {
    if (this.busy || !this.tables.length) return false;
    let firstTable = this.tables[0];
    return !!this.images[firstTable.id];
  }

  loadTables() {
    this.busy = true;
    this.cafe.getTables().subscribe({
      next: tables => {
        for (let table of tables) {
          if (!table.number) table.number = table.id;
        }
        this.tables = tables;
        this.generate().then(() => this.busy = false);
      },
      error: () => {
        this.error = 'Could not load QR codes. Please refresh.';
        this.busy = false;
      }
    });
  }

  generate(): Promise<void> {
    this.error = '';
    this.images = {};
    this.copiedTableId = 0;
    let site = this.siteUrl.trim().replace(/\/+$/, '');
    return import('qrcode').then(qr => {
      let images: Record<number, string> = {};
      let jobs: Promise<void>[] = [];
      for (let table of this.tables) {
        let link = site + '/table/' + encodeURIComponent(table.qrToken);
        this.links[table.id] = link;
        jobs.push(qr.toDataURL(link, { width: 600, margin: 4 }).then(url => {
          images[table.id] = url;
        }));
      }
      return Promise.all(jobs).then(() => {
        this.images = images;
      });
    }).catch(() => {
      this.error = 'Check the website address and try again.';
    });
  }

  addTable() {
    if (this.busy) return;
    if (!this.tableNumber || this.tableNumber < 1 || this.seats < 1) {
      this.error = 'Enter a positive table number and seat count.';
      return;
    }
    if (this.tables.some(table => table.number === this.tableNumber)) {
      this.error = 'This table number already exists.';
      return;
    }
    this.busy = true;
    this.cafe.addTable(this.tableNumber, this.seats).subscribe({
      next: () => {
        this.tableNumber = undefined;
        this.loadTables();
      },
      error: () => {
        this.error = 'Could not add this table.';
        this.busy = false;
      }
    });
  }

  copyLink(id: number) {
    navigator.clipboard.writeText(this.links[id])
      .then(() => this.copiedTableId = id)
      .catch(() => this.error = 'Use the table link to copy its address.');
  }

  print() {
    window.print();
  }
}
