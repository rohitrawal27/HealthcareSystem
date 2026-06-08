import { Component, Input, Output, EventEmitter, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export interface HlTableColumn {
  key: string;
  label: string;
  type?: 'text' | 'currency' | 'date' | 'custom';
}

@Component({
  selector: 'hl-table',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatProgressSpinnerModule],
  template: `
    <div class="hl-table-container">
      <div *ngIf="loading" class="hl-table-loading-overlay">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <table mat-table [dataSource]="data" class="hl-table">
        <ng-container *ngFor="let col of columns" [matColumnDef]="col.key">
          <th mat-header-cell *matHeaderCellDef class="hl-table-header-cell">{{ col.label }}</th>
          <td mat-cell *matCellDef="let row" class="hl-table-cell">
            <ng-container [ngSwitch]="col.type">
              <span *ngSwitchCase="'currency'">{{ row[col.key] | currency }}</span>
              <span *ngSwitchCase="'date'">{{ row[col.key] | date:'mediumDate' }}</span>
              <span *ngSwitchCase="'custom'">
                <ng-container *ngIf="customTemplates && customTemplates[col.key]">
                  <ng-container *ngTemplateOutlet="customTemplates[col.key]; context: { $implicit: row }"></ng-container>
                </ng-container>
              </span>
              <span *ngSwitchDefault>{{ row[col.key] }}</span>
            </ng-container>
          </td>
        </ng-container>

        <!-- Action Column -->
        <ng-container *ngIf="actionsTemplate" matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef class="hl-table-header-cell hl-table-actions-header">Actions</th>
          <td mat-cell *matCellDef="let row" class="hl-table-cell hl-table-actions-cell">
            <ng-container *ngTemplateOutlet="actionsTemplate; context: { $implicit: row }"></ng-container>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;" class="hl-table-row"></tr>

        <!-- No data row -->
        <tr *matNoDataRow class="hl-table-no-data-row">
          <td [attr.colspan]="displayedColumns.length" class="hl-table-no-data-cell">
            {{ noDataMessage }}
          </td>
        </tr>
      </table>
    </div>
  `,
  styles: [`
    .hl-table-container {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid rgba(0, 0, 0, 0.08);
      background: #ffffff;
    }
    .hl-table-loading-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(255, 255, 255, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
    }
    .hl-table {
      width: 100%;
      border-collapse: collapse;
    }
    .hl-table-header-cell {
      font-weight: 600;
      color: #475569;
      background-color: #f8fafc;
      padding: 16px;
      font-size: 0.875rem;
      border-bottom: 2px solid #e2e8f0;
    }
    .hl-table-cell {
      padding: 16px;
      font-size: 0.875rem;
      color: #334155;
      border-bottom: 1px solid #e2e8f0;
    }
    .hl-table-row:hover {
      background-color: #f1f5f9;
      cursor: pointer;
    }
    .hl-table-actions-header, .hl-table-actions-cell {
      text-align: right;
    }
    .hl-table-no-data-row {
      text-align: center;
    }
    .hl-table-no-data-cell {
      padding: 32px;
      color: #64748b;
      font-style: italic;
    }
  `]
})
export class HlTableComponent {
  @Input() columns: HlTableColumn[] = [];
  @Input() data: any[] = [];
  @Input() loading = false;
  @Input() noDataMessage = 'No records found.';
  @Input() actionsTemplate?: TemplateRef<any>;
  @Input() customTemplates?: { [key: string]: TemplateRef<any> };

  get displayedColumns(): string[] {
    const keys = this.columns.map(c => c.key);
    if (this.actionsTemplate) {
      keys.push('actions');
    }
    return keys;
  }
}
