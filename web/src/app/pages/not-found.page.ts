import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="wrap">
      <div class="code">404</div>
      <h1>找不到頁面</h1>
      <p>你開啟的連結可能已經失效，或者網址輸入有誤。</p>
      <a routerLink="/app/home">返回總覽</a>
    </div>
  `,
  styles: [
    `
      .wrap {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: #f3f6fa;
        color: #16324f;
        text-align: center;
        padding: 24px;
        font-family: var(--ot-font);
      }
      .code {
        font-size: 72px;
        font-weight: 800;
        letter-spacing: -0.04em;
        color: #d7e2ef;
        line-height: 1;
      }
      h1 {
        margin-top: 12px;
        font-size: 24px;
      }
      p {
        margin-top: 8px;
        color: #7a8aa0;
        font-size: 13px;
      }
      a {
        margin-top: 22px;
        display: inline-flex;
        align-items: center;
        height: 42px;
        padding: 0 18px;
        border-radius: 11px;
        background: #1f3864;
        color: #fff;
        text-decoration: none;
        font-size: 13px;
        font-weight: 650;
      }
    `,
  ],
})
export class NotFoundPage {}
