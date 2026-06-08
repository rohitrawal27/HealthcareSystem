import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'hl-button',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <button
      [type]="type"
      [disabled]="disabled || loading"
      (click)="onClick.emit($event)"
      [ngClass]="['hl-btn', 'hl-btn-' + variant, color ? 'hl-btn-' + color : '', loading ? 'hl-btn-loading' : '']"
    >
      <mat-spinner *ngIf="loading" diameter="18" class="hl-spinner"></mat-spinner>
      <mat-icon *ngIf="icon && !loading" class="hl-btn-icon">{{ icon }}</mat-icon>
      <span class="hl-btn-label"><ng-content></ng-content></span>
    </button>
  `,
  styles: [`
    :host {
      display: inline-block;
    }
    .hl-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-family: 'Roboto', 'Helvetica Neue', sans-serif;
      font-size: 0.95rem;
      font-weight: 500;
      border-radius: 8px;
      padding: 0 20px;
      height: 44px;
      border: none;
      cursor: pointer;
      outline: none;
      transition: all 0.2s ease-in-out;
      box-sizing: border-box;
      text-decoration: none;
      width: 100%;
    }
    
    .hl-btn:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    /* Flat Variant (Filled) */
    .hl-btn-flat {
      background: #e2e8f0;
      color: #0f172a;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
    }
    .hl-btn-flat:hover:not(:disabled) {
      background: #cbd5e1;
      transform: translateY(-1px);
    }

    .hl-btn-flat.hl-btn-primary {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: #ffffff;
      box-shadow: 0 4px 10px rgba(37, 99, 235, 0.2);
    }
    .hl-btn-flat.hl-btn-primary:hover:not(:disabled) {
      background: linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%);
      box-shadow: 0 6px 14px rgba(29, 78, 216, 0.3);
      transform: translateY(-1px);
    }

    .hl-btn-flat.hl-btn-accent {
      background: linear-gradient(135deg, #0d9488 0%, #0f766e 100%);
      color: #ffffff;
      box-shadow: 0 4px 10px rgba(13, 148, 136, 0.2);
    }
    .hl-btn-flat.hl-btn-accent:hover:not(:disabled) {
      background: linear-gradient(135deg, #0f766e 0%, #115e59 100%);
      box-shadow: 0 6px 14px rgba(15, 118, 110, 0.3);
      transform: translateY(-1px);
    }

    .hl-btn-flat.hl-btn-warn {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
      color: #ffffff;
      box-shadow: 0 4px 10px rgba(239, 68, 68, 0.2);
    }
    .hl-btn-flat.hl-btn-warn:hover:not(:disabled) {
      background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
      box-shadow: 0 6px 14px rgba(220, 38, 38, 0.3);
      transform: translateY(-1px);
    }

    /* Stroked Variant */
    .hl-btn-stroked {
      background: transparent;
      border: 2px solid #cbd5e1;
      color: #334155;
    }
    .hl-btn-stroked:hover:not(:disabled) {
      background: rgba(0, 0, 0, 0.02);
      transform: translateY(-1px);
    }
    
    .hl-btn-stroked.hl-btn-primary {
      border: 2px solid #2563eb;
      color: #2563eb;
    }
    .hl-btn-stroked.hl-btn-primary:hover:not(:disabled) {
      background: rgba(37, 99, 235, 0.05);
      transform: translateY(-1px);
    }

    .hl-btn-stroked.hl-btn-accent {
      border: 2px solid #0d9488;
      color: #0d9488;
    }
    .hl-btn-stroked.hl-btn-accent:hover:not(:disabled) {
      background: rgba(13, 148, 136, 0.05);
      transform: translateY(-1px);
    }

    .hl-btn-stroked.hl-btn-warn {
      border: 2px solid #ef4444;
      color: #ef4444;
    }
    .hl-btn-stroked.hl-btn-warn:hover:not(:disabled) {
      background: rgba(239, 68, 68, 0.05);
      transform: translateY(-1px);
    }

    /* Basic Variant */
    .hl-btn-basic {
      background: transparent;
      color: #475569;
    }
    .hl-btn-basic:hover:not(:disabled) {
      background: rgba(0, 0, 0, 0.02);
    }
    .hl-btn-basic.hl-btn-primary {
      color: #2563eb;
    }
    .hl-btn-basic.hl-btn-primary:hover:not(:disabled) {
      background: rgba(37, 99, 235, 0.05);
    }
    
    .hl-btn-basic.hl-btn-accent {
      color: #0d9488;
    }
    .hl-btn-basic.hl-btn-accent:hover:not(:disabled) {
      background: rgba(13, 148, 136, 0.05);
    }

    .hl-btn-basic.hl-btn-warn {
      color: #ef4444;
    }
    .hl-btn-basic.hl-btn-warn:hover:not(:disabled) {
      background: rgba(239, 68, 68, 0.05);
    }

    .hl-spinner {
      margin-right: 8px;
    }
    .hl-btn-icon {
      font-size: 18px;
      height: 18px;
      width: 18px;
    }
    .hl-btn-label {
      display: inline-block;
    }
  `]
})
export class HlButtonComponent {
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() color: 'primary' | 'accent' | 'warn' | '' = 'primary';
  @Input() variant: 'flat' | 'stroked' | 'basic' = 'flat';
  @Input() disabled = false;
  @Input() loading = false;
  @Input() icon?: string;

  @Output() onClick = new EventEmitter<MouseEvent>();
}
