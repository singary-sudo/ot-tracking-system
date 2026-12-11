import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Meta, Settings, User } from './models';
import { clearToken, getToken, setToken } from './session';

interface LoginResponse {
  ok: boolean;
  token: string;
  expiresAt: string;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  readonly user = signal<User | null>(null);
  readonly meta = signal<Meta | null>(null);
  readonly token = signal<string | null>(getToken());
  readonly loading = signal(false);

  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly settings = computed<Settings | null>(() => this.meta()?.settings ?? null);
  readonly employees = computed(() => this.meta()?.employees ?? []);
  readonly years = computed(() => this.meta()?.years ?? []);
  readonly canViewAll = computed(() => this.meta()?.canViewAll ?? false);
  readonly isManager = computed(() => this.meta()?.isManager ?? false);
  readonly adminPasswordSet = computed(() => this.meta()?.adminPasswordSet ?? false);

  async restore(): Promise<void> {
    const token = this.token();
    if (!token) {
      return;
    }
    try {
      await this.loadMeta();
    } catch {
      this.clearSession();
    }
  }

  async login(username: string, password: string): Promise<User> {
    this.loading.set(true);
    try {
      const response = await this.api.post<LoginResponse>('/auth/login', { username, password });
      setToken(response.token);
      this.token.set(response.token);
      this.user.set(response.user);
      await this.loadMeta();
      return response.user;
    } finally {
      this.loading.set(false);
    }
  }

  async loadMeta(): Promise<Meta> {
    const meta = await this.api.get<Meta>('/meta');
    this.meta.set(meta);
    this.user.set(meta.user);
    return meta;
  }

  async refreshUser(): Promise<void> {
    const response = await this.api.get<{ ok: boolean; user: User }>('/auth/me');
    this.user.set(response.user);
  }

  async logout(): Promise<void> {
    try {
      await this.api.post('/auth/logout');
    } catch {
      /* the local session is cleared regardless */
    } finally {
      this.clearSession();
    }
  }

  clearSession(): void {
    clearToken();
    this.token.set(null);
    this.user.set(null);
    this.meta.set(null);
  }
}
