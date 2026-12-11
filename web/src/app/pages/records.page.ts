import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Transaction, TransactionPage } from '../core/models';
import { MONTHS, dateText, hours, monthLabel, roleShort } from '../core/format';
import { PageHeaderComponent } from '../shared/page-header.component';
import { UiService } from '../shared/ui.service';

@Component({
  selector: 'app-records',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonContent,
    IonIcon,
    IonButton,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    PageHeaderComponent,
  ],
  template: `
    <app-page-header title="查詢紀錄" subtitle="篩選 OT／補假紀錄及列印報表"></app-page-header>

    <ion-content class="page-content">
      <div class="page">
        <section class="card filters">
          <div class="filter-grid">
            <div class="field">
              <label>年份 Year</label>
              <ion-select [(ngModel)]="year" interface="popover" (ionChange)="load(true)">
                <ion-select-option [value]="0">全部年份</ion-select-option>
                @for (y of years(); track y) {
                  <ion-select-option [value]="y">{{ y }} 年</ion-select-option>
                }
              </ion-select>
            </div>
            <div class="field">
              <label>月份 Month</label>
              <ion-select [(ngModel)]="month" interface="popover" (ionChange)="load(true)">
                <ion-select-option [value]="0">全部月份</ion-select-option>
                @for (m of months; track m.value) {
                  <ion-select-option [value]="m.value">{{ m.label }}</ion-select-option>
                }
              </ion-select>
            </div>
            @if (auth.canViewAll()) {
              <div class="field">
                <label>職員 Employee</label>
                <ion-select [(ngModel)]="employeeId" interface="popover" (ionChange)="load(true)">
                  <ion-select-option [value]="0">全部職員</ion-select-option>
                  @for (e of auth.employees(); track e.id) {
                    <ion-select-option [value]="e.id">{{ e.fullName }}（{{ e.post }}）</ion-select-option>
                  }
                </ion-select>
              </div>
            }
            <div class="field">
              <label>類別 Type</label>
              <ion-select [(ngModel)]="type" interface="popover" (ionChange)="load(true)">
                <ion-select-option value="">全部類別</ion-select-option>
                <ion-select-option value="EARN">超時工作 (+) Earn</ion-select-option>
                <ion-select-option value="USE">補假使用 (−) Use</ion-select-option>
                <ion-select-option value="OPENING_BAL">期初結餘 Opening</ion-select-option>
              </ion-select>
            </div>
            <div class="field search-field">
              <label>搜尋 Search</label>
              <div class="search-wrap">
                <ion-input
                  [(ngModel)]="q"
                  placeholder="備註、文件編號、姓名…"
                  fill="outline"
                  (keyup.enter)="load(true)"
                ></ion-input>
                <ion-button fill="clear" class="search-btn" (click)="load(true)">
                  <ion-icon slot="icon-only" name="search-outline"></ion-icon>
                </ion-button>
              </div>
            </div>
          </div>

          <div class="filter-actions">
            <ion-button class="btn" fill="outline" (click)="reset()">
              <ion-icon slot="start" name="refresh-outline"></ion-icon>
              重設篩選
            </ion-button>
            <ion-button class="btn" fill="solid" (click)="load(true)">
              <ion-icon slot="start" name="search-outline"></ion-icon>
              套用篩選
            </ion-button>
            <div class="spacer"></div>
            <ion-button
              class="btn btn-soft"
              fill="clear"
              [routerLink]="['/print/monthly']"
              [queryParams]="reportParams"
            >
              <ion-icon slot="start" name="print-outline"></ion-icon>
              月報表
            </ion-button>
            <a class="add-link" routerLink="/app/entry">
              <ion-icon name="add-outline"></ion-icon>
              新增紀錄
            </a>
          </div>
        </section>

        <section class="summary-bar">
          <div class="sum-item">
            <span class="k">紀錄</span>
            <b>{{ total() }} 筆</b>
          </div>
          <div class="sum-item">
            <span class="k">超時工作</span>
            <b class="green">+{{ hours(summary().earnedHours) }}</b>
          </div>
          <div class="sum-item">
            <span class="k">補假使用</span>
            <b class="red">−{{ hours(summary().usedHours) }}</b>
          </div>
          @if (summary().openingHours !== 0) {
            <div class="sum-item">
              <span class="k">期初結餘</span>
              <b>{{ hours(summary().openingHours) }}</b>
            </div>
          }
          <div class="sum-item">
            <span class="k">淨額</span>
            <b [class]="summary().netHours < 0 ? 'red' : 'green'">
              {{ summary().netHours < 0 ? '−' : '+' }}{{ hours(Math.abs(summary().netHours)) }}
            </b>
          </div>
          <div class="spacer"></div>
          <div class="hint">
            {{ auth.canViewAll() ? '可查閱全體職員紀錄' : '只顯示你的紀錄' }}
          </div>
        </section>

        <section class="card">
          @if (loading()) {
            <div class="loading-row">
              <ion-spinner name="crescent"></ion-spinner>
              載入紀錄中…
            </div>
          } @else if (items().length === 0) {
            <div class="empty">
              <ion-icon name="document-text-outline"></ion-icon>
              <h4>沒有符合條件的紀錄</h4>
              <p>試試重設篩選，或新增一筆紀錄。</p>
            </div>
          } @else {
            <div class="mobile-list">
              @for (item of items(); track item.id) {
                <button type="button" class="m-card" (click)="openDetail(item)">
                  <div class="m-top">
                    <span class="m-date">{{ dateText(item.date) }}</span>
                    <span class="pill" [class]="item.type === 'EARN' ? 'earn' : item.type === 'USE' ? 'use' : 'open'">
                      {{ item.type === 'EARN' ? 'OT ＋' : item.type === 'USE' ? '補假 −' : '期初' }}
                    </span>
                    <span class="m-amount" [class]="item.signed < 0 ? 'neg' : 'pos'">
                      {{ item.signed < 0 ? '−' : '+' }}{{ hours(Math.abs(item.signed)) }} h
                    </span>
                  </div>
                  <div class="m-remarks">{{ item.remarks || '—' }}</div>
                  <div class="m-meta">
                    <span>{{ item.fullName }}</span>
                    @if (item.sourceDoc) {
                      <span class="m-ref">{{ item.sourceDoc }}</span>
                    }
                    <span class="m-hours">{{ hours(item.hours) }} 小時</span>
                  </div>
                </button>
              }
            </div>

            <div class="table-wrap">
              <table class="data-table records-table">
                <thead>
                  <tr>
                    <th>日期</th>
                    @if (auth.canViewAll()) {
                      <th>職員</th>
                    }
                    <th>類別</th>
                    <th class="num">時數</th>
                    <th class="num">增減</th>
                    <th>備註</th>
                    <th>文件</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of items(); track item.id) {
                    <tr (click)="openDetail(item)">
                      <td class="nowrap">{{ dateText(item.date) }}</td>
                      @if (auth.canViewAll()) {
                        <td>
                          <div class="who">
                            <span class="n">{{ item.fullName }}</span>
                            <span class="r">{{ roleShort(item.role) }}</span>
                          </div>
                        </td>
                      }
                      <td>
                        <span class="pill" [class]="item.type === 'EARN' ? 'earn' : item.type === 'USE' ? 'use' : 'open'">
                          {{ item.type === 'EARN' ? 'OT ＋' : item.type === 'USE' ? '補假 −' : '期初' }}
                        </span>
                      </td>
                      <td class="num">{{ hours(item.hours) }}</td>
                      <td class="num" [class]="item.signed < 0 ? 'neg' : 'pos'">
                        {{ item.signed < 0 ? '−' : '+' }}{{ hours(Math.abs(item.signed)) }}
                      </td>
                      <td class="remarks">{{ item.remarks || '—' }}</td>
                      <td class="ref">{{ item.sourceDoc || '—' }}</td>
                      <td class="row-actions">
                        <button type="button" class="more" (click)="openDetail(item); $event.stopPropagation()">
                          <ion-icon name="ellipsis-horizontal-outline"></ion-icon>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            @if (items().length < total()) {
              <div class="load-more">
                <ion-button class="btn" fill="outline" [disabled]="loadingMore()" (click)="loadMore()">
                  <ion-spinner *ngIf="loadingMore()" name="crescent" slot="start"></ion-spinner>
                  載入更多（{{ items().length }} / {{ total() }}）
                </ion-button>
              </div>
            }
          }
        </section>

        <div class="foot-note">
          <ion-icon name="shield-checkmark-outline"></ion-icon>
          只有經理可以刪除紀錄；期初結餘請在「期初結餘」頁面修改。
        </div>
      </div>
    </ion-content>

    <ion-modal [isOpen]="detailOpen()" (didDismiss)="closeDetail()" [initialBreakpoint]="0.92" [breakpoints]="[0, 0.92]">
      <ng-template>
        <ion-header class="modal-head">
          <ion-toolbar>
            <ion-title>紀錄詳情</ion-title>
            <ion-buttons slot="end">
              <ion-button (click)="closeDetail()">
                <ion-icon slot="icon-only" name="close-outline"></ion-icon>
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="modal-content">
          @if (selected(); as item) {
            <div class="detail">
              <div class="detail-top">
                <div>
                  <div class="detail-date">{{ dateText(item.date) }}</div>
                  <div class="detail-sub">{{ item.typeText }}</div>
                </div>
                <div class="detail-amount" [class]="item.signed < 0 ? 'neg' : 'pos'">
                  {{ item.signed < 0 ? '−' : '+' }}{{ hours(Math.abs(item.signed)) }}
                  <small>小時</small>
                </div>
              </div>

              <dl class="detail-list">
                <div><dt>職員</dt><dd>{{ item.fullName }}（{{ item.username }}）</dd></div>
                <div><dt>角色</dt><dd>{{ roleShort(item.role) }}</dd></div>
                <div><dt>時數</dt><dd>{{ hours(item.hours) }} 小時</dd></div>
                <div><dt>備註</dt><dd>{{ item.remarks || '—' }}</dd></div>
                <div><dt>文件編號</dt><dd>{{ item.sourceDoc || '—' }}</dd></div>
                <div><dt>輸入者</dt><dd>{{ item.createdBy || '—' }}</dd></div>
                <div><dt>輸入時間</dt><dd>{{ item.createdAt }}</dd></div>
              </dl>

              <div class="detail-actions">
                @if (item.type === 'EARN') {
                  <ion-button class="btn" fill="solid" (click)="print('ot-application', item)">
                    <ion-icon slot="start" name="document-text-outline"></ion-icon>
                    OT 申請表
                  </ion-button>
                }
                @if (item.type === 'USE') {
                  <ion-button class="btn" fill="solid" (click)="print('toil', item)">
                    <ion-icon slot="start" name="document-text-outline"></ion-icon>
                    補假申請表 TOIL
                  </ion-button>
                }
                @if (item.type === 'EARN') {
                  <ion-button class="btn" fill="outline" (click)="print('monthly', item)">
                    <ion-icon slot="start" name="print-outline"></ion-icon>
                    月報表
                  </ion-button>
                }
                @if (auth.isManager() && item.type !== 'OPENING_BAL') {
                  <ion-button class="btn btn-danger-soft" fill="clear" (click)="remove(item)">
                    <ion-icon slot="start" name="trash-outline"></ion-icon>
                    刪除
                  </ion-button>
                }
              </div>
            </div>
          }
        </ion-content>
      </ng-template>
    </ion-modal>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .filters {
        padding: 18px 20px 14px;
        margin-bottom: 14px;
      }

      .filter-grid {
        display: grid;
        grid-template-columns: 0.8fr 1fr 1.2fr 1.1fr 1.5fr;
        gap: 12px 14px;
      }

      .filter-grid .field label {
        font-size: 11px;
        font-weight: 650;
        color: #6b7d96;
        display: block;
        margin-bottom: 5px;
      }

      ion-select,
      ion-input {
        --min-height: 42px;
        font-size: 13px;
        --border-radius: 10px;
      }

      .search-wrap {
        position: relative;
      }

      .search-wrap ion-input {
        --padding-end: 42px;
      }

      .search-btn {
        position: absolute;
        right: 2px;
        top: 50%;
        transform: translateY(-50%);
        --color: #6b7d96;
        margin: 0;
      }

      .filter-actions {
        display: flex;
        align-items: center;
        gap: 9px;
        margin-top: 14px;
        flex-wrap: wrap;
      }

      .filter-actions .btn {
        --border-radius: 9px;
        height: 36px;
        font-size: 12px;
        margin: 0;
      }

      .add-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 36px;
        padding: 0 13px;
        border-radius: 9px;
        background: #1f3864;
        color: #fff;
        font-size: 12px;
        font-weight: 650;
        text-decoration: none;
      }

      .summary-bar {
        display: flex;
        align-items: center;
        gap: 20px;
        padding: 12px 18px;
        border-radius: 14px;
        background: #fff;
        border: 1px solid #e3eaf3;
        margin-bottom: 14px;
        flex-wrap: wrap;
      }

      .sum-item {
        display: flex;
        flex-direction: column;
        gap: 1px;
      }

      .sum-item .k {
        font-size: 10px;
        color: #8794a8;
        font-weight: 600;
      }

      .sum-item b {
        font-size: 14px;
        font-weight: 720;
        color: #1f3864;
        font-variant-numeric: tabular-nums;
      }

      .sum-item b.green {
        color: #12805a;
      }

      .sum-item b.red {
        color: #c2413b;
      }

      .summary-bar .hint {
        font-size: 10.5px;
        color: #9aa7ba;
      }

      .records-table tbody tr {
        cursor: pointer;
      }

      .nowrap {
        white-space: nowrap;
      }

      .who {
        display: flex;
        flex-direction: column;
        line-height: 1.25;
      }

      .who .n {
        font-weight: 650;
        color: #26364e;
      }

      .who .r {
        font-size: 10px;
        color: #8794a8;
      }

      .remarks {
        max-width: 280px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: #5c6b82;
      }

      .ref {
        font-size: 11.5px;
        color: #8794a8;
        white-space: nowrap;
      }

      .row-actions {
        text-align: right;
      }

      .mobile-list {
        display: none;
      }

      .m-card {
        display: block;
        width: 100%;
        text-align: left;
        padding: 13px 14px;
        border: 0;
        border-bottom: 1px solid #edf1f6;
        background: #fff;
        font-family: inherit;
        cursor: pointer;
      }

      .m-card:last-child {
        border-bottom: 0;
      }

      .m-card:active {
        background: #f6f9fd;
      }

      .m-top {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .m-date {
        font-size: 12.5px;
        font-weight: 650;
        color: #26364e;
        font-variant-numeric: tabular-nums;
      }

      .m-amount {
        margin-left: auto;
        font-size: 13.5px;
        font-weight: 720;
        font-variant-numeric: tabular-nums;
      }

      .m-amount.pos {
        color: #12805a;
      }

      .m-amount.neg {
        color: #c2413b;
      }

      .m-remarks {
        margin-top: 5px;
        font-size: 12.5px;
        color: #4f6078;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .m-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 5px;
        font-size: 10.5px;
        color: #8794a8;
      }

      .m-ref {
        background: #eef3f9;
        border-radius: 4px;
        padding: 1px 5px;
      }

      .m-hours {
        margin-left: auto;
      }

      .more {
        border: 0;
        background: transparent;
        color: #8794a8;
        font-size: 17px;
        padding: 4px 6px;
        border-radius: 7px;
        cursor: pointer;
      }

      .more:hover {
        background: #eef3f9;
        color: #1f3864;
      }

      .load-more {
        display: flex;
        justify-content: center;
        padding: 16px;
        border-top: 1px solid #edf1f6;
      }

      .foot-note {
        display: flex;
        align-items: center;
        gap: 7px;
        margin-top: 14px;
        font-size: 11px;
        color: #9aa7ba;
      }

      .modal-head ion-toolbar {
        --background: #fff;
        --border-color: #e6edf5;
      }

      .modal-content {
        --background: #fff;
      }

      .detail {
        padding: 20px 22px 30px;
      }

      .detail-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 16px;
        border-bottom: 1px dashed #e2eaf3;
      }

      .detail-date {
        font-size: 21px;
        font-weight: 750;
        color: #16324f;
      }

      .detail-sub {
        font-size: 12px;
        color: #8794a8;
        margin-top: 3px;
      }

      .detail-amount {
        font-size: 30px;
        font-weight: 760;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.02em;
      }

      .detail-amount.pos {
        color: #12805a;
      }

      .detail-amount.neg {
        color: #c2413b;
      }

      .detail-amount small {
        font-size: 11px;
        font-weight: 600;
        color: #8794a8;
        margin-left: 3px;
      }

      .detail-list {
        margin: 16px 0 0;
        display: grid;
        gap: 11px;
      }

      .detail-list > div {
        display: flex;
        gap: 14px;
        font-size: 13px;
      }

      .detail-list dt {
        width: 84px;
        flex: none;
        color: #8794a8;
      }

      .detail-list dd {
        margin: 0;
        color: #26364e;
        word-break: break-word;
      }

      .detail-actions {
        display: flex;
        gap: 9px;
        margin-top: 24px;
        flex-wrap: wrap;
      }

      .detail-actions .btn {
        --border-radius: 10px;
        height: 40px;
        font-size: 12.5px;
        margin: 0;
      }

      @media (max-width: 980px) {
        .filter-grid {
          grid-template-columns: 1fr 1fr;
        }
        .search-field {
          grid-column: span 2;
        }
      }

      @media (max-width: 640px) {
        .filter-grid {
          grid-template-columns: 1fr;
        }
        .search-field {
          grid-column: span 1;
        }

        .filter-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .filter-actions .btn {
          width: 100%;
          margin: 0;
          height: 40px;
        }

        .filter-actions .spacer {
          display: none;
        }

        .add-link {
          grid-column: span 2;
          justify-content: center;
          height: 40px;
        }

        .summary-bar {
          gap: 14px;
        }

        .table-wrap {
          display: none;
        }

        .mobile-list {
          display: block;
        }

        ion-select {
          --min-height: 34px;
          --padding-top: 0;
          --padding-bottom: 0;
          font-size: 13.5px;
        }

        .filter-grid {
          gap: 0;
        }

        .filter-grid .field {
          padding: 8px 0;
          border-bottom: 1px dashed #edf1f6;
          gap: 2px;
        }

        .filter-grid .field:last-child {
          border-bottom: 0;
        }

        .filter-grid .field > label {
          margin-bottom: 0;
        }
      }
    `,
  ],
})
export class RecordsPage {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);

  readonly months = MONTHS;
  readonly Math = Math;
  readonly hours = hours;
  readonly dateText = dateText;
  readonly roleShort = roleShort;

  year = new Date().getFullYear();
  month = 0;
  employeeId = 0;
  type = '';
  q = '';

  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly error = signal<string | null>(null);
  readonly items = signal<Transaction[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly summary = signal({ count: 0, openingHours: 0, earnedHours: 0, usedHours: 0, netHours: 0 });
  readonly detailOpen = signal(false);
  readonly selected = signal<Transaction | null>(null);

  readonly years = computed(() => {
    const set = new Set<number>(this.auth.years());
    set.add(new Date().getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  });

  get reportParams(): { year: number; month: number; userId: number } {
    return {
      year: this.year || new Date().getFullYear(),
      month: this.month || new Date().getMonth() + 1,
      userId: this.employeeId || this.auth.user()?.id || 0,
    };
  }

  constructor() {
    void this.load(true);
  }

  reset(): void {
    this.year = new Date().getFullYear();
    this.month = 0;
    this.employeeId = 0;
    this.type = '';
    this.q = '';
    void this.load(true);
  }

  async load(reset: boolean): Promise<void> {
    if (reset) {
      this.page.set(1);
      this.loading.set(true);
    } else {
      this.loadingMore.set(true);
    }
    this.error.set(null);
    try {
      const result = await this.api.get<TransactionPage>('/transactions', {
        year: this.year || null,
        month: this.month || null,
        userId: this.employeeId || null,
        type: this.type || null,
        q: this.q.trim() || null,
        page: this.page(),
        pageSize: 50,
      });
      this.total.set(result.total);
      this.summary.set(result.summary);
      this.items.set(reset ? result.items : [...this.items(), ...result.items]);
    } catch (error) {
      this.error.set(errorMessage(error));
      await this.ui.toast(errorMessage(error), 'danger');
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }

  async loadMore(): Promise<void> {
    this.page.update((value) => value + 1);
    await this.load(false);
  }

  openDetail(item: Transaction): void {
    this.selected.set(item);
    this.detailOpen.set(true);
  }

  closeDetail(): void {
    this.detailOpen.set(false);
    this.selected.set(null);
  }

  print(kind: 'ot-application' | 'toil' | 'monthly', item: Transaction): void {
    if (kind === 'monthly') {
      void this.router.navigate(['/print/monthly'], {
        queryParams: {
          year: Number(item.date.slice(0, 4)),
          month: Number(item.date.slice(5, 7)),
          userId: item.userId,
        },
      });
      return;
    }
    void this.router.navigate([`/print/${kind}`], { queryParams: { id: item.id } });
  }

  async remove(item: Transaction): Promise<void> {
    const ok = await this.ui.confirm({
      header: '刪除紀錄',
      message: `確定要刪除 ${item.fullName} 於 ${dateText(item.date)} 的 ${item.typeText}（${hours(item.hours)} 小時）嗎？此操作不能復原。`,
      confirmText: '刪除',
      danger: true,
    });
    if (!ok) {
      return;
    }
    try {
      await this.api.delete(`/transactions/${item.id}`);
      await this.ui.toast('紀錄已刪除。');
      this.closeDetail();
      await this.load(true);
    } catch (error) {
      await this.ui.toast(errorMessage(error), 'danger');
    }
  }
}
