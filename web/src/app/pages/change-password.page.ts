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
import { PageHeaderComponent } from '../shared/page-header.component';
import { UiService } from '../shared/ui.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon, IonButton, IonInput, IonSpinner, PageHeaderComponent],
  template: `
    <app-page-header title="更改密碼" subtitle="更新你的登入密碼"></app-page-header>

    <ion-content class="page-content">
      <div class="page narrow">
        <section class="card card-pad">
          <div class="who">
            <div class="avatar">{{ (auth.user()?.fullName || 'OT').slice(-2) }}</div>
            <div>
              <div class="name">{{ auth.user()?.fullName }}</div>
              <div class="sub">{{ auth.user()?.username }} · {{ auth.user()?.role }}</div>
            </div>
          </div>

          <hr class="sep" />

          <div class="field">
            <label>現有密碼 Current password <span class="req">*</span></label>
            <ion-input type="password" [(ngModel)]="oldPassword" fill="outline" autocomplete="current-password"></ion-input>
          </div>
          <div class="field">
            <label>新密碼 New password <span class="req">*</span></label>
            <ion-input type="password" [(ngModel)]="newPassword" fill="outline" autocomplete="new-password"></ion-input>
            <span class="help">
              最少 {{ auth.settings()?.minPasswordLength || 8 }} 個字元，需包含字母及數字。
            </span>
          </div>
          <div class="field">
            <label>確認新密碼 Confirm <span class="req">*</span></label>
            <ion-input type="password" [(ngModel)]="confirmPassword" fill="outline" autocomplete="new-password"></ion-input>
          </div>

          @if (error()) {
            <div class="error-box">
              <ion-icon name="alert-circle-outline"></ion-icon>
              {{ error() }}
            </div>
          }

          @if (success()) {
            <div class="ok-box">
              <ion-icon name="checkmark-circle-outline"></ion-icon>
              密碼已更新，請記住新密碼。
            </div>
          }

          <div class="actions">
            <ion-button class="btn" fill="solid" [disabled]="saving()" (click)="save()">
              <ion-spinner *ngIf="saving()" name="crescent" slot="start"></ion-spinner>
              更新密碼
            </ion-button>
            <ion-button class="btn" fill="clear" (click)="clear()">清除</ion-button>
          </div>
        </section>

        <div class="note">
          <ion-icon name="lock-closed-outline"></ion-icon>
          忘記密碼時，系統沒有電郵重設功能，請聯絡經理在「使用者管理」重設。
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .who {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .avatar {
        width: 46px;
        height: 46px;
        border-radius: 13px;
        background: #1f3864;
        color: #fff;
        display: grid;
        place-items: center;
        font-size: 13px;
        font-weight: 700;
      }

      .name {
        font-size: 16px;
        font-weight: 700;
        color: #16324f;
      }

      .sub {
        font-size: 11.5px;
        color: #8794a8;
        margin-top: 2px;
      }

      .field {
        margin-bottom: 15px;
      }

      .field label {
        display: block;
        font-size: 12px;
        font-weight: 650;
        color: #4f6078;
        margin-bottom: 6px;
      }

      .req {
        color: #c2413b;
      }

      .help {
        display: block;
        font-size: 10.5px;
        color: #9aa7ba;
        margin-top: 3px;
      }

      .error-box,
      .ok-box {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 9px;
        font-size: 12px;
      }

      .error-box {
        background: #fdecea;
        border: 1px solid #f6cfcb;
        color: #a93a34;
      }

      .ok-box {
        background: #e9f7f1;
        border: 1px solid #c8ebdd;
        color: #0f6b4c;
      }

      .actions {
        display: flex;
        gap: 10px;
        margin-top: 18px;
      }

      .actions .btn {
        --border-radius: 10px;
        height: 44px;
        margin: 0;
      }

      .note {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 14px;
        font-size: 11px;
        color: #9aa7ba;
      }
    `,
  ],
})
export class ChangePasswordPage {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);

  oldPassword = '';
  newPassword = '';
  confirmPassword = '';

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal(false);

  clear(): void {
    this.oldPassword = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.error.set(null);
    this.success.set(false);
  }

  async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.error.set(null);
    this.success.set(false);

    if (!this.oldPassword || !this.newPassword) {
      this.error.set('請輸入現有密碼及新密碼。');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.error.set('兩次輸入的新密碼不一致。');
      return;
    }

    this.saving.set(true);
    try {
      await this.api.post('/auth/change-password', {
        oldPassword: this.oldPassword,
        newPassword: this.newPassword,
        confirmPassword: this.confirmPassword,
      });
      this.success.set(true);
      this.oldPassword = '';
      this.newPassword = '';
      this.confirmPassword = '';
      await this.ui.toast('密碼已更新。');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
