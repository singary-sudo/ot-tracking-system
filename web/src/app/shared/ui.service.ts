import { Injectable, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular/standalone';

@Injectable({ providedIn: 'root' })
export class UiService {
  private readonly toastController = inject(ToastController);
  private readonly alertController = inject(AlertController);

  async toast(message: string, color: 'success' | 'danger' | 'warning' | 'medium' = 'success'): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color,
      duration: 2600,
      position: 'bottom',
      buttons: [{ text: '關閉', role: 'cancel' }],
    });
    await toast.present();
  }

  async confirm(options: {
    header: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
  }): Promise<boolean> {
    const alert = await this.alertController.create({
      header: options.header,
      message: options.message,
      cssClass: 'ot-confirm',
      buttons: [
        { text: options.cancelText ?? '取消', role: 'cancel' },
        {
          text: options.confirmText ?? '確定',
          role: 'confirm',
          cssClass: options.danger ? 'alert-danger' : '',
        },
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss();
    return result.role === 'confirm';
  }

  async prompt(options: {
    header: string;
    message?: string;
    label?: string;
    value?: string;
    inputType?: 'text' | 'password' | 'number';
    confirmText?: string;
  }): Promise<string | null> {
    const alert = await this.alertController.create({
      header: options.header,
      message: options.message,
      inputs: [
        {
          name: 'value',
          type: options.inputType ?? 'text',
          label: options.label,
          value: options.value ?? '',
          placeholder: options.label,
        },
      ],
      buttons: [
        { text: '取消', role: 'cancel' },
        { text: options.confirmText ?? '確定', role: 'confirm' },
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss<{ values?: { value?: string } }>();
    if (result.role !== 'confirm') {
      return null;
    }
    return result.data?.values?.value ?? '';
  }
}
