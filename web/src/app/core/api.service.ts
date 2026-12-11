import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { DemoBackend } from './demo-backend';

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  headers?: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly demo = inject(DemoBackend);

  /** Works from any sub-directory: <base href> + "api". */
  readonly root = new URL('api/', document.baseURI).toString().replace(/\/+$/, '');

  async get<T>(
    path: string,
    params?: Record<string, QueryValue>,
    options: RequestOptions = {}
  ): Promise<T> {
    let httpParams = new HttpParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== null && value !== undefined && value !== '') {
          httpParams = httpParams.set(key, String(value));
        }
      }
    }
    if (environment.demo) {
      return this.demo.handle<T>('GET', path, params, undefined, options.headers);
    }
    return firstValueFrom(
      this.http.get<T>(this.url(path), {
        params: httpParams,
        ...(options.headers ? { headers: options.headers } : {}),
      })
    );
  }

  async post<T>(path: string, body: unknown = {}, options: RequestOptions = {}): Promise<T> {
    if (environment.demo) {
      return this.demo.handle<T>('POST', path, undefined, body, options.headers);
    }
    return firstValueFrom(
      this.http.post<T>(this.url(path), body, options.headers ? { headers: options.headers } : {})
    );
  }

  async put<T>(path: string, body: unknown = {}, options: RequestOptions = {}): Promise<T> {
    if (environment.demo) {
      return this.demo.handle<T>('PUT', path, undefined, body, options.headers);
    }
    return firstValueFrom(
      this.http.put<T>(this.url(path), body, options.headers ? { headers: options.headers } : {})
    );
  }

  async delete<T>(path: string): Promise<T> {
    if (environment.demo) {
      return this.demo.handle<T>('DELETE', path);
    }
    return firstValueFrom(this.http.delete<T>(this.url(path)));
  }

  async getBlob(path: string, params?: Record<string, QueryValue>): Promise<Blob> {
    if (environment.demo) {
      return this.demo.download(path, params);
    }
    let httpParams = new HttpParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== null && value !== undefined && value !== '') {
          httpParams = httpParams.set(key, String(value));
        }
      }
    }
    return firstValueFrom(
      this.http.get(this.url(path), { params: httpParams, responseType: 'blob' })
    );
  }

  private url(path: string): string {
    return this.root + (path.startsWith('/') ? path : '/' + path);
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (body && typeof body === 'object' && 'message' in body) {
      const message = (body as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim() !== '') {
        return message;
      }
    }
    if (error.status === 0) {
      return '無法連接伺服器，請檢查網絡或 API 設定。';
    }
    if (error.status === 401) {
      return '登入已逾時，請重新登入。';
    }
    if (error.status === 403) {
      return '你的角色沒有此權限。';
    }
    if (error.status === 404) {
      return '找不到所需資料。';
    }
    if (error.status >= 500) {
      return '伺服器發生錯誤，請稍後再試。';
    }
    return `請求失敗（${error.status}）。`;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return '發生未知錯誤。';
}
