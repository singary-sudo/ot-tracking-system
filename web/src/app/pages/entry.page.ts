import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { BalanceRow, Transaction } from '../core/models';
import { dateText, hours, todayIso } from '../core/format';
import { PageHeaderComponent } from '../shared/page-header.component';
import { UiService } from '../shared/ui.service';

interface CreateResponse {
  ok: boolean;
  item: Transaction;
  balance: number;
  suggestForm: 'ot-application' | 'toil';
  message: string;
}

@Component({
  selector: 'app-entry',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonButton,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
    PageHeaderComponent,
  ],
  template: `
    <app-page-header
      title="新增紀錄"
      subtitle="記錄超時工作（＋）或補假使用（－）"
      back="/app/home"
    ></app-page-header>

    <ion-content class="page-content">
      <div class="page narrow">
        <div class="entry-grid">
          <section class="card card-pad form-card">
            <div class="form-title">
              <div>
                <h3>{{ transType === 'EARN' ? '記錄超時工作' : '記錄補假使用' }}</h3>
                <p>
                  {{
                    transType === 'EARN'
                      ? '輸入加班日期及時數，儲存後可即時列印 OT 申請表。'
                      : '輸入補假日期及時數，儲存後可即時列印補假申請表（TOIL）。'
                  }}
                </p>
              </div>
              <span class="pill" [class]="transType === 'EARN' ? 'earn' : 'use'">
                {{ transType === 'EARN' ? '＋ Earn' : '− Use' }}
              </span>
            </div>

            <div class="type-segment">
              <ion-segment [(ngModel)]="transType" (ionChange)="onTypeChange()">
                <ion-segment-button value="EARN">
                  <ion-icon name="time-outline"></ion-icon>
                  <span>超時工作 (+) Earn</span>
                </ion-segment-button>
                <ion-segment-button value="USE">
                  <ion-icon name="swap-horizontal-outline"></ion-icon>
                  <span>補假使用 (−) Use</span>
                </ion-segment-button>
              </ion-segment>
            </div>

            <div class="form-fields">
              @if (auth.canViewAll()) {
                <div class="field">
                  <label>職員 Employee <span class="req">*</span></label>
                  <ion-select [(ngModel)]="userId" interface="popover" (ionChange)="onEmployeeChange()">
                    @for (e of auth.employees(); track e.id) {
                      <ion-select-option [value]="e.id">{{ e.fullName }}（{{ e.post }}）</ion-select-option>
                    }
                  </ion-select>
                </div>
              }

              <div class="field">
                <label>日期 Date <span class="req">*</span></label>
                <ion-input type="date" [(ngModel)]="transDate" (ionChange)="onDateChange()" fill="outline"></ion-input>
              </div>

              <div class="field">
                <label>時數 Hours <span class="req">*</span></label>
                <ion-select
                  [(ngModel)]="hoursInput"
                  interface="popover"
                  placeholder="選擇時數（30 分鐘為單位）"
                  fill="outline"
                >
                  @for (h of hourOptions; track h) {
                    <ion-select-option [value]="h" [disabled]="transType === 'EARN' && h > remainingCap()">
                      {{ hours(h) }} 小時
                    </ion-select-option>
                  }
                </ion-select>
                <span class="help">每格 30 分鐘（0.5 小時）；每月超時工作上限定於 60 小時。</span>
                @if (transType === 'EARN') {
                  <div class="month-cap" [class.limit]="remainingCap() <= 0">
                    <ion-icon name="time-outline"></ion-icon>
                    本月已賺 {{ hours(monthEarned()) }} / 60 小時 · 尚餘 {{ hours(remainingCap()) }}
                  </div>
                }
              </div>

              <div class="field span-2">
                <label>工作性質／備註 Remarks</label>
                <ion-input
                  [(ngModel)]="remarks"
                  placeholder="例如：週末活動支援、系統上線支援"
                  fill="outline"
                ></ion-input>
              </div>

              <div class="field">
                <label>文件編號 Ref.</label>
                <ion-input [(ngModel)]="sourceDoc" placeholder="例如：OT-2026-031（選填）" fill="outline"></ion-input>
              </div>

              <div class="field balance-preview">
                <label>目前結餘 Balance</label>
                <div class="bp-value" [class]="currentBalance < 0 ? 'neg' : 'pos'">
                  {{ hours(currentBalance) }} <small>小時</small>
                </div>
                <span class="help">
                  儲存後：{{ hours(currentBalance + delta) }} 小時
                </span>
              </div>
            </div>

            @if (error()) {
              <div class="error-box">
                <ion-icon name="alert-circle-outline"></ion-icon>
                {{ error() }}
              </div>
            }

            <div class="form-actions">
              <ion-button class="btn" fill="solid" [disabled]="saving()" (click)="save(false)">
                <ion-spinner *ngIf="saving()" name="crescent" slot="start"></ion-spinner>
                儲存 Save
              </ion-button>
              <ion-button class="btn" fill="outline" [disabled]="saving()" (click)="save(true)">
                儲存並繼續
              </ion-button>
              <ion-button class="btn" fill="clear" (click)="clear()">清除</ion-button>
            </div>
          </section>

          <aside class="side">
            <section class="card card-pad">
              <h3 class="side-title">最近紀錄</h3>
              @if (recent().length === 0) {
                <p class="muted small">未有紀錄。</p>
              } @else {
                <div class="mini-list">
                  @for (item of recent(); track item.id) {
                    <div class="mini-row">
                      <span class="mini-date">{{ item.date.slice(5) }}</span>
                      <span class="mini-remark">{{ item.remarks || item.typeText }}</span>
                      <span class="mini-hours" [class]="item.signed < 0 ? 'neg' : 'pos'">
                        {{ item.signed < 0 ? '−' : '+' }}{{ hours(Math.abs(item.signed)) }}
                      </span>
                    </div>
                  }
                </div>
              }
            </section>

            <section class="card card-pad tips">
              <h3 class="side-title">提示</h3>
              <ul>
                <li>日期可以是過去或今天；未來日期請先確認。</li>
                <li>期初結餘不能在這裡修改，請用「期初結餘」頁面。</li>
                <li>儲存後會問你是否即時預覽申請表。</li>
                <li>所有紀錄均會寫入稽核日誌。</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .entry-grid {
        display: grid;
        grid-template-columns: 1.55fr 0.85fr;
        gap: 18px;
      }

      .form-title {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
      }

      .form-title h3 {
        font-size: 18px;
        color: #16324f;
        letter-spacing: -0.01em;
      }

      .form-title p {
        margin-top: 5px;
        font-size: 12.5px;
        color: #8794a8;
        line-height: 1.55;
        max-width: 440px;
      }

      .type-segment {
        margin: 20px 0 6px;
      }

      .type-segment ion-segment-button {
        --padding-top: 6px;
        --padding-bottom: 6px;
        min-height: 46px;
        font-size: 12.5px;
      }

      .type-segment ion-icon {
        font-size: 17px;
        margin-bottom: 2px;
      }

      .form-fields {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 15px 16px;
        margin-top: 16px;
      }

      .form-fields .span-2 {
        grid-column: span 2;
      }

      .balance-preview {
        padding: 10px 12px;
        border-radius: 11px;
        background: #f6f9fd;
        border: 1px solid #e4ecf5;
      }

      .balance-preview label {
        margin-bottom: 2px;
      }

      .bp-value {
        font-size: 24px;
        font-weight: 750;
        font-variant-numeric: tabular-nums;
        color: #1f3864;
        line-height: 1.2;
      }

      .bp-value.pos {
        color: #12805a;
      }

      .bp-value.neg {
        color: #c2413b;
      }

      .bp-value small {
        font-size: 10.5px;
        font-weight: 600;
        color: #8794a8;
      }

      .error-box {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 14px;
        padding: 10px 13px;
        border-radius: 10px;
        background: #fdecea;
        border: 1px solid #f6cfcb;
        color: #a93a34;
        font-size: 12.5px;
      }

      .form-actions {
        display: flex;
        gap: 10px;
        margin-top: 20px;
        flex-wrap: wrap;
        padding-top: 16px;
        border-top: 1px solid #edf1f6;
      }

      .form-actions .btn {
        --border-radius: 11px;
        height: 42px;
        font-size: 13.5px;
        margin: 0;
      }

      .side {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .side-title {
        font-size: 14px;
        font-weight: 700;
        color: #16324f;
        margin-bottom: 12px;
      }

      .mini-list {
        display: grid;
        gap: 2px;
      }

      .mini-row {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 7px 0;
        border-bottom: 1px dashed #edf1f6;
        font-size: 12px;
      }

      .mini-row:last-child {
        border-bottom: 0;
      }

      .mini-date {
        color: #8794a8;
        font-variant-numeric: tabular-nums;
        flex: none;
      }

      .mini-remark {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: #4f6078;
      }

      .mini-hours {
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        flex: none;
      }

      .mini-hours.pos {
        color: #12805a;
      }

      .mini-hours.neg {
        color: #c2413b;
      }

      .tips ul {
        margin: 0;
        padding-left: 16px;
        display: grid;
        gap: 7px;
        font-size: 12px;
        color: #6b7d96;
        line-height: 1.55;
      }

      .month-cap {
        margin-top: 6px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border-radius: 999px;
        background: #eaf5ef;
        color: #0f6b4c;
        font-size: 11px;
        font-weight: 650;
      }

      .month-cap.limit {
        background: #fdecea;
        color: #b03a34;
      }

      @media (max-width: 980px) {
        .entry-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 620px) {
        .form-fields {
          grid-template-columns: 1fr;
        }
        .form-fields .span-2 {
          grid-column: span 1;
        }
      }
    `,
  ],
})
export class EntryPage {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly ui = inject(UiService);

