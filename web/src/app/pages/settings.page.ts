import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonSpinner,
} from '@ionic/angular/standalone';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Settings } from '../core/models';
import { PageHeaderComponent } from '../shared/page-header.component';
import { UiService } from '../shared/ui.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon, IonButton, IonInput, IonSpinner, PageHeaderComponent],
  template: `
    <app-page-header title="系統設定" subtitle="部門資料、報表標題及管理密碼"></app-page-header>

    <ion-content class="page-content">
      <div class="page narrow">
        @if (loading()) {
          <div class="loading-row">
            <ion-spinner name="crescent"></ion-spinner>
            載入設定…
          </div>
        } @else {
          <section class="card card-pad">
            <div class="section-head">
              <span class="sh-icon blue"><ion-icon name="briefcase-outline"></ion-icon></span>
              <div>
                <h3>機構資料</h3>
                <p>顯示在報表頂部，交貨前請填寫客戶的部門名稱及組別。</p>
              </div>
            </div>

            <div class="field-grid">
              <div class="field span-2">
                <label>部門名稱 Organisation <span class="req">*</span></label>
                <ion-input [(ngModel)]="orgName" fill="outline"></ion-input>
              </div>
              <div class="field">
                <label>組別 Section</label>
                <ion-input [(ngModel)]="orgSection" fill="outline"></ion-input>
              </div>
              <div class="field">
                <label>報表標題 Report title</label>
                <ion-input [(ngModel)]="reportTitle" fill="outline"></ion-input>
              </div>
            </div>

            @if (orgName.includes('請在系統設定修改')) {
              <div class="warn-box">
                <ion-icon name="alert-circle-outline"></ion-icon>
                部門名稱仍是預設值，報表會顯示「部門名稱（請在系統設定修改）」。
              </div>
            }
          </section>

          <section class="card card-pad">
            <div class="section-head">
              <span class="sh-icon navy"><ion-icon name="key-outline"></ion-icon></span>
              <div>
                <h3>密碼政策</h3>
                <p>套用於新密碼及重設密碼。</p>
              </div>
            </div>

            <div class="field small-field">
              <label>密碼最短長度</label>
              <ion-input type="number" min="6" max="32" [(ngModel)]="minLength" fill="outline"></ion-input>
              <span class="help">最少 6，最多 32；預設 8。</span>
            </div>
          </section>

          <section class="card card-pad">
            <div class="section-head">
              <span class="sh-icon amber"><ion-icon name="lock-closed-outline"></ion-icon></span>
              <div>
                <h3>期初結餘管理密碼</h3>
                <p>進入「期初結餘」頁面時需要輸入。留空表示不變更。</p>
              </div>
            </div>

            <div class="field-grid">
              <div class="field">
                <label>新管理密碼</label>
                <ion-input type="password" [(ngModel)]="adminPassword" fill="outline" placeholder="留空表示不變"></ion-input>
              </div>
              <div class="field">
                <label>確認管理密碼</label>
                <ion-input type="password" [(ngModel)]="adminPassword2" fill="outline"></ion-input>
              </div>
            </div>

            <div class="callout">
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              預設管理密碼為 <code>admin123</code>。正式使用前請改為客戶自己的密碼。
            </div>
          </section>

          @if (error()) {
            <div class="error-box">
              <ion-icon name="alert-circle-outline"></ion-icon>
              {{ error() }}
            </div>
          }

          <div class="save-row">
            <ion-button class="btn" fill="solid" [disabled]="saving()" (click)="save()">
              <ion-spinner *ngIf="saving()" name="crescent" slot="start"></ion-spinner>
              儲存設定
            </ion-button>
            <ion-button class="btn" fill="clear" (click)="load()">重新載入</ion-button>
          </div>

          <section class="meta-card">
            <div><span>版本</span><b>{{ auth.settings()?.appVersion || '2.0.0' }}</b></div>
            <div><span>管理密碼</span><b>{{ adminPasswordSet() ? '已設定' : '未設定' }}</b></div>
            <div><span>時區</span><b>Asia/Hong_Kong</b></div>
            <div><span>架構</span><b>Angular + Ionic PWA / PHP + MySQL</b></div>
          </section>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .card {
        margin-bottom: 14px;
      }

      .section-head {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 18px;
      }

      .sh-icon {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        display: grid;
        place-items: center;
        font-size: 19px;
        flex: none;
      }

      .sh-icon.blue {
        background: #e8f1fb;
        color: #2e75b6;
      }

      .sh-icon.navy {
        background: #eaf0f8;
        color: #1f3864;
      }

      .sh-icon.amber {
        background: #fdf3dd;
        color: #a16207;
      }

      .section-head h3 {
        font-size: 15px;
        color: #16324f;
      }

      .section-head p {
        margin-top: 3px;
        font-size: 11.5px;
        color: #8794a8;
        line-height: 1.5;
      }

      .warn-box,
      .callout {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-top: 14px;
        padding: 10px 12px;
        border-radius: 9px;
        font-size: 11.5px;
        line-height: 1.55;
      }

      .warn-box {
        background: #fdf3dd;
        border: 1px solid #f2dfb4;
        color: #8a5a0a;
      }

      .callout {
        background: #f6f9fd;
        border: 1px solid #e4ecf5;
        color: #5c6b82;
      }

      .warn-box ion-icon,
      .callout ion-icon {
        font-size: 15px;
        flex: none;
        margin-top: 1px;
      }

      .callout code {
        background: #e9eff7;
        padding: 1px 5px;
        border-radius: 4px;
      }

      .small-field {
        max-width: 220px;
      }

      .help {
        font-size: 10.5px;
        color: #9aa7ba;
        margin-top: 3px;
      }

      .save-row {
        display: flex;
        gap: 10px;
        margin-top: 4px;
      }

      .save-row .btn {
        --border-radius: 10px;
        height: 44px;
        margin: 0;
      }

      .error-box {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
        padding: 10px 12px;
        border-radius: 9px;
        background: #fdecea;
        border: 1px solid #f6cfcb;
        color: #a93a34;
        font-size: 12px;
      }

      .meta-card {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1px;
        margin-top: 18px;
        border-radius: 14px;
        overflow: hidden;
        border: 1px solid #e3eaf3;
        background: #e3eaf3;
      }

      .meta-card > div {
        background: #fff;
        padding: 12px 15px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .meta-card span {
        font-size: 11px;
        color: #8794a8;
      }

      .meta-card b {
        font-size: 11.5px;
        color: #26364e;
      }
    `,
  ],
})
export class SettingsPage {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly adminPasswordSet = signal(false);

