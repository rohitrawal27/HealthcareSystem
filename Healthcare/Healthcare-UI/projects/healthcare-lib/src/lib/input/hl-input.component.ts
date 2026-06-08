import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'hl-input',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatIconModule],
  template: `
    <mat-form-field class="hl-form-field" appearance="outline">
      <mat-label *ngIf="label">{{ label }}</mat-label>
      
      <mat-icon matPrefix *ngIf="prefixIcon" class="hl-input-icon">{{ prefixIcon }}</mat-icon>
      
      <input
        matInput
        [type]="type === 'password' && showPassword ? 'text' : type"
        [placeholder]="placeholder"
        [formControl]="control"
        [required]="required"
        [readonly]="readonly"
      />

      <button
        type="button"
        matSuffix
        *ngIf="type === 'password'"
        (click)="showPassword = !showPassword"
        class="hl-password-toggle"
        style="border: none; background: transparent; cursor: pointer; display: flex; align-items: center;"
      >
        <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
      </button>

      <mat-icon matSuffix *ngIf="suffixIcon && type !== 'password'" class="hl-input-icon">{{ suffixIcon }}</mat-icon>

      <mat-error *ngIf="control.invalid && control.touched">
        {{ getErrorMessage() }}
      </mat-error>
    </mat-form-field>
  `,
  styles: [`
    .hl-form-field {
      width: 100%;
      margin-bottom: 8px;
    }
    .hl-input-icon {
      color: rgba(0, 0, 0, 0.54);
      margin-right: 8px;
    }
    .hl-password-toggle {
      color: rgba(0, 0, 0, 0.54);
    }
  `]
})
export class HlInputComponent {
  @Input() label = '';
  @Input() placeholder = '';
  @Input() type: 'text' | 'password' | 'email' | 'number' | 'date' | 'tel' = 'text';
  @Input() control = new FormControl();
  @Input() required = false;
  @Input() readonly = false;
  @Input() prefixIcon?: string;
  @Input() suffixIcon?: string;

  showPassword = false;

  getErrorMessage(): string {
    if (this.control.hasError('required')) {
      return `${this.label || 'Field'} is required`;
    }
    if (this.control.hasError('email')) {
      return 'Please enter a valid email address';
    }
    if (this.control.hasError('minlength')) {
      const minLength = this.control.errors?.['minlength'].requiredLength;
      return `Minimum length is ${minLength} characters`;
    }
    return 'Invalid field value';
  }
}
