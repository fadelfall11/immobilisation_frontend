import { Component, Input, Output, EventEmitter, HostListener, ChangeDetectionStrategy, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

// ─── Badge ───────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [ngStyle]="style">{{text || ''}}<ng-content /></span>`,
  imports: [CommonModule]
})
export class BadgeComponent {
  @Input() color: 'default'|'green'|'amber'|'red'|'blue' = 'default';
  @Input() text?: string;

  private readonly map: Record<string, any> = {
    default: { color: 'var(--text-2)', background: 'var(--surface-2)', border: '1px solid var(--border)' },
    green:   { color: 'var(--green)', background: 'var(--green-soft)', border: '1px solid var(--green-border)' },
    amber:   { color: 'var(--amber)', background: 'var(--amber-soft)', border: '1px solid var(--amber-border)' },
    red:     { color: 'var(--red)',   background: 'var(--red-soft)',   border: '1px solid var(--red-border)' },
    blue:    { color: 'var(--blue)',  background: 'var(--blue-soft)',  border: '1px solid var(--border)' },
  };

  get style() {
    const t = this.map[this.color] || this.map['default'];
    return {
      display: 'inline-flex', alignItems: 'center', padding: '3px 10px',
      borderRadius: '8px', fontSize: '11px', fontWeight: '700',
      textTransform: 'uppercase', letterSpacing: '0.04em', ...t
    };
  }
}

// ─── Spinner ─────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-spinner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" fill="none" style="animation:spin 1s linear infinite">
      <circle cx="12" cy="12" r="9" [attr.stroke]="color" stroke-width="2.5" stroke-opacity="0.2"/>
      <path d="M12 3a9 9 0 019 9" [attr.stroke]="color" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`
})
export class SpinnerComponent {
  @Input() size = 18;
  @Input() color = 'var(--blue)';
}

// ─── Alert ───────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-alert',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div [ngStyle]="boxStyle">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="shrink-0">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
      </svg>
      <div style="flex:1"><ng-content/></div>
    </div>`
})
export class AlertComponent {
  @Input() type: 'info'|'success'|'error' = 'info';

  private styles: Record<string, any> = {
    info:    { bg: 'var(--blue-soft)',  b: 'var(--border)',        c: 'var(--blue)' },
    success: { bg: 'var(--green-soft)', b: 'var(--green-border)',  c: 'var(--green)' },
    error:   { bg: 'var(--red-soft)',   b: 'var(--red-border)',    c: 'var(--red)' },
  };

  get boxStyle() {
    const s = this.styles[this.type];
    return {
      padding: '12px 15px', borderRadius: '12px',
      background: s.bg, border: `1px solid ${s.b}`, color: s.c,
      fontSize: '13px', fontWeight: '600',
      display: 'flex', alignItems: 'center', gap: '12px',
      backdropFilter: 'blur(8px)',
      boxShadow: 'var(--shadow-sm)'
    };
  }
}

// ─── Empty State ─────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state">
      <div class="empty-state-icon">{{icon}}</div>
      <div class="empty-state-title">{{title}}</div>
      <div *ngIf="desc" class="empty-state-desc">{{desc}}</div>
    </div>`,
  styles: [`
    .empty-state {
      text-align: center;
      padding: 40px 24px;
      animation: slide-up 0.5s var(--ease) both;
    }
    .empty-state-icon {
      font-size: 40px;
      margin-bottom: 12px;
      opacity: 0.72;
    }
    .empty-state-title {
      font-size: 15px;
      font-weight: 720;
      color: var(--text-2);
      margin-bottom: 8px;
    }
    .empty-state-desc {
      font-size: 13px;
      color: var(--text-3);
    }
  `],
  imports: [CommonModule]
})
export class EmptyStateComponent {
  @Input() icon = '📦';
  @Input() title = '';
  @Input() desc = '';
}

// ─── Card ────────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="glass-card" [ngStyle]="outerStyle">
      <div *ngIf="accent" style="position:absolute;top:0;left:0;right:0;height:2px;background:var(--accent);box-shadow:0 0 10px var(--accent)"></div>
      <div style="position:relative;z-index:1"><ng-content/></div>
    </div>`,
  imports: [CommonModule]
})
export class CardComponent {
  @Input() accent = false;
  @Input() extraStyle: any = {};