  orgName = '';
  orgSection = '';
  reportTitle = '';
  minLength = 8;
  adminPassword = '';
  adminPassword2 = '';

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const response = await this.api.get<{ settings: Settings; adminPasswordSet: boolean }>('/config');
      const settings = response.settings;
      this.orgName = settings.orgName;
      this.orgSection = settings.orgSection;
      this.reportTitle = settings.reportTitle;
      this.minLength = settings.minPasswordLength;
      this.adminPasswordSet.set(response.adminPasswordSet);
      this.adminPassword = '';
      this.adminPassword2 = '';
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.error.set(null);
    if (!this.orgName.trim()) {
      this.error.set('請輸入部門名稱。');
      return;
    }
    if (this.adminPassword && this.adminPassword !== this.adminPassword2) {
      this.error.set('兩次輸入的管理密碼不一致。');
      return;
    }

    this.saving.set(true);
    try {
      const changedAdminPassword = this.adminPassword !== '';
      const result = await this.api.put<{ message: string; settings: Settings }>('/config', {
        orgName: this.orgName.trim(),
        orgSection: this.orgSection.trim(),
        reportTitle: this.reportTitle.trim(),
        minPasswordLength: Number(this.minLength) || 8,
        adminPassword: this.adminPassword,
        adminPasswordConfirm: this.adminPassword2,
      });
      await this.auth.loadMeta();
      this.adminPassword = '';
      this.adminPassword2 = '';
      this.adminPasswordSet.set(this.adminPasswordSet() || changedAdminPassword);
      await this.ui.toast(result.message || '設定已儲存。');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
