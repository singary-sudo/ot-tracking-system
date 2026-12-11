import { CommonModule } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonMenuButton,
  IonToolbar,
} from '@ionic/angular/standalone';
import { AuthService } from '../core/auth.service';
import { initials, roleShort } from '../core/format';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonButton,
    IonIcon,
  ],
  template: `
    <ion-header class="app-header">
      <ion-toolbar>
        <ion-buttons slot="start">
          @if (back()) {
            <ion-button class="back-btn" fill="clear" (click)="goBack()">
              <ion-icon slot="icon-only" name="arrow-back-outline"></ion-icon>
            </ion-button>
          } @else {
            <ion-menu-button autoHide="false"></ion-menu-button>
          }
        </ion-buttons>

        <div class="head-text">
          <span class="t">{{ title() }}</span>
          @if (subtitle()) {
            <span class="s">{{ subtitle() }}</span>
          }
        </div>

        <ion-buttons slot="end">
          <div class="user-mini hide-mobile" *ngIf="auth.user() as user">
            <div class="avatar">{{ initials(user.fullName) }}</div>
            <div class="who">
              <div class="name">{{ user.fullName }}</div>
              <div class="role">{{ roleShort(user.role) }}</div>
            </div>
          </div>
          <ion-button class="icon-btn" fill="clear" (click)="logout()" aria-label="登出">
            <ion-icon slot="icon-only" name="log-out-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
  `,
  styles: [
    `
      ion-toolbar {
        --background: rgba(255, 255, 255, 0.92);
        --border-width: 0 0 1px 0;
        --border-color: #e4ebf4;
        --min-height: 64px;
        backdrop-filter: blur(12px);
        padding: 0 6px;
      }

      .head-text {
        flex: 1;
        min-width: 0;
        padding-inline: 10px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        line-height: 1.15;
      }

      .t {
        font-size: 17px;
        font-weight: 720;
        color: #16324f;
        letter-spacing: -0.01em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .s {
        font-size: 11.5px;
        font-weight: 500;
        color: #8794a8;
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .user-mini {
        display: flex;
        align-items: center;
        gap: 9px;
        margin-right: 4px;
        padding: 4px 10px 4px 4px;
        border-radius: 999px;
        background: #f4f7fb;
        border: 1px solid #e6edf5;
      }

      .avatar {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: #1f3864;
        color: #fff;
        display: grid;
        place-items: center;
        font-size: 10.5px;
        font-weight: 700;
      }

      .who .name {
        font-size: 12px;
        font-weight: 650;
        color: #16324f;
        line-height: 1.2;
      }

      .who .role {
        font-size: 10px;
        color: #8794a8;
        margin-top: 1px;
      }

      .icon-btn {
        --color: #6b7d96;
        --padding-start: 8px;
        --padding-end: 8px;
        margin: 0;
      }

      .back-btn {
        --color: #1f3864;
      }

      ion-menu-button {
        --color: #1f3864;
      }

      @media (max-width: 991px) {
        ion-toolbar {
          --min-height: 58px;
        }
        .t {
          font-size: 15.5px;
        }
        .s {
          font-size: 10.5px;
        }
      }

      @media (min-width: 992px) {
        ion-menu-button {
          display: none;
        }
      }
    `,
  ],
})
export class PageHeaderComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly title = input('');
  readonly subtitle = input('');
  readonly back = input<string | null>(null);

  readonly initials = initials;
  readonly roleShort = roleShort;

  goBack(): void {
    const target = this.back();
    if (target) {
      void this.router.navigateByUrl(target);
    } else {
      history.back();
    }
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
