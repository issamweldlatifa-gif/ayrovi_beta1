import React from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from '../../components/QatafoIcons';

/**
 * Briques d'interface de la console Super Admin (directive propriétaire
 * 01/12) : cartes de verre sur le fond montagne, accent violet #4B25DB
 * (identité du propriétaire — aucun mélange avec le bleu Workspaces).
 * Police : var(--font-primary) uniquement. Icônes : QatafoIcons.
 */

export const SA_ACCENT = '#4B25DB';

export const money = (value: unknown) => `${Number(value ?? 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 })} TND`;

export const dateTime = (value: unknown) => {
  if (!value) return '—';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

export const Card: React.FC<{ title?: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }> = ({ title, aside, children, className }) => (
  <section className={`sa-card${className ? ` ${className}` : ''}`}>
    {(title || aside) && (
      <header className="sa-card-head">
        {title && <h3>{title}</h3>}
        {aside}
      </header>
    )}
    {children}
  </section>
);

export const Badge: React.FC<{ tone?: 'ok' | 'off' | 'warn' | 'accent'; children: React.ReactNode }> = ({ tone = 'ok', children }) => (
  <span className={`sa-badge sa-badge--${tone}`}>{children}</span>
);

export const Dot: React.FC<{ up: boolean | null }> = ({ up }) => (
  <span className={`sa-dot${up === false ? ' sa-dot--down' : ''}${up === null ? ' sa-dot--wait' : ''}`} aria-hidden="true" />
);

export const StateLine: React.FC<{ up: boolean | null; labels?: [string, string, string] }> = ({ up, labels = ['Système opérationnel', 'Service indisponible', 'Vérification…'] }) => (
  <span className="sa-state">
    <Dot up={up} />
    {up === null ? labels[2] : up ? labels[0] : labels[1]}
  </span>
);

export const ErrorBox: React.FC<{ message: string }> = ({ message }) => (
  <div className="sa-error" role="alert"><AlertCircle size={16} />{message}</div>
);

export const EmptyRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="sa-empty">{children}</div>
);

export const Btn: React.FC<{
  onClick?: () => void;
  disabled?: boolean;
  tone?: 'accent' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  children: React.ReactNode;
}> = ({ onClick, disabled, tone = 'ghost', type = 'button', children }) => (
  <button type={type} className={`sa-btn sa-btn--${tone}`} onClick={onClick} disabled={disabled}>{children}</button>
);

export const RefreshButton: React.FC<{ busy?: boolean; onClick: () => void }> = ({ busy, onClick }) => (
  <button type="button" className="sa-refresh" onClick={onClick} disabled={busy} aria-label="Actualiser">
    <RefreshCw size={15} className={busy ? 'sa-spin' : undefined} />
  </button>
);

export const OkLine: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="sa-okline"><CheckCircle2 size={15} />{children}</div>
);

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="sa-field">
    <span>{label}</span>
    {children}
  </label>
);