  get outerStyle() {
    return {
      borderRadius: 'var(--r-lg)',
      position: 'relative',
      overflow: 'hidden',
      background: 'var(--bg-panel)',
      border: '1px solid var(--border)',
      transition: 'all 0.25s var(--ease)',
      ...this.extraStyle,
    };
  }
}

// ─── Stat Card ───────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-stat-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div [style]="cardStyle"
      (mouseenter)="onHover(true, $event)"
      (mouseleave)="onHover(false, $event)">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px">
        <div [ngStyle]="iconStyle" [innerHTML]="icon"></div>
        <div *ngIf="trend" [style.color]="trend > 0 ? 'var(--green)' : 'var(--red)'" style="font-size:11px;font-weight:600;display:flex;align-items:center;gap:4px">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path [attr.d]="trend > 0 ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'"/></svg>
          {{trend > 0 ? '+' : ''}}{{trend}}%
        </div>
      </div>
      <div style="font-size:10.5px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:8px" [style.color]="'var(--text-3)'">{{label}}</div>
      <div *ngIf="loading" class="skeleton" style="height:28px;width:55%;border-radius:6px"></div>
      <div *ngIf="!loading" style="font-size:26px;font-weight:700;letter-spacing:-0.03em;font-variant-numeric:tabular-nums" [style.color]="'var(--text-1)'">{{value}}</div>
      <div *ngIf="sub && !loading" style="margin-top:6px;font-size:11px" [style.color]="'var(--text-3)'">{{sub}}</div>
    </div>`
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: any = '';
  @Input() icon = '';
  @Input() sub = '';
  @Input() trend: number | null = null;
  @Input() loading = false;
  @Input() accent = false;

  get cardStyle() {
    return {
      padding: '19px',
      borderRadius: '16px',
      border: '1px solid var(--border)',
      background: 'var(--bg-panel)',
      transition: 'all 0.35s var(--ease)',
      cursor: 'default',
      position: 'relative',
      overflow: 'hidden',
    };
  }

  get iconStyle() {
    return {
      width: '36px',
      height: '36px',
      borderRadius: '10px',
      background: this.accent ? 'var(--accent)' : 'var(--accent-soft)',
      display: 'grid',
      placeItems: 'center',
      color: this.accent ? '#fff' : 'var(--accent-hover)',
    };
  }

  onHover(enter: boolean, e: MouseEvent) {
    const el = e.currentTarget as HTMLElement;
    el.style.borderColor = enter ? 'var(--border-md)' : 'var(--border)';
    el.style.transform = enter ? 'translateY(-2px)' : '';
    el.style.boxShadow = enter ? 'var(--shadow-md)' : '';
  }
}

// ─── Table ───────────────────────────────────────────────────────────────────
export interface TableColumn {
  key: string;
  label: string;
  render?: (value: any, row: any) => string;
  renderHtml?: (value: any, row: any) => string;
}

@Component({
  selector: 'ui-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, SpinnerComponent, EmptyStateComponent],
  styles: [`
    .table-row-animated {
      animation: none;
      transition: background .16s ease;
    }
    .table-row-animated:hover { background: var(--accent-soft) !important; }
  `],
  template: `
    <div *ngIf="loading" style="padding:40px;display:flex;justify-content:center">
      <ui-spinner [size]="32"></ui-spinner>
    </div>
    <ng-container *ngIf="!loading">
      <ui-empty-state *ngIf="data.length===0" [icon]="emptyIcon" [title]="emptyTitle" [desc]="emptyDesc"></ui-empty-state>
      <div *ngIf="data.length>0" class="section-card legacy-table-wrap" style="overflow-x:auto">
        <table class="legacy-table" style="width:100%;border-collapse:separate;border-spacing:0">
          <thead>
            <tr>
              <th *ngFor="let col of columns; let i=index" [ngStyle]="thStyle(i)">{{col.label}}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of data; let i=index"
              [style.cursor]="rowClick.observers.length ? 'pointer' : 'default'"
              class="table-row-animated"
              [style.animation-delay]="(i * 0.04) + 's'"
              (click)="rowClick.emit(row)"
              (mouseenter)="onRowHover($event, true)"
              (mouseleave)="onRowHover($event, false)">
              <td *ngFor="let col of columns" [ngStyle]="tdStyle">
                <span *ngIf="!col.renderHtml" [innerHTML]="getCellValue(col, row)"></span>
                <span *ngIf="col.renderHtml" [innerHTML]="col.renderHtml!(row[col.key], row)"></span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </ng-container>`
})
export class TableComponent {
  @Input() columns: TableColumn[] = [];
  @Input() data: any[] = [];
  @Input() loading = false;
  @Input() emptyIcon = '📦';
  @Input() emptyTitle = 'Aucune donnée';
  @Input() emptyDesc = '';
  @Output() rowClick = new EventEmitter<any>();

  thStyle(i: number) {
    return {
      padding: '10px 16px',
      textAlign: 'left',
      fontSize: '10.5px',
      fontWeight: '600',
      color: 'var(--text-3)',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg-elevated)',
    };
  }
  tdStyle = {
    padding: '13px 16px',
    fontSize: '13px',
    color: 'var(--text-2)',
    borderBottom: '1px solid var(--border)',
  };

  getCellValue(col: TableColumn, row: any): any {
    const val = row[col.key];
    if (col.render) return col.render(val, row);
    return val ?? '—';
  }

  onRowHover(e: MouseEvent, enter: boolean) {
    const el = e.currentTarget as HTMLElement;
    if (enter) {
      el.style.background = 'var(--accent-soft)';
      el.style.transform = '';
    } else {
      el.style.background = 'transparent';
      el.style.transform = '';
    }
  }
}

// ─── Modal ───────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  styles: [`
    .ui-modal-overlay {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      overflow: hidden;
      background: rgba(9, 30, 33, .48);
      backdrop-filter: blur(9px);
      -webkit-backdrop-filter: blur(9px);
    }
    .ui-modal-shell {
      position: relative;
      display: flex;
      flex-direction: column;
      width: 100%;
      min-width: 0;
      min-height: 0;
      max-height: calc(100dvh - 48px);
      margin: auto;
      overflow: hidden;
      border-radius: 19px;
      border: 1px solid var(--border);
      background: var(--bg-panel);
      box-shadow: var(--shadow-xl);
    }
    .ui-modal-shell.ui-modal-fit-viewport {
      height: min(900px, calc(100dvh - 32px));
      max-height: calc(100dvh - 32px);
    }
    .ui-modal-accent {
      position: absolute;
      inset: 0 auto auto 0;
      width: 100%;
      height: 3px;
      background: var(--modal-accent, var(--accent));
    }
    .ui-modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      padding: 20px 22px 15px;
      border-bottom: 1px solid var(--border);
      flex: 0 0 auto;
    }
    .ui-modal-header-copy {
      flex: 1;
      min-width: 0;
    }
    .ui-modal-eyebrow {
      font-size: 9px;
      font-weight: 750;
      letter-spacing: .1em;
      text-transform: uppercase;
      color: var(--modal-accent, var(--accent));
      margin-bottom: 6px;
    }
    .ui-modal-title {
      margin: 0;
      font-size: 21px;
      font-weight: 760;
      line-height: 1.2;
      letter-spacing: -.03em;
      color: var(--text-1);
    }
    .ui-modal-subtitle {
      margin: 6px 0 0;
      color: var(--text-3);
      font-size: 12.5px;
      line-height: 1.45;
      max-width: 650px;
    }
    .ui-modal-close {
      width: 34px;
      height: 34px;
      flex: 0 0 34px;
      border-radius: 9px;
      border: 1px solid var(--border-md);
      background: var(--bg-elevated);
      color: var(--text-3);
      display: grid;
      place-items: center;
      transition: all .18s ease;
    }
    .ui-modal-close:hover {
      color: var(--text-1);
      border-color: var(--border-strong);
      background: var(--bg-hover);
    }
    .ui-modal-body {
      flex: 1 1 0%;
      min-width: 0;
      min-height: 0;
      height: 0;
      max-height: 100%;
      width: 100%;
      box-sizing: border-box;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y;
      scrollbar-gutter: stable;
      padding: 20px;
    }
    .ui-modal-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 10px;
      min-width: 0;
      padding: 14px 20px;
      border-top: 1px solid var(--border);
      background: var(--surface-1);
      flex: 0 0 auto;
    }
    @media (max-width: 640px) {
      .ui-modal-overlay { align-items: stretch; padding: 0; overflow: hidden; }
      .ui-modal-shell {
        width: 100%;
        max-width: none !important;
        max-height: 100dvh;
        height: 100dvh;
        margin: 0;
        border-radius: 0;
      }
      .ui-modal-header { padding: 18px 16px 14px; }
      .ui-modal-body { padding: 16px !important; }
      .ui-modal-footer { padding: 12px 16px; }
      .ui-modal-title { font-size: 19px; }
    }
  `],
  template: `
    <div *ngIf="open" class="ui-modal-overlay fade-in" (click)="onBackdropClick()">
      <div class="ui-modal-shell scale-in"
        [class.ui-modal-fit-viewport]="fitViewport"
        [ngStyle]="shellStyle"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title || 'Fenêtre de dialogue'"
        (click)="$event.stopPropagation()">
        <div class="ui-modal-accent"></div>

        <div class="ui-modal-header">
          <div class="ui-modal-header-copy">
            <div *ngIf="eyebrow" class="ui-modal-eyebrow">{{eyebrow}}</div>
            <h3 class="ui-modal-title">{{title}}</h3>
            <p *ngIf="subtitle" class="ui-modal-subtitle">{{subtitle}}</p>
          </div>

          <button *ngIf="showCloseButton" type="button" class="ui-modal-close" (click)="requestClose()" aria-label="Fermer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div class="ui-modal-body" [style.padding]="bodyPadding">
          <ng-content></ng-content>
        </div>

        <div *ngIf="showFooter" class="ui-modal-footer">
          <ng-content select="[modal-footer]"></ng-content>
        </div>
      </div>
    </div>`
})
export class ModalComponent implements OnDestroy {
  private _open = false;

  @Input()
  set open(value: boolean) {
    this._open = value;
    this.toggleBodyLock(value);
  }
  get open() {
    return this._open;
  }

  @Input() title = '';
  @Input() width = 600;
  @Input() subtitle = '';
  @Input() eyebrow = '';
  @Input() tone: 'indigo'|'emerald'|'amber'|'rose'|'slate' = 'indigo';
  @Input() bodyPadding = '20px';
  @Input() fitViewport = false;
  @Input() showFooter = false;
  @Input() closeOnBackdrop = true;
  @Input() closeOnEscape = true;
  @Input() showCloseButton = true;
  @Output() close = new EventEmitter<void>();

  private readonly toneMap: Record<string, string> = {
    indigo: 'var(--accent)',
    emerald: 'var(--green)',
    amber: 'var(--amber)',
    rose: 'var(--red)',
    slate: 'var(--text-3)',
  };

  get shellStyle() {
    return {
      maxWidth: this.width > 0 ? `${this.width}px` : 'none',
      '--modal-accent': this.toneMap[this.tone] || this.toneMap['indigo'],
    };
  }

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    if (this.open && this.closeOnEscape) this.requestClose();
  }

  onBackdropClick() {
    if (this.closeOnBackdrop) this.requestClose();
  }

  requestClose() {
    this.close.emit();
  }

  ngOnDestroy() {
    this.toggleBodyLock(false);
  }

  private toggleBodyLock(locked: boolean) {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = locked ? 'hidden' : '';
  }
}


// ─── Input ───────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="pro-field">
      <label *ngIf="label" class="pro-label">{{label}}</label>
      <input [type]="type" class="pro-input" [placeholder]="placeholder" [value]="value" [disabled]="disabled"
        [attr.maxlength]="maxlength || null"
        (input)="valueChange.emit($any($event.target).value)"/>
    </div>`
})
export class InputComponent {
  @Input() label = '';
  @Input() type = 'text';
  @Input() placeholder = '';
  @Input() value: any = '';
  @Input() disabled = false;
  @Input() maxlength?: number;
  @Output() valueChange = new EventEmitter<string>();
}

