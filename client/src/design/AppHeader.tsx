import React from 'react';
import { ArrowLeft, X } from '../components/QatafoIcons';
import { Button } from './Button';
import { useLocale } from '../i18n/LocaleContext';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onClose?: () => void;
  actionLabel?: string;
  actionDisabled?: boolean;
  actions?: React.ReactNode;
  sticky?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
  logoUrl?: string;
  onLogoClick?: () => void;
  showLogo?: boolean;
  backPlacement?: 'leading' | 'trailing';
}

/** Shared ZAYROVI header: stable logo/title placement and one accessible action area. */
export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  onBack,
  onClose,
  actionLabel,
  actionDisabled = false,
  actions,
  sticky = false,
  tone = 'light',
  className = '',
  logoUrl,
  onLogoClick,
  showLogo = true,
  backPlacement = 'trailing',
}) => {
  const { tr, direction } = useLocale();
  // Official « Za. » by surface: light master on white headers, dark master (white a) on ink headers.
  const logoSrc = logoUrl ?? (tone === 'dark' ? '/media/logo-zayrovi-logo-dark.svg?v=10.0' : '/media/logo-zayrovi-logo-light.svg?v=10.0');
  const action = onBack || onClose;
  const label = actionLabel || (onBack ? tr('Retour', 'رجوع') : tr('Fermer', 'إغلاق'));
  const actionButton = action && (
    <Button variant="ghost" size="icon" onClick={action} disabled={actionDisabled} aria-label={label} title={label} className={tone === 'dark' ? 'text-white hover:bg-white/10' : ''}>
      {onBack ? <ArrowLeft className={`h-5 w-5 ${direction === 'rtl' ? 'rotate-180' : ''}`} /> : <X className="h-5 w-5" />}
    </Button>
  );

  return (
    <header data-tone={tone} className={`interface-app-header ${sticky ? 'sticky top-0' : ''} z-40 border-b ${tone === 'dark' ? 'border-white/10 bg-ink' : 'border-line bg-white'} ${className}`}>
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        <div className="flex min-w-0 items-center gap-3" dir={backPlacement === 'leading' ? direction : 'ltr'}>
          {backPlacement === 'leading' && actionButton}
          {showLogo && (onLogoClick ? (
            <button type="button" onClick={onLogoClick} className="shrink-0 bg-transparent" aria-label="ZAYROVI">
              <img src={logoSrc} alt="" className="h-8 w-auto bg-transparent object-contain" />
            </button>
          ) : (
            <img src={logoSrc} alt="ZAYROVI" className="h-8 w-auto shrink-0 bg-transparent object-contain" />
          ))}
          <div className="min-w-0" dir={direction}>
            <strong className={`block truncate font-display text-base font-black sm:text-lg ${tone === 'dark' ? 'text-white' : 'text-ink'}`}>{title}</strong>
            {subtitle && <span className={`block truncate text-xs font-bold sm:text-xs ${tone === 'dark' ? 'text-white/60' : 'text-muted'}`}>{subtitle}</span>}
          </div>
        </div>
        {((actions != null) || (backPlacement === 'trailing' && actionButton)) && (
          <div className="flex shrink-0 items-center gap-1.5" dir={direction}>
            {actions}
            {backPlacement === 'trailing' && actionButton}
          </div>
        )}
      </div>
    </header>
  );
};
