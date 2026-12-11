import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonModal,
  IonSpinner,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
} from '@ionic/angular/standalone';
import { ApiService, errorMessage } from '../core/api.service';
import { OpeningBalanceRow } from '../core/models';
import { hours, roleShort } from '../core/format';
import { PageHeaderComponent } from '../shared/page-header.component';
import { UiService } from '../shared/ui.service';

@Component({
  selector: 'app-opening-balance',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonButton,
    IonInput,
    IonSpinner,
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    PageHeaderComponent,
  ],
  template: `
    <app-page-header
      title="期初結餘"
      subtitle="需管理密碼；所有變更均寫入稽核日誌"
    ></app-page-header>

    <ion-content class="page-content">
      <div class="page">
        @if (!unlocked()) {
          <section class="gate">
            <div class="gate-icon"><ion-icon name="lock-closed-outline"></ion-icon></div>
            <h2>需要管理密碼</h2>
            <p>
              「期初結餘」欄目只用作輸入由舊系統／人手記錄帶入的結餘。
              為防止一般使用者修改，請先輸入管理密碼。
            </p>

            <div class="gate-form">
              <ion-input
                type="password"
                [(ngModel)]="gatePassword"
                placeholder="請輸入管理密碼"
                fill="outline"
                (keyup.enter)="unlock()"
              ></ion-input>
              <ion-button class="btn" fill="solid" [disabled]="gateLoading()" (click)="unlock()">
                <ion-spinner *ngIf="gateLoading()" name="crescent" slot="start"></ion-spinner>
                解鎖
              </ion-button>
            </div>

            @if (gateError()) {
              <div class="error-box">
                <ion-icon name="alert-circle-outline"></ion-icon>
                {{ gateError() }}
              </div>
            }

            <div class="gate-hint">
              <ion-icon name="key-outline"></ion-icon>
              預設管理密碼：<code>admin123</code>（經理可在「系統設定」更改）
            </div>
          </section>
        } @else {
          <section class="unlock-bar">
            <div class="ub-left">
              <span class="ub-icon"><ion-icon name="checkmark-circle-outline"></ion-icon></span>
              <div>
                <b>已解鎖</b>
                <span>離開此頁面後會自動重新上鎖。</span>
              </div>
            </div>
            <ion-button class="btn" fill="clear" (click)="lock()">重新上鎖</ion-button>
          </section>

          <section class="card">
            <div class="card-head">
              <div>
                <h3>職員期初結餘</h3>
                <div class="sub">Opening balance carried forward from legacy records</div>
              </div>
              <ion-button class="btn" fill="outline" (click)="load()">
                <ion-icon slot="start" name="refresh-outline"></ion-icon>
                重新載入
              </ion-button>
            </div>

            @if (loading()) {
              <div class="loading-row">
                <ion-spinner name="crescent"></ion-spinner>
                載入中…
              </div>
            } @else {
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>職員</th>
                      <th>職位</th>
                      <th class="num">期初結餘</th>
                      <th class="num">目前總結餘</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of rows(); track row.userId) {
                      <tr>
                        <td>
                          <div class="who">
                            <span class="n">{{ row.fullName }}</span>
                            <span class="r">{{ roleShort(row.role) }} · {{ row.username }}</span>
                          </div>
                        </td>
                        <td class="muted">{{ row.post }} / {{ row.section }}</td>
                        <td class="num strong">{{ hours(row.openingHours) }}</td>
                        <td class="num" [class]="row.currentHours < 0 ? 'neg' : 'pos'">
                          {{ hours(row.currentHours) }}
                        </td>
                        <td class="right">
                          <ion-button class="btn small" fill="outline" (click)="edit(row)">
                            <ion-icon slot="start" name="create-outline"></ion-icon>
                            修改
                          </ion-button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>

          <div class="note">
            <ion-icon name="shield-checkmark-outline"></ion-icon>
            期初結餘會以 <code>1900-01-01</code> 記錄，任何年／月區間都會把它計入「期初結餘」。
            每次儲存均會記錄舊值、新值及操作者。
          </div>
        }
      </div>
    </ion-content>

    <ion-modal [isOpen]="editOpen()" (didDismiss)="closeEdit()" [initialBreakpoint]="0.72" [breakpoints]="[0, 0.72]">
      <ng-template>
        <ion-header class="modal-head">
          <ion-toolbar>
            <ion-title>修改期初結餘</ion-title>
            <ion-buttons slot="end">
              <ion-button (click)="closeEdit()">
                <ion-icon slot="icon-only" name="close-outline"></ion-icon>
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="modal-content">
          @if (selected(); as row) {
            <div class="edit-body">
              <div class="who-big">
                <div class="wb-avatar">{{ row.fullName.slice(-2) }}</div>
                <div>
                  <div class="wb-name">{{ row.fullName }}</div>
                  <div class="wb-sub">{{ row.post }} · {{ row.section }}</div>
                </div>
              </div>

              <div class="current-line">
                現時期初結餘：<b>{{ hours(row.openingHours) }}</b> 小時
                <span class="sep">·</span>
                目前總結餘：<b>{{ hours(row.currentHours) }}</b> 小時
              </div>

              <div class="field">
                <label>新的期初結餘（小時，可為負數）</label>
                <ion-input
                  type="number"
                  inputmode="decimal"
                  step="0.5"
                  [(ngModel)]="newHours"
                  fill="outline"
                ></ion-input>
              </div>

              <div class="field">
                <label>備註 Remarks</label>
                <ion-input [(ngModel)]="remarks" placeholder="例如：2025 年結轉" fill="outline"></ion-input>
              </div>

              @if (editError()) {
                <div class="error-box">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  {{ editError() }}
                </div>
              }

              <div class="edit-actions">
                <ion-button class="btn" fill="solid" [disabled]="saving()" (click)="save()">
                  <ion-spinner *ngIf="saving()" name="crescent" slot="start"></ion-spinner>
                  儲存
                </ion-button>
                <ion-button class="btn" fill="clear" (click)="closeEdit()">取消</ion-button>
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

      .gate {
        max-width: 460px;
        margin: 40px auto;
        text-align: center;
        background: #fff;
        border: 1px solid #e3eaf3;
        border-radius: 20px;
        padding: 34px 30px 28px;
        box-shadow: 0 14px 34px rgba(22, 50, 79, 0.08);
      }

      .gate-icon {
        width: 58px;
        height: 58px;
        margin: 0 auto 14px;
        border-radius: 17px;
        background: #eef3f9;
        color: #1f3864;
        display: grid;
        place-items: center;
        font-size: 27px;
      }

      .gate h2 {
        font-size: 21px;
        color: #16324f;
      }

      .gate p {
        margin-top: 9px;
        font-size: 12.5px;
        line-height: 1.7;
        color: #7a8aa0;
      }

      .gate-form {
        display: flex;
        gap: 9px;
        margin-top: 20px;
      }

      .gate-form ion-input {
        flex: 1;
      }

      .gate-form .btn {
        --border-radius: 10px;
        height: 44px;
        margin: 0;
      }

      .error-box {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 12px;
        padding: 9px 12px;
        border-radius: 9px;
        background: #fdecea;
        border: 1px solid #f6cfcb;
        color: #a93a34;
        font-size: 12px;
        text-align: left;
      }

      .gate-hint {
        margin-top: 18px;
        font-size: 10.5px;
        color: #9aa7ba;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
      }

      .gate-hint code,
      .note code {
        background: #eef3f9;
        padding: 1px 5px;
        border-radius: 5px;
        color: #4f6078;
      }

      .unlock-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 13px 18px;
        border-radius: 14px;
        background: #e9f7f1;
        border: 1px solid #c8ebdd;
        margin-bottom: 14px;
      }

      .ub-left {
        display: flex;
        align-items: center;
        gap: 11px;
      }

      .ub-icon {
        font-size: 22px;
        color: #12805a;
        display: flex;
      }

      .ub-left b {
        display: block;
        font-size: 13px;
        color: #0f6b4c;
      }

      .ub-left span {
        font-size: 11px;
        color: #4f8b76;
      }

      .ub-left div span {
        display: block;
        margin-top: 1px;
      }

      .card-head .btn {
        --border-radius: 9px;
        height: 36px;
        font-size: 12px;
        margin: 0;
      }

      .who {
        display: flex;
        flex-direction: column;
        line-height: 1.3;
      }

      .who .n {
        font-weight: 650;
        color: #26364e;
      }

      .who .r {
        font-size: 10.5px;
        color: #8794a8;
      }

      .right {
        text-align: right;
      }

      .btn.small {
        --border-radius: 8px;
        height: 32px;
        font-size: 11.5px;
        margin: 0;
      }

      .note {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-top: 14px;
        font-size: 11px;
        color: #9aa7ba;
        line-height: 1.6;
      }

      .note ion-icon {
        font-size: 15px;
        flex: none;
        margin-top: 1px;
      }

      .modal-head ion-toolbar {
        --background: #fff;
      }

      .modal-content {
        --background: #fff;
      }

      .edit-body {
        padding: 20px 22px 30px;
      }

      .who-big {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
      }

      .wb-avatar {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #1f3864;
        color: #fff;
        display: grid;
        place-items: center;
        font-size: 12px;
        font-weight: 700;
      }

      .wb-name {
        font-size: 15px;
        font-weight: 700;
        color: #16324f;
      }

      .wb-sub {
        font-size: 11.5px;
        color: #8794a8;
        margin-top: 1px;
      }

      .current-line {
        font-size: 12px;
        color: #5c6b82;
        background: #f6f9fd;
        border: 1px solid #e4ecf5;
        border-radius: 10px;
        padding: 10px 12px;
        margin-bottom: 16px;
      }

      .current-line b {
        color: #1f3864;
        font-variant-numeric: tabular-nums;
      }

      .current-line .sep {
        margin: 0 7px;
        color: #c2ccda;
      }

      .field {
        margin-bottom: 14px;
      }

      .field label {
        display: block;
        font-size: 11.5px;
        font-weight: 650;
        color: #6b7d96;
        margin-bottom: 5px;
      }

      .edit-actions {
        display: flex;
        gap: 10px;
        margin-top: 20px;
      }

      .edit-actions .btn {
        --border-radius: 10px;
        height: 42px;
        margin: 0;
      }
    `,
  ],
})
export class OpeningBalancePage {
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);

  readonly hours = hours;
  readonly roleShort = roleShort;

  gatePassword = '';
  readonly gateLoading = signal(false);
  readonly gateError = signal<string | null>(null);
  readonly unlocked = signal(false);
  private readonly adminPassword = signal('');

  readonly loading = signal(false);
  readonly rows = signal<OpeningBalanceRow[]>([]);

  readonly editOpen = signal(false);
  readonly selected = signal<OpeningBalanceRow | null>(null);
  readonly editError = signal<string | null>(null);
  readonly saving = signal(false);
  newHours: number | null = null;
  remarks = '';

  async unlock(): Promise<void> {
    if (this.gateLoading()) {
      return;
    }
    this.gateError.set(null);
    if (!this.gatePassword) {
      this.gateError.set('請輸入管理密碼。');
      return;
    }
    this.gateLoading.set(true);
    try {
      await this.api.post('/admin/verify-password', { password: this.gatePassword });
      this.adminPassword.set(this.gatePassword);
      this.unlocked.set(true);
      this.gatePassword = '';
      await this.load();
    } catch (error) {
      this.gateError.set(errorMessage(error));
    } finally {
      this.gateLoading.set(false);
    }
  }

  lock(): void {
    this.unlocked.set(false);
    this.adminPassword.set('');
    this.rows.set([]);
  }

  ionViewWillLeave(): void {
    this.lock();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const response = await this.api.get<{ items: OpeningBalanceRow[] }>('/opening-balances', undefined, {
        headers: { 'X-Admin-Password': this.adminPassword() },
      });
      this.rows.set(response.items);
    } catch (error) {
      await this.ui.toast(errorMessage(error), 'danger');
    } finally {
      this.loading.set(false);
    }
  }

  edit(row: OpeningBalanceRow): void {
    this.selected.set(row);
    this.newHours = row.openingHours;
    this.remarks = '';
    this.editError.set(null);
    this.editOpen.set(true);
  }

  closeEdit(): void {
    this.editOpen.set(false);
    this.selected.set(null);
  }

  async save(): Promise<void> {
    const row = this.selected();
    if (!row || this.saving()) {
      return;
    }
    if (this.newHours === null || !Number.isFinite(Number(this.newHours))) {
      this.editError.set('請輸入期初時數（0 表示沒有期初結餘）。');
      return;
    }

    this.saving.set(true);
    this.editError.set(null);
    try {
      const result = await this.api.put<{ message: string }>(
        `/opening-balances/${row.userId}`,
        { hours: Number(this.newHours), remarks: this.remarks },
        { headers: { 'X-Admin-Password': this.adminPassword() } }
      );
      await this.ui.toast(result.message || '期初結餘已更新。');
      this.closeEdit();
      await this.load();
    } catch (error) {
      const message = errorMessage(error);
      this.editError.set(message);
      if (message.includes('管理密碼')) {
        this.lock();
      }
    } finally {
      this.saving.set(false);
    }
  }
}