// ─── Select ──────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="pro-field">
      <label *ngIf="label" class="pro-label">{{label}}</label>
      <div style="position:relative">
        <select class="pro-select" [value]="value" (change)="valueChange.emit($any($event.target).value)">
          <ng-content/>
        </select>
        <svg style="position:absolute;right:12px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--text-3)" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </div>
    </div>`
})
export class SelectComponent {
  @Input() label = '';
  @Input() value: any = '';
  @Output() valueChange = new EventEmitter<string>();
}

// ─── Button ──────────────────────────────────────────────────────────────────
@Component({
  selector: 'ui-btn',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, SpinnerComponent],
  template: `
    <button [disabled]="disabled || loading" [ngStyle]="btnStyle"
      (mouseenter)="onHover(true, $event)"
      (mouseleave)="onHover(false, $event)">
      <ui-spinner *ngIf="loading" [size]="13" color="white"></ui-spinner>
      <ng-content/>
    </button>`,
})
export class BtnComponent {
  @Input() variant: 'primary'|'ghost'|'danger'|'surface' = 'primary';
  @Input() size: 'sm'|'md'|'lg' = 'md';
  @Input() disabled = false;
  @Input() loading = false;
  @Input() extraStyle: any = {};

  private sizes: Record<string, any> = {
    sm: { padding: '5px 12px', fontSize: '11.5px', borderRadius: '8px', height: '32px' },
    md: { padding: '8px 16px', fontSize: '13px', borderRadius: '12px', height: '36px' },
    lg: { padding: '10px 20px', fontSize: '14px', borderRadius: '14px', height: '42px' },
  };
  private variants: Record<string, any> = {
    primary: { 
      background: 'var(--accent)',
      color: '#fff', 
      border: '1px solid var(--accent)',
      fontWeight: '700', 
      boxShadow: '0 4px 14px rgba(22,125,109,0.18)'
    },
    ghost: { 
      background: 'transparent', 
      color: 'var(--text-2)', 
      border: '1px solid var(--border)', 
      fontWeight: '600' 
    },
    danger: { 
      background: 'var(--red-soft)', 
      color: 'var(--red)', 
      border: '1px solid var(--red-border)', 
      fontWeight: '700' 
    },
    surface: { 
      background: 'var(--bg-elevated)', 
      color: 'var(--text-1)', 
      border: '1px solid var(--border-md)', 
      fontWeight: '600' 
    },
  };

  get btnStyle() {
    return {
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
      transition: 'all 0.2s var(--ease)', cursor: this.disabled ? 'not-allowed' : 'pointer',
      opacity: this.disabled ? '0.55' : '1',
      fontFamily: 'var(--font)', whiteSpace: 'nowrap',
      ...this.variants[this.variant], ...this.sizes[this.size], ...this.extraStyle
    };
  }

  onHover(enter: boolean, e: MouseEvent) {
    if (this.disabled || this.loading) return;
    const el = e.currentTarget as HTMLElement;
    if (this.variant === 'primary') {
      el.style.background = enter ? 'var(--accent-hover)' : 'var(--accent)';
      el.style.transform = enter ? 'translateY(-1px)' : '';
      el.style.boxShadow = enter ? '0 7px 18px rgba(22,125,109,0.24)' : '0 4px 14px rgba(22,125,109,0.18)';
    } else {
      el.style.background = enter ? 'var(--surface-1)' : this.variants[this.variant].background;
      el.style.transform = enter ? 'translateY(-1px)' : '';
      el.style.borderColor = enter ? 'var(--border-strong)' : this.variants[this.variant].border;
    }
  }
}

export interface DataTableColumn extends TableColumn {
  sortable?: boolean;
}

@Component({
  selector: 'ui-data-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, SpinnerComponent, EmptyStateComponent, BtnComponent],
  styles: [`
    .table-row-animated {
      animation: none;
      transition: background .16s ease;
    }
    .table-row-animated:hover { background: var(--accent-soft) !important; }
  `],
  template: `
    <div class="toolbar-card" style="margin-bottom:16px" *ngIf="toolbar">
      <div class="toolbar-row">
        <div class="search-shell">
          <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="M21 21l-4.3-4.3"></path>
          </svg>
          <input class="search-input" [value]="filterText" (input)="setFilter($any($event.target).value)" [placeholder]="filterPlaceholder" />
        </div>

        <div style="display:flex;align-items:center;gap:10px;flex-shrink:0">
          <span style="font-size:11px;font-weight:800;color:var(--text-3);letter-spacing:0.12em;text-transform:uppercase">Lignes</span>
          <select class="pro-select" style="min-height:44px;padding:10px 14px;border-radius:16px;min-width:92px" [value]="pageSize" (change)="setPageSize($any($event.target).value)">
            <option *ngFor="let opt of pageSizeOptions" [value]="opt">{{ opt }}</option>
          </select>
        </div>
      </div>
    </div>

    <div *ngIf="loading" style="padding:44px;display:flex;justify-content:center">
      <ui-spinner [size]="34"></ui-spinner>
    </div>

    <ng-container *ngIf="!loading">
      <ui-empty-state *ngIf="pagedData.length===0" [icon]="emptyIcon" [title]="emptyTitle" [desc]="emptyDesc"></ui-empty-state>

      <div *ngIf="pagedData.length>0" class="premium-table-wrap">
        <div style="overflow-x:auto">
          <table class="premium-table">
            <thead>
              <tr>
                <th
                  *ngFor="let col of columns; let i=index"
                  [style.cursor]="col.sortable ? 'pointer' : 'default'"
                  (click)="toggleSort(col)"
                >
                  <div style="display:flex;align-items:center;gap:10px">
                    <span>{{ col.label }}</span>
                    <span *ngIf="col.sortable" style="display:inline-flex;align-items:center;opacity:0.7">
                      <svg *ngIf="sortKey !== col.key" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M8 9l4-4 4 4"></path>
                        <path d="M16 15l-4 4-4-4"></path>
                      </svg>
                      <svg *ngIf="sortKey === col.key && sortDir === 'asc'" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M8 15l4-4 4 4"></path>
                      </svg>
                      <svg *ngIf="sortKey === col.key && sortDir === 'desc'" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M8 9l4 4 4-4"></path>
                      </svg>
                    </span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                *ngFor="let row of pagedData; let i=index"
                [style.cursor]="rowClick.observers.length ? 'pointer' : 'default'"
                class="table-row-animated"
                [style.animation-delay]="(i * 0.05) + 's'"
                (click)="rowClick.emit(row)"
              >
                <td *ngFor="let col of columns">
                  <span *ngIf="!col.renderHtml" [innerHTML]="getCellValue(col, row)"></span>
                  <span *ngIf="col.renderHtml" [innerHTML]="col.renderHtml!(row[col.key], row)"></span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="premium-table-footer">
          <div style="font-size:12px;color:var(--text-3);font-weight:500">
            {{ rangeLabel }}
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <ui-btn variant="ghost" size="sm" [disabled]="page <= 1" (click)="prev()">Précédent</ui-btn>
            <span style="font-size:12px;color:var(--text-2);font-family:var(--mono);padding:4px 12px;border-radius:8px;background:var(--surface-1);border:1px solid var(--border)">{{ page }} / {{ pageCount }}</span>
            <ui-btn variant="ghost" size="sm" [disabled]="page >= pageCount" (click)="next()">Suivant</ui-btn>
          </div>
        </div>
      </div>
    </ng-container>
  `
})
export class DataTableComponent {
  @Input() columns: DataTableColumn[] = [];
  @Input() data: any[] = [];
  @Input() loading = false;
  @Input() emptyIcon = '📦';
  @Input() emptyTitle = 'Aucune donnée';
  @Input() emptyDesc = '';
  @Input() toolbar = true;
  @Input() filterPlaceholder = 'Rechercher…';
  @Input() pageSizeOptions: number[] = [10, 25, 50];
  @Output() rowClick = new EventEmitter<any>();

  filterText = '';
  pageSize = 10;
  page = 1;
  sortKey: string | null = null;
  sortDir: 'asc' | 'desc' = 'asc';

  thStyle(i: number) {
    return {
      padding: '10px 16px',
      textAlign: 'left',
      fontSize: '10.5px',
      fontWeight: '600',
      color: 'var(--text-3)',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      borderBottom: '1px solid var(--border)',
      whiteSpace: 'nowrap',
      background: 'var(--bg-elevated)',
    };
  }

  tdStyle = {
    padding: '13px 16px',
    fontSize: '13px',
    color: 'var(--text-2)',
    borderBottom: '1px solid var(--border)',
    verticalAlign: 'middle',
  };

  get filteredData() {
    const q = this.filterText.trim().toLowerCase();
    if (!q) return this.data ?? [];
    return (this.data ?? []).filter(row => {
      const hay = Object.values(row ?? {})
        .map(v => (v ?? '').toString().toLowerCase())
        .join(' ');
      return hay.includes(q);
    });
  }

  get sortedData() {
    const rows = [...this.filteredData];
    if (!this.sortKey) return rows;
    const key = this.sortKey;
    const dir = this.sortDir === 'asc' ? 1 : -1;
    return rows.sort((a, b) => {
      const av = a?.[key];
      const bv = b?.[key];
      const an = typeof av === 'number' ? av : Number(av);
      const bn = typeof bv === 'number' ? bv : Number(bv);
      if (!Number.isNaN(an) && !Number.isNaN(bn)) return (an - bn) * dir;
      const as = (av ?? '').toString();
      const bs = (bv ?? '').toString();
      return as.localeCompare(bs, 'fr', { sensitivity: 'base', numeric: true }) * dir;
    });
  }

  get pageCount() {
    return Math.max(1, Math.ceil(this.sortedData.length / this.pageSize));
  }

  get pagedData() {
    const start = (this.page - 1) * this.pageSize;
    return this.sortedData.slice(start, start + this.pageSize);
  }

  get rangeLabel() {
    const total = this.sortedData.length;
    if (total === 0) return '0 résultat';
    const start = (this.page - 1) * this.pageSize + 1;
    const end = Math.min(this.page * this.pageSize, total);
    return `${start}–${end} sur ${total}`;
  }

  setFilter(value: string) {
    this.filterText = value ?? '';
    this.page = 1;
  }

  setPageSize(value: any) {
    const n = Number(value);
    this.pageSize = Number.isFinite(n) && n > 0 ? n : 10;
    this.page = 1;
  }

  toggleSort(col: DataTableColumn) {
    if (!col.sortable) return;
    if (this.sortKey === col.key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
      return;
    }
    this.sortKey = col.key;
    this.sortDir = 'asc';
  }

  prev() {
    this.page = Math.max(1, this.page - 1);
  }

  next() {
    this.page = Math.min(this.pageCount, this.page + 1);
  }

  getCellValue(col: TableColumn, row: any): any {
    const val = row[col.key];
    if (col.render) return col.render(val, row);
    return val ?? '—';
  }

  onRowHover(e: MouseEvent, enter: boolean) {
    const el = e.currentTarget as HTMLElement;
    if (enter) {
      el.style.background = 'var(--surface-1)';
      el.style.transform = 'translateX(2px)';
    } else {
      el.style.background = 'transparent';
      el.style.transform = '';
    }
  }
}
