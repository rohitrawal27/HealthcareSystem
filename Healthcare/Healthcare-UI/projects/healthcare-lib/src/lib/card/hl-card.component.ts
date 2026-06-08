import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'hl-card',
  standalone: true,
  imports: [CommonModule, MatCardModule],
  template: `
    <mat-card class="hl-card">
      <mat-card-header *ngIf="title || subtitle" class="hl-card-header">
        <mat-card-title *ngIf="title" class="hl-card-title">{{ title }}</mat-card-title>
        <mat-card-subtitle *ngIf="subtitle" class="hl-card-subtitle">{{ subtitle }}</mat-card-subtitle>
      </mat-card-header>
      <mat-card-content class="hl-card-content">
        <ng-content></ng-content>
      </mat-card-content>
      <mat-card-actions *ngIf="hasActions" [align]="actionsAlign" class="hl-card-actions">
        <ng-content select="[actions]"></ng-content>
      </mat-card-actions>
    </mat-card>
  `,
  styles: [`
    .hl-card {
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
      border: 1px solid rgba(0, 0, 0, 0.05);
      padding: 16px;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .hl-card-title {
      font-size: 1.25rem;
      font-weight: 600;
      color: #1e293b;
    }
    .hl-card-subtitle {
      font-size: 0.875rem;
      color: #64748b;
    }
    .hl-card-content {
      padding: 8px 0;
    }
    .hl-card-actions {
      padding: 8px 0 0 0;
      display: flex;
      gap: 8px;
    }
  `]
})
export class HlCardComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() hasActions = false;
  @Input() actionsAlign: 'start' | 'end' = 'end';
}
