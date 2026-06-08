import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';

export interface HlSelectOption {
  value: any;
  label: string;
}

@Component({
  selector: 'hl-select',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatSelectModule, MatIconModule],
  template: `
    <mat-form-field class="hl-form-field" appearance="outline">
      <mat-label *ngIf="label">{{ label }}</mat-label>
      
      <mat-icon matPrefix *ngIf="prefixIcon" class="hl-select-icon">{{ prefixIcon }}</mat-icon>
      
      <mat-select [formControl]="control" [required]="required">
        <mat-option *ngIf="placeholder" [value]="null" disabled>{{ placeholder }}</mat-option>
        <mat-option *ngFor="let option of options" [value]="option.value">
          {{ option.label }}
        </mat-option>
      </mat-select>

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
    .hl-select-icon {
      color: rgba(0, 0, 0, 0.54);
      margin-right: 8px;
    }
  `]
})
export class HlSelectComponent {
  @Input() label = '';
  @Input() placeholder = '';
  @Input() options: HlSelectOption[] = [];
  @Input() control = new FormControl();
  @Input() required = false;
  @Input() prefixIcon?: string;

  getErrorMessage(): string {
    if (this.control.hasError('required')) {
      return `${this.label || 'Field'} is required`;
    }
    return 'Invalid selection';
  }
}