  readonly hours = hours;
  readonly dateText = dateText;
  readonly Math = Math;
  readonly hourOptions = Array.from({ length: 120 }, (_, index) => (index + 1) / 2);
  readonly monthEarned = signal(0);

  transType: 'EARN' | 'USE' = 'EARN';
  userId = this.auth.user()?.id ?? 0;
  transDate = todayIso();
  hoursInput: number | null = null;
  remarks = '';
  sourceDoc = '';

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly recent = signal<Transaction[]>([]);
  readonly balances = signal<BalanceRow[]>([]);

  get currentBalance(): number {
    const row = this.balances().find((item) => item.userId === this.userId);
    return row?.balanceHours ?? 0;
  }

  get delta(): number {
    const value = Math.abs(Number(this.hoursInput ?? 0));
    return this.transType === 'USE' ? -value : value;
  }

  remainingCap(): number {
    return Math.max(0, Math.round((60 - this.monthEarned()) * 2) / 2);
  }

  constructor() {
    const type = this.route.snapshot.queryParamMap.get('type');
    if (type === 'USE') {
      this.transType = 'USE';
    }
    this.userId = this.auth.user()?.id ?? 0;
    void this.loadBalances();
    void this.loadRecent();
    void this.loadMonthEarned();
  }

  onTypeChange(): void {
    this.error.set(null);
  }

  onDateChange(): void {
    this.error.set(null);
    void this.loadMonthEarned();
  }

  onEmployeeChange(): void {
    void this.loadRecent();
    void this.loadMonthEarned();
  }

  async loadMonthEarned(): Promise<void> {
    const [year, month] = (this.transDate || '').split('-').map(Number);
    if (!year || !month) {
      this.monthEarned.set(0);
      return;
    }
    try {
      const response = await this.api.get<{ rows: { userId: number; earnedHours: number }[] }>(
        '/summary/monthly',
        { year, month, userId: this.userId }
      );
      const row = response.rows.find((item) => item.userId === this.userId) ?? response.rows[0];
      this.monthEarned.set(row?.earnedHours ?? 0);
    } catch {
      this.monthEarned.set(0);
    }
  }

  async loadBalances(): Promise<void> {
    try {
      const response = await this.api.get<{ rows: BalanceRow[] }>('/balances');
      this.balances.set(response.rows);
    } catch {
      /* balance preview is best-effort */
    }
  }

  async loadRecent(): Promise<void> {
    try {
      const response = await this.api.get<{ items: Transaction[] }>('/transactions', {
        userId: this.userId,
        pageSize: 5,
      });
      this.recent.set(response.items);
    } catch {
      this.recent.set([]);
    }
  }

  clear(): void {
    this.hoursInput = null;
    this.remarks = '';
    this.sourceDoc = '';
    this.transDate = todayIso();
    this.error.set(null);
    void this.loadMonthEarned();
  }

  async save(keepOpen: boolean): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.error.set(null);

    const value = Number(this.hoursInput ?? 0);
    if (!this.transDate) {
      this.error.set('請輸入日期。');
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      this.error.set('請選擇有效的時數（大於 0）。');
      return;
    }
    if (Math.abs(value * 2 - Math.round(value * 2)) > 0.00001) {
      this.error.set('時數必須以 30 分鐘（0.5 小時）為單位。');
      return;
    }
    if (value > 60) {
      this.error.set('每筆時數上限為 60 小時。');
      return;
    }
    if (this.transType === 'EARN' && value > this.remainingCap() + 0.00001) {
      this.error.set(`本月超時工作尚餘 ${hours(this.remainingCap())} 小時，不能超過 60 小時上限。`);
      return;
    }

    this.saving.set(true);
    try {
      const response = await this.api.post<CreateResponse>('/transactions', {
        userId: this.userId,
        transDate: this.transDate,
        transType: this.transType,
        hours: value,
        remarks: this.remarks,
        sourceDoc: this.sourceDoc,
      });

      await this.ui.toast(response.message);
      await this.loadBalances();
      await this.loadRecent();
      await this.loadMonthEarned();

      const printIt = await this.ui.confirm({
        header: '列印申請表',
        message:
          this.transType === 'EARN'
            ? '紀錄已儲存。要即時預覽「OT 申請表」嗎？'
            : '紀錄已儲存。要即時預覽「補假申請表 TOIL」嗎？',
        confirmText: '預覽',
        cancelText: '稍後',
      });

      if (printIt) {
        await this.router.navigate([`/print/${response.suggestForm}`], {
          queryParams: { id: response.item.id },
        });
        return;
      }

      if (keepOpen) {
        this.clear();
      } else {
        await this.router.navigateByUrl('/app/records');
      }
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
