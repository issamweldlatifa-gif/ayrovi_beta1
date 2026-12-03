import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiJson } from '../services/apiJson';
import { ZAYROVI_API_ORIGIN } from '../services/apiOrigin';
import { ApiError, loginWorkspaces } from './api';
import { BUILD_INFO } from './buildInfo';
import './workspaces-surface-v5.css';

/**
 * ZAYROVI Workspace — Surface EXE v5 (المرجع المعتمد للمالك 02/12/2026).
 * نقل حرفي لنموذج workspace-desktop-v5-final.html إلى React المضمّن:
 * قفل كحلي (إيميل اختياري + 2FA بنفس endpoint الدخول الرسمي) → الهيكل
 * الكامل: هيدر بتابات + 12 مساحة بشاشاتها + لوحة أوامر Ctrl+K + طيّات +
 * عدّاد أرقام + سكيليتون + عربي/فرنسي. البيانات من نفس endpoints الحية
 * (/api/admin/*) عبر services/apiJson (الجسر في الEXE) — بلا أي بيانات
 * وهمية: كل مساحة غير مربوطة تقول ذلك صراحة. لا تغيير في المصادقة ولا
 * الجلسات ولا الأدوار — نفس عقد ZWS-01.
 */

type Row = Record<string, unknown>;
type CallState =
  | { phase: 'loading' }
  | { phase: 'empty' }
  | { phase: 'error'; message: string }
  | { phase: 'rows'; rows: Row[] }
  | { phase: 'pairs'; pairs: [string, string][] };

const pick = (row: Row, keys: string[]): string => {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim()) return String(value);
  }
  return '';
};

const rowsOf = (payload: Row): Row[] => {
  const data = payload.data;
  if (Array.isArray(data)) return data.filter((row) => row && typeof row === 'object') as Row[];
  if (data && typeof data === 'object') {
    const inner = data as Row;
    for (const key of ['rows', 'items', 'orders', 'customers', 'publications', 'lines', 'entries', 'operations']) {
      if (Array.isArray(inner[key])) {
        return (inner[key] as unknown[]).filter((row) => row && typeof row === 'object') as Row[];
      }
    }
  }
  return [];
};

const pairsOf = (payload: Row): [string, string][] => {
  const data = payload.data;
  const out: [string, string][] = [];
  const pushObject = (source: Row) => {
    for (const [key, value] of Object.entries(source)) {
      if (['rows', 'items', 'lines', 'entries', 'orders', 'customers', 'publications', 'operations', 'summary', 'user'].includes(key)) continue;
      if (['number', 'string', 'boolean'].includes(typeof value)) out.push([key, String(value)]);
    }
  };
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const inner = data as Row;
    if (inner.summary && typeof inner.summary === 'object') pushObject(inner.summary as Row);
    pushObject(inner);
  }
  return out.slice(0, 10);
};

/* ═══ i18n — عربي افتراضي + فرنسي (عقد ZWS-01) ═══ */
type Lang = 'ar' | 'fr';
const L = {
  ar: {
    subtitle: 'مساحات العمل — كل الشاشات', tagline: 'بنية مرجعية v5 معتمدة',
    lockDate: 'ZAYROVI Workspaces', lockSub: 'نموذج v5 المعتمد — تنفيذ حقيقي بنفس endpoints الحية',
    lockNote: 'حسابات التشغيل فقط (دور ADMIN) — حساب المالك يفتح من Super Admin. الإيميل اختياري: فارغ = أول ADMIN نشط.',
    emailPh: 'الإيميل (اختياري)', passPh: 'كلمة السر', open: 'فتح مساحة العمل',
    otpHint: 'أدخل رمز التحقق ذو 6 أرقام', wrong: 'كلمة السر غير صحيحة.', throttled: 'محاولات كثيرة — أعد المحاولة بعد دقائق.',
    denied: 'هذا الشاشة لحسابات التشغيل (ADMIN).', netFail: 'الخدمة غير مُتاحة — تحقق من الاتصال ثم أعد المحاولة.',
    welcome: 'أهلا بيك في ZAYROVI Workspace 👋', logout: 'تسجيل الخروج', refresh: 'تحديث',
    healthUp: 'النظام يعمل', healthWait: 'جارٍ التحقق…', healthDown: 'الخدمة غير متاحة',
    search: 'قلّب في المساحات والأوامر…', profileRole: 'حساب تشغيل · دور ADMIN',
    statesTitle: 'الحالات الصادقة', stateLoad: 'تحميل — سكيليتون صادق', stateEmpty: 'فارغة — لا شيء مخترع',
    stateErr: 'خطأ — رقم HTTP وسبب', stateOk: 'نجاح — بيانات حية',
    zNoteT: 'Z Sourcing — قراءة فقط', zNoteB: 'المحرك مستقل: لا دمج، لا نقل، لا تعديل منطق — بحدود المالك المحفوظة.',
    empty: 'لا شيء بعد — المساحة فارغة، لا بيانات مخترعة.',
    webTitle: 'تُدار من كونسول الويب في هذه النسخة',
    webBody: 'الشاشة الكاملة في كونسول الويب (/admin) بنفس البيانات والصلاحيات — الكوابل الناتيف على مراحل بالاعتماد، بلا بيانات وهمية هنا.',
    openWeb: 'فتح كونسول الويب', backHome: 'الرجوع للمركز',
    secWorkspaces: 'المساحات', secActions: 'أوامر',
    actionRefresh: 'تحديث البيانات', actionLogout: 'تسجيل الخروج', actionLang: 'العربية / Français',
    cmdEmpty: 'لا نتائج', navHint: 'تنقّل', enterHint: 'تنفيذ', escHint: 'إغلاق',
    ws01Quick: 'اختصار إلى المساحات الحية', quickAll: 'الكل 12',
    detail: 'تفصيل', total: 'الإجمالي', client: 'العميل', date: 'التاريخ', status: 'الحالة', amount: 'المبلغ', reference: 'المرجع',
    latestMoves: 'الحركات الأخيرة (WS02)', demoLabel: 'بيانات حية',
    buildBase: 'build',
  },
  fr: {
    subtitle: 'Espaces de travail — tous les écrans', tagline: 'référence v5 adoptée',
    lockDate: 'ZAYROVI Workspaces', lockSub: 'maquette v5 adoptée — implémentation réelle, mêmes endpoints live',
    lockNote: "Comptes d'exploitation (ADMIN) — le propriétaire ouvre via Super Admin. Email optionnel : vide = premier ADMIN actif.",
    emailPh: 'Email (optionnel)', passPh: 'Mot de passe', open: "Ouvrir l'espace de travail",
    otpHint: 'Saisissez le code à 6 chiffres', wrong: 'Mot de passe incorrect.', throttled: 'Trop de tentatives — réessayez dans quelques minutes.',
    denied: "Écran réservé aux comptes d'exploitation (ADMIN).", netFail: 'Service injoignable — vérifiez la connexion puis réessayez.',
    welcome: 'Bienvenue dans ZAYROVI Workspace 👋', logout: 'Fermer la session', refresh: 'Actualiser',
    healthUp: 'Système opérationnel', healthWait: 'Vérification…', healthDown: 'Service indisponible',
    search: 'Rechercher espaces, commandes…', profileRole: "Compte d'exploitation · rôle ADMIN",
    statesTitle: 'États honnêtes', stateLoad: 'Chargement — skeletons honnêtes', stateEmpty: 'Vide — rien d’inventé',
    stateErr: 'Erreur — code HTTP et cause', stateOk: 'Succès — données live',
    zNoteT: 'Z Sourcing — lecture seule', zNoteB: 'Moteur autonome : aucune fusion, aucun transfert, aucun changement de logique.',
    empty: 'Rien pour l’instant — l’espace est vide, aucune donnée inventée.',
    webTitle: 'Gérée depuis la console web dans cette version',
    webBody: "L'écran complet vit dans la console web (/admin) avec les mêmes données et permissions — câblage natif par étapes validées, aucune donnée fictive ici.",
    openWeb: 'Ouvrir la console web', backHome: 'Retour au Command',
    secWorkspaces: 'Espaces', secActions: 'Actions',
    actionRefresh: 'Actualiser les données', actionLogout: 'Fermer la session', actionLang: 'العربية / Français',
    cmdEmpty: 'Aucun résultat', navHint: 'Naviguer', enterHint: 'Exécuter', escHint: 'Fermer',
    ws01Quick: 'Accès rapide aux espaces live', quickAll: 'Tous les 12',
    detail: 'Détail', total: 'Total', client: 'Client', date: 'Date', status: 'Statut', amount: 'Montant', reference: 'Référence',
    latestMoves: 'Mouvements récents (WS02)', demoLabel: 'données live',
    buildBase: 'build',
  },
} as const;
type TKey = keyof typeof L.ar;

type WsId = 'ws01'|'ws02'|'ws03'|'ws04'|'ws05'|'ws06'|'ws07'|'ws08'|'ws09'|'ws10'|'ws11'|'ws12';
const WS_ORDER: WsId[] = ['ws01','ws02','ws03','ws04','ws05','ws06','ws07','ws08','ws09','ws10','ws11','ws12'];
const WS_NAMES: Record<WsId, [string, string]> = {
  ws01: ['مركز القيادة', 'Command Center'], ws02: ['التجارة', 'Commerce'], ws03: ['المالية', 'Finance'],
  ws04: ['الكتالوغ', 'Catalogue'], ws05: ['المخزون', 'Inventory'], ws06: ['المشتريات', 'Purchasing'],
  ws07: ['اللوجستيك', 'Logistics'], ws08: ['العملاء والدعم', 'CRM & Care'], ws09: ['اكتشاف وتوريد — Z Sourcing', 'Discovery & Sourcing'],
  ws10: ['المحتوى والاجتماعي', 'Content & Social'], ws11: ['التحليلات والذكاء', 'Analytics & Intelligence'], ws12: ['عمليات المنصة', 'Platform Operations'],
};
const LIVE: WsId[] = ['ws01','ws02','ws03','ws08','ws09','ws10'];
const WS_DESC: Partial<Record<WsId, [string, string]>> = {
  ws01: ['كل مؤشر بمصدره المعلن — لا مؤشر بلا مصدر فعلي', 'Chaque indicateur avec sa source affichée'],
  ws02: ['جدول + تفصيل — نفس بيانات الendpoint الحية', "Tableau + détail — mêmes données de l'endpoint live"],
  ws03: ['التقارير والمقبوضات', 'Rapports et encaissements'],
  ws04: ['المنتجات، الأصناف، الماركات', 'Produits, catégories, marques'],
  ws05: ['الأسطر، الحركات، الجرد', 'Lignes, mouvements, stocktakes'],
  ws06: ['الأوامر، الاستقبالات، مشتريات AYWEBS', 'Commandes, réceptions, achats AYWEBS'],
  ws07: ['الشحنات ووصول البيانات', 'Expéditions et ingestion arrivages'],
  ws08: ['العملاء + محادثات الدعم — بيانات حية', 'Clients + tickets support — données live'],
  ws09: ['نبض التشغيل فقط — المحرك مستقل بحدوده المحفوظة', "Pouls d'exploitation uniquement — moteur autonome"],
  ws10: ['المنشورات والقصص — بيانات حية', 'Publications et stories — données live'],
  ws11: ['صلاحية Super Admin — تُدار من الويب', 'Permission Super Admin — gérée depuis le web'],
  ws12: ['المستخدمون، الصلاحيات، الأحداث — حسّاسة', 'Utilisateurs, permissions, événements — sensibles'],
};

const ENDPOINTS: Partial<Record<WsId, { path: string; kind: 'rows' | 'pairs' }[]>> = {
  ws01: [{ path: '/api/admin/dashboard', kind: 'pairs' }],
  ws02: [{ path: '/api/admin/orders', kind: 'rows' }],
  ws03: [{ path: '/api/admin/reports/finance', kind: 'pairs' }],
  ws08: [{ path: '/api/admin/customers', kind: 'rows' }, { path: '/api/admin/assistant-support', kind: 'rows' }],
  ws09: [{ path: '/api/admin/zsourcing/operations', kind: 'pairs' }],
  ws10: [{ path: '/api/admin/publications', kind: 'rows' }],
};

const EXTERNAL_ICONS: Record<WsId, string> = {
  ws01:'🏠', ws02:'🛒', ws03:'💳', ws04:'📦', ws05:'🏭', ws06:'🛍', ws07:'🚚', ws08:'👥', ws09:'🔎', ws10:'📣', ws11:'📈', ws12:'🛡️',
};

const clockNow = (): string => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/* ═══ عدّاد الأرقام (countUp) ═══ */
const countUp = (el: HTMLElement): void => {
  const node = Array.from(el.childNodes).find((x) => x.nodeType === Node.TEXT_NODE && /\d/.test(x.nodeValue ?? ''));
  if (!node) return;
  const match = /^(\s*[+\-−]?\s*)(\d[\d\u00a0 .,]*\d|\d)([\s\S]*)$/.exec(node.nodeValue ?? '');
  if (!match) return;
  const raw = match[2].replace(/[\u00a0 .]/g, '');
  const target = parseInt(raw, 10);
  if (!Number.isFinite(target) || target <= 0) return;
  const decimals = match[3] && /^\.\d+$/.test(match[3]) ? match[3].slice(1).length : 0;
  const prefix = match[1];
  const suffix = match[3];
  const start = performance.now();
  const duration = 640;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const value = target * eased;
    const text = value.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    node.nodeValue = `${prefix}${text}${suffix}`;
    if (t < 1) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
};

/* ═══ القفل ═══ */
const Lock: React.FC<{ lang: Lang; onEnter: (name: string) => void; onLang: () => void }> = ({ lang, onEnter, onLang }) => {
  const t = (key: TKey) => L[lang][key];
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<{ text: string; error: boolean }>({ text: '', error: false });
  const [clock, setClock] = useState(clockNow);
  const pendingSecret = useRef('');
  const fieldRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(clockNow()), 20_000);
    return () => window.clearInterval(timer);
  }, []);

  const fail = (message: string) => {
    setHint({ text: message, error: true });
    setValue('');
    setBusy(false);
    const field = fieldRef.current;
    if (field) {
      field.classList.remove('zv5-shake');
      void field.offsetWidth;
      field.classList.add('zv5-shake');
    }
  };

  const submit = async () => {
    if (busy || !value.trim()) return;
    setBusy(true);
    try {
      const user = mode === 'password'
        ? await loginWorkspaces(value, undefined, email)
        : await loginWorkspaces(pendingSecret.current, value);
      // عقد السطح: هذا القفل يفتح حساب التشغيل فقط — حساب المالك له شاشته Super Admin.
      if (String(user?.role ?? '') !== 'ADMIN') {
        void apiJson('/api/admin/auth/logout', {});
        return fail(t('denied'));
      }
      pendingSecret.current = '';
      onEnter(String(user?.name || user?.email || 'ZAYROVI Workspace (Management)'));
    } catch (reason: unknown) {
      if (reason instanceof ApiError && (reason.code === 'TOTP_REQUIRED' || reason.code === 'TOTP_INVALID')) {
        if (mode === 'password') pendingSecret.current = value;
        setMode('otp');
        setValue('');
        setBusy(false);
        setHint({ text: t('otpHint'), error: false });
        return;
      }
      if (reason instanceof ApiError && reason.status === 429) return fail(t('throttled'));
      if (reason instanceof ApiError && reason.status >= 500) return fail(`${t('netFail')} (HTTP ${reason.status})`);
      return fail(reason instanceof ApiError ? reason.message : t('wrong'));
    }
  };

  return (
    <div className="zv5-lock" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="zv5-lockwrap">
        <div>
          <div className="zv5-lt">{clock}</div>
          <div className="zv5-ld">{t('lockDate')}</div>
          <div className="zv5-ld-sm">{new Date().toLocaleDateString(lang === 'ar' ? 'ar-TN' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <div className="zv5-lbrand">
            <div className="zv5-llogo">Z</div>
            <div><b>ZAYROVI Workspace (Management)</b><span>{t('lockSub')}</span></div>
          </div>
        </div>
        <div>
          <div className="zv5-lockform">
            {mode === 'password' ? (
              <div className="zv5-lf">
                <input type="email" autoComplete="email" placeholder={t('emailPh')} aria-label={t('emailPh')} value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
              </div>
            ) : null}
            <div className={`zv5-lf zv5-focus`} ref={fieldRef}>
              <input
                type={mode === 'password' ? 'password' : 'text'}
                autoComplete="off"
                placeholder={mode === 'password' ? t('passPh') : t('otpHint')}
                aria-label={mode === 'password' ? t('passPh') : t('otpHint')}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
                disabled={busy}
                autoFocus
              />
            </div>
            <button className="zv5-lockbtn" type="button" onClick={() => void submit()} disabled={busy}>{t('open')}</button>
            {hint.text ? <div className={`zv5-lhint${hint.error ? ' zv5-err' : ''}`}>{hint.text}</div> : null}
            <div className="zv5-locknote">{t('lockNote')}</div>
          </div>
          <div className="zv5-lbuild">{t('buildBase')} {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''}</div>
        </div>
      </div>
      <button className="zv5-lang" style={{ position: 'fixed', top: 14, insetInlineEnd: 14 }} type="button" onClick={onLang}>{lang === 'ar' ? 'FR' : 'AR'}</button>
    </div>
  );
};

/* ═══ بنية عرض قياسية (سكيليتون → صفوف/أزواج/فراغ/خطأ) ═══ */
const DataView: React.FC<{ state: CallState; lang: Lang; renderRows: (rows: Row[]) => React.ReactNode; onRetry: () => void }> = ({ state, lang, renderRows, onRetry }) => {
  const t = (key: TKey) => L[lang][key];
  if (state.phase === 'loading') {
    return (
      <div className="zv5-card zv5-panel">
        <div style={{ padding: 16 }}>
          <div className="zv5-skel" style={{ height: 14, width: '30%', marginBottom: 12 }} />
          <div className="zv5-skel" style={{ height: 44, marginBottom: 8 }} />
          <div className="zv5-skel" style={{ height: 44, marginBottom: 8 }} />
          <div className="zv5-skel" style={{ height: 44 }} />
        </div>
      </div>
    );
  }
  if (state.phase === 'empty') {
    return (
      <div className="zv5-card zv5-panel">
        <div className="zv5-state-row" style={{ padding: '14px 16px' }}>
          <span className="zv5-sd zv5-empty">∅</span>{t('empty')}
        </div>
      </div>
    );
  }
  if (state.phase === 'error') {
    return (
      <div className="zv5-card zv5-panel">
        <div className="zv5-state-row" style={{ padding: '14px 16px' }}>
          <span className="zv5-sd zv5-err">✕</span>
          <span style={{ flex: 1 }}>{state.message}</span>
          <button className="zv5-more" type="button" onClick={onRetry}>{L[lang].refresh}</button>
        </div>
      </div>
    );
  }
  if (state.phase === 'pairs') {
    return (
      <div className="zv5-card zv5-panel">
        {state.pairs.map(([key, value]) => (
          <div key={key} className="zv5-det" style={{ padding: '0 18px' }}>
            <div className="zv5-drow"><span className="zv5-dk">{key}</span><span className="zv5-dv">{value}</span></div>
          </div>
        ))}
        <div style={{ height: 12 }} />
      </div>
    );
  }
  return <>{renderRows(state.rows)}</>;
};

/* ═══ كارت مؤشر بمصدره المعلن ═══ */
const KpiCard: React.FC<{ label: string; value: string; unit?: string; src: string; pulse?: boolean; delta?: string; up?: boolean; vsLabel?: string }> = ({ label, value, unit, src, pulse, delta, up, vsLabel }) => (
  <div className={`zv5-card zv5-kpi${pulse ? ' zv5-pulse' : ''}`}>
    <div className="zv5-kl"><span className="zv5-kd" /><span>{label}</span></div>
    <div className="zv5-kv">{value}{unit ? <small>{` ${unit}`}</small> : null}</div>
    {delta ? (
      <div className="zv5-krow">
        <span className={`zv5-delta ${up === false ? 'zv5-dn' : 'zv5-up'}`}>{delta}</span>
        {vsLabel ? <span style={{ fontSize: 10, color: 'var(--zv5-faint)' }}>{vsLabel}</span> : null}
      </div>
    ) : null}
    <div className="zv5-kfoot"><span className="zv5-src">{src}</span></div>
  </div>
);

/* ═══ السطح الكامل بعد الدخول ═══ */
type ApiResult = { status: number; payload: Row };
const Surface: React.FC<{ name: string; lang: Lang; onLang: () => void; onLogout: () => void }> = ({ name, lang, onLang, onLogout }) => {
  const t = (key: TKey) => L[lang][key];
  const [active, setActive] = useState<WsId>('ws01');
  const [states, setStates] = useState<Partial<Record<string, CallState>>>({});
  const [systemUp, setSystemUp] = useState<boolean | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [paletteSel, setPaletteSel] = useState(0);
  const [toast, setToast] = useState('');
  const appRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cmdInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 1700);
  }, []);

  const loadOne = useCallback(async (key: string, path: string, kind: 'rows' | 'pairs') => {
    setStates((prev) => ({ ...prev, [key]: { phase: 'loading' } }));
    try {
      const result: ApiResult = await apiJson(path, undefined, 'GET');
      if (result.status === 401) { onLogout(); return; }
      if (result.status === 403) { setStates((prev) => ({ ...prev, [key]: { phase: 'error', message: `HTTP 403 — ${lang === 'ar' ? 'الحساب لا يملك صلاحية القراءة لهذه المساحة' : "ce compte n'a pas la permission de lecture de cet espace"}` } })); return; }
      if (result.status >= 400) { setStates((prev) => ({ ...prev, [key]: { phase: 'error', message: `HTTP ${result.status} — ${lang === 'ar' ? 'أعد المحاولة لاحقاً' : 'réessayez plus tard'}` } })); return; }
      if (kind === 'pairs') {
        const pairs = pairsOf(result.payload);
        setStates((prev) => ({ ...prev, [key]: pairs.length ? { phase: 'pairs', pairs } : { phase: 'empty' } }));
        return;
      }
      const rows = rowsOf(result.payload);
      setStates((prev) => ({ ...prev, [key]: rows.length ? { phase: 'rows', rows } : { phase: 'empty' } }));
    } catch {
      setStates((prev) => ({ ...prev, [key]: { phase: 'error', message: `${t('netFail')}` } }));
    }
  }, [lang, onLogout, t]);

  const refreshActive = useCallback(() => {
    for (const spec of ENDPOINTS[active] ?? []) void loadOne(`${active}:${spec.path}`, spec.path, spec.kind);
  }, [active, loadOne]);

  useEffect(() => { refreshActive(); }, [refreshActive]);

  useEffect(() => {
    let alive = true;
    apiJson('/api/ready', undefined, 'GET')
      .then((r) => { if (alive) setSystemUp(r.status === 200 && r.payload?.status === 'ready'); })
      .catch(() => { if (alive) setSystemUp(false); });
    return () => { alive = false; };
  }, []);

  const go = useCallback((id: WsId) => {
    setActive(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`${id} · ${WS_NAMES[id][lang === 'ar' ? 0 : 1]}`);
  }, [lang, showToast]);

  /* لوحة الأوامر */
  const paletteItems = useMemo(() => {
    const items: { key: string; label: string; meta: string; run: () => void }[] = [];
    for (const id of WS_ORDER) {
      items.push({ key: `ws:${id}`, label: WS_NAMES[id][lang === 'ar' ? 0 : 1], meta: id.toUpperCase(), run: () => go(id) });
    }
    items.push({ key: 'act:refresh', label: t('actionRefresh'), meta: '↻', run: () => refreshActive() });
    items.push({ key: 'act:lang', label: t('actionLang'), meta: '⇄', run: onLang });
    items.push({ key: 'act:logout', label: t('actionLogout'), meta: '⏻', run: onLogout });
    const q = paletteQuery.trim().toLowerCase();
    const filtered = q ? items.filter((item) => item.label.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q)) : items;
    return filtered;
  }, [go, lang, onLang, onLogout, paletteQuery, refreshActive, t]);

  useEffect(() => { setPaletteSel(0); }, [paletteQuery]);

  const togglePalette = useCallback((open?: boolean) => {
    const next = open ?? !paletteOpen;
    setPaletteOpen(next);
    if (next) { setPaletteQuery(''); window.setTimeout(() => cmdInputRef.current?.focus(), 30); }
  }, [paletteOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); togglePalette(); return; }
      if (e.key === 'Escape') { if (paletteOpen) togglePalette(false); else go('ws01'); return; }
      if (paletteOpen) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setPaletteSel((s) => Math.min(s + 1, paletteItems.length - 1)); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); setPaletteSel((s) => Math.max(s - 1, 0)); return; }
        if (e.key === 'Enter') { e.preventDefault(); const item = paletteItems[paletteSel]; if (item) { togglePalette(false); item.run(); } return; }
        return;
      }
      if (e.altKey) {
        const map: Record<string, WsId> = { '1': 'ws01', '2': 'ws02', '3': 'ws03', '4': 'ws04', '5': 'ws05', '6': 'ws06', '7': 'ws07', '8': 'ws08', '9': 'ws09', '0': 'ws10', q: 'ws11', p: 'ws12' };
        const d = /^Digit(\d)$/.exec(e.code);
        const key = d ? d[1] : e.key.toLowerCase();
        if (map[key]) { e.preventDefault(); go(map[key]); return; }
        if (key === 'd') { e.preventDefault(); onLang(); return; }
        if (key === 'l') { e.preventDefault(); onLogout(); return; }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [go, onLang, onLogout, paletteItems, paletteOpen, paletteSel, togglePalette]);

  /* countUp + سكيليتون عند كل دخول شاشة */
  useEffect(() => {
    const scope = appRef.current;
    if (!scope) return;
    const timer = window.setTimeout(() => {
      scope.querySelectorAll<HTMLElement>('.zv5-skel').forEach((el) => el.classList.remove('zv5-skel'));
      scope.querySelectorAll<HTMLElement>('.zv5-kv,.zv5-sv,.zv5-big').forEach(countUp);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [active]);

  const ordersState = states['ws02:/api/admin/orders'];
  const ordersRows = ordersState?.phase === 'rows' ? ordersState.rows.slice(0, 4) : [];

  const renderOrders = (rows: Row[]) => (
    <div className="zv5-card zv5-panel">
      <table className="zv5-table">
        <thead><tr>
          <th>{t('reference')}</th><th>{t('client')}</th><th>{t('status')}</th><th>{t('date')}</th><th style={{ textAlign: 'end' }}>{t('amount')}</th>
        </tr></thead>
        <tbody>
          {rows.map((row, index) => {
            const reference = pick(row, ['reference', 'ref', 'number', 'code', 'id']);
            const client = pick(row, ['customer_name', 'client', 'customer', 'party_name', 'buyer_name']);
            const status = pick(row, ['status', 'state']);
            const date = pick(row, ['created_at', 'createdAt', 'date']);
            const amount = pick(row, ['grand_total', 'total', 'amount', 'price']);
            const normalized = status.toUpperCase();
            const tone = normalized.includes('VALID') || normalized.includes('PAID') || normalized === 'OK' ? 'zv5-ok'
              : normalized.includes('PENDING') || normalized.includes('COURS') || normalized.includes('WAIT') ? 'zv5-pr'
              : normalized.includes('REFUS') || normalized.includes('CANCEL') || normalized.includes('REJECT') ? 'zv5-dg' : 'zv5-nt';
            return (
              <tr key={`${reference}-${index}`}>
                <td><span className="zv5-oref">{reference || `#${index + 1}`}</span></td>
                <td><div className="zv5-oclient"><span className="zv5-av" style={{ background: '#3c58ff' }}>{(client || '—').slice(0, 2).toUpperCase()}</span>{client || '—'}</div></td>
                <td>{status ? <span className={`zv5-st ${tone}`}>{status}</span> : '—'}</td>
                <td style={{ color: 'var(--zv5-muted)' }}>{date.slice(0, 19).replace('T', ' ')}</td>
                <td className="zv5-amt">{amount}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const renderPeople = (rows: Row[]) => (
    <div className="zv5-people">
      {rows.slice(0, 9).map((row, index) => {
        const label = pick(row, ['name', 'party_name', 'full_name', 'email']);
        const meta = pick(row, ['email', 'phone', 'contact']);
        return (
          <div key={`p-${index}`} className="zv5-card zv5-person">
            <span className="zv5-pav" style={{ background: ['#3c58ff', '#4B25DB', '#0e8f5b', '#b0541e', '#7a22b8', '#0e8f8f'][index % 6] }}>{(label || '—').slice(0, 2).toUpperCase()}</span>
            <div><div className="zv5-pn">{label || '—'}</div><div className="zv5-pm">{meta}</div></div>
          </div>
        );
      })}
    </div>
  );

  const renderGenericRows = (rows: Row[]) => (
    <div className="zv5-card zv5-panel">
      <table className="zv5-table">
        <tbody>
          {rows.slice(0, 12).map((row, index) => {
            const title = pick(row, ['reference', 'name', 'title', 'subject', 'label', 'requested_by_name', 'id']) || `#${index + 1}`;
            const meta = pick(row, ['status', 'state', 'priority', 'channel']);
            const date = pick(row, ['created_at', 'createdAt', 'date', 'requested_at', 'updated_at']);
            const value = pick(row, ['total', 'amount', 'grand_total', 'price', 'quantity', 'moq']);
            return (
              <tr key={`r-${index}`}>
                <td><span className="zv5-oref">{title}</span></td>
                {meta ? <td><span className="zv5-st zv5-nt">{meta}</span></td> : null}
                {date ? <td style={{ color: 'var(--zv5-muted)' }}>{date.slice(0, 19).replace('T', ' ')}</td> : null}
                {value ? <td className="zv5-amt">{value}</td> : <td />}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const renderWorkspace = (id: WsId) => {
    const specs = ENDPOINTS[id];
    if (!specs) {
      return (
        <div className="zv5-view" key={id} id={`zv5-${id}`} ref={appRef}>
          <div className="zv5-pagehead zv5-fold">
            <span className="zv5-wcode">{id.toUpperCase()}</span>
            <h1>{WS_NAMES[id][lang === 'ar' ? 0 : 1]}</h1>
            <span className="zv5-wstag zv5-web">WEB</span>
          </div>
          <div className="zv5-card zv5-panel zv5-webcard zv5-fold">
            <div className="zv5-wic">{EXTERNAL_ICONS[id]}</div>
            <h4>{t('webTitle')}</h4>
            <p>{t('webBody')}</p>
            <div className="zv5-btnrow">
              <a className="zv5-btn zv5-btn-p" href={`${ZAYROVI_API_ORIGIN}/admin`} target="_blank" rel="noreferrer">{t('openWeb')}</a>
              <button className="zv5-btn zv5-btn-g" type="button" onClick={() => go('ws01')}>{t('backHome')}</button>
            </div>
          </div>
          <div className="zv5-greyed zv5-fold">
            <div className="zv5-g">A</div><div className="zv5-g">B</div><div className="zv5-g">C</div><div className="zv5-g">D</div>
          </div>
        </div>
      );
    }
    return (
      <div className="zv5-view" key={id} id={`zv5-${id}`} ref={appRef}>
        <div className="zv5-pagehead zv5-fold">
          <span className="zv5-wcode">{id.toUpperCase()}</span>
          <h1>{WS_NAMES[id][lang === 'ar' ? 0 : 1]}</h1>
          <span className="zv5-wstag zv5-live">NATIF</span>
          <span className="zv5-wdesc">{WS_DESC[id]?.[lang === 'ar' ? 0 : 1]}</span>
          {id === 'ws09' ? <span className="zv5-wstag zv5-ro">{lang === 'ar' ? 'قراءة فقط' : 'LECTURE SEULE'}</span> : null}
          <button className="zv5-more" type="button" onClick={refreshActive}>{t('refresh')}</button>
        </div>
        {id === 'ws01' ? (
          <div className="zv5-pulse-row zv5-fold">
            {(['ws02','ws08','ws09','ws10'] as WsId[]).map((pid, index) => (
              <button key={pid} type="button" className={`zv5-pcard ${['zv5-pc-blue','zv5-pc-teal','zv5-pc-black','zv5-pc-yellow'][index]}`} onClick={() => go(pid)}>
                <div className="zv5-pd">{pid.toUpperCase()}</div>
                <div className="zv5-pt">{WS_NAMES[pid][lang === 'ar' ? 0 : 1]}</div>
                <div className="zv5-pmeta">{t('demoLabel')}</div>
                <div className="zv5-pa">→</div>
              </button>
            ))}
          </div>
        ) : null}
        {id === 'ws09' ? (
          <div className="zv5-znote zv5-fold" style={{ borderRadius: 'var(--zv5-r)', marginBottom: 16 }}>
            <div className="zv5-zt">{t('zNoteT')}</div>
            <div className="zv5-zb">{t('zNoteB')}</div>
          </div>
        ) : null}
        {specs.map((spec) => (
          <DataView
            key={spec.path}
            state={states[`${id}:${spec.path}`] ?? { phase: 'loading' }}
            lang={lang}
            onRetry={refreshActive}
            renderRows={(rows) => (id === 'ws02' ? renderOrders(rows) : id === 'ws08' && spec.kind === 'rows' && spec.path.includes('customers') ? renderPeople(rows) : renderGenericRows(rows))}
          />
        ))}
      </div>
    );
  };

  return (
    <div ref={rootRef}>
      <div className="zv5-root" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <div className="zv5-wrap">
          <header className="zv5-nav">
            <button className="zv5-logo" type="button" onClick={() => go('ws01')} title="WS01">Z</button>
            <div>
              <div className="zv5-navname">ZAYROVI Workspace</div>
              <div className="zv5-navsub">{t('subtitle')}</div>
            </div>
            <nav className="zv5-navtabs">
              {(['ws01','ws02','ws03','ws04','ws10','ws08','ws09'] as WsId[]).map((id) => (
                <button key={id} type="button" className={`zv5-tab${active === id ? ' zv5-on' : ''}`} onClick={() => go(id)}>
                  <span className="zv5-tabcode">{id.toUpperCase()}</span>
                  {WS_NAMES[id][lang === 'ar' ? 0 : 1]}
                </button>
              ))}
            </nav>
            <button className="zv5-navsearch" type="button" onClick={() => togglePalette(true)}>
              🔍 <span>{t('search')}</span><kbd>Ctrl K</kbd>
            </button>
            <button className="zv5-iconbtn" type="button" onClick={onLogout} title={t('logout')}>⏻</button>
            <div className="zv5-acct">
              <div className="zv5-av">{(name || 'WD').slice(0, 2).toUpperCase()}</div>
              <div><div className="zv5-an">{name}</div><div className="zv5-ar">{t('profileRole').split('·')[1] ?? ''}</div></div>
            </div>
            <button className="zv5-lang" type="button" onClick={onLang}>{lang === 'ar' ? 'FR' : 'AR'}</button>
          </header>

          <div className="zv5-shell">
            <main>{renderWorkspace(active)}</main>
            <aside className="zv5-side">
              <div className="zv5-card zv5-profile">
                <div className="zv5-pav">{(name || 'WD').slice(0, 2).toUpperCase()}</div>
                <div className="zv5-pn">{name}</div>
                <div className="zv5-pr">{t('profileRole')}</div>
                <div className="zv5-pacts">
                  <button className="zv5-pa" type="button" onClick={refreshActive} title={t('refresh')}>⟳</button>
                  <button className="zv5-pa" type="button" onClick={() => togglePalette(true)} title="Ctrl K">⌘</button>
                  <button className="zv5-pa" type="button" onClick={onLang} title="AR/FR">⇄</button>
                  <button className="zv5-pa" type="button" onClick={onLogout} title={t('logout')}>⏻</button>
                </div>
              </div>
              <div className="zv5-card zv5-health">
                <span className="zv5-hdot" style={{ background: systemUp === false ? 'var(--zv5-bad)' : systemUp === null ? '#d9a514' : 'var(--zv5-ok)' }} />
                <div>
                  <div className="zv5-h1">{systemUp === null ? t('healthWait') : systemUp ? t('healthUp') : t('healthDown')}</div>
                  <div className="zv5-h2">{t('demoLabel')}</div>
                </div>
              </div>
              {ordersRows.length ? (
                <div className="zv5-card">
                  <div className="zv5-phead"><h3>{t('latestMoves')}</h3><div className="zv5-grow" /><span className="zv5-src">/orders</span></div>
                  <div style={{ padding: '6px 5px 10px' }}>
                    {ordersRows.map((row, index) => (
                      <div key={`m-${index}`} className="zv5-act">
                        <span className="zv5-av" style={{ background: '#3c58ff' }}>{(pick(row, ['customer_name', 'client', 'customer']) || '—').slice(0, 2).toUpperCase()}</span>
                        <div>
                          <div className="zv5-an">{pick(row, ['customer_name', 'client', 'customer']) || '—'}</div>
                          <div className="zv5-at">{pick(row, ['reference', 'ref', 'number', 'id'])} · {pick(row, ['created_at', 'createdAt', 'date']).slice(0, 16).replace('T', ' ')}</div>
                        </div>
                        <span className={`zv5-av2 ${pick(row, ['status', 'state']).toUpperCase().includes('REFUS') ? '' : 'zv5-pos'}`}>{pick(row, ['grand_total', 'total', 'amount']) || '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="zv5-card">
                <div className="zv5-phead"><h3>{t('statesTitle')}</h3></div>
                <div style={{ padding: '5px 4px 10px' }}>
                  <div className="zv5-state-row"><span className="zv5-sd zv5-load">◌</span>{t('stateLoad')}</div>
                  <div className="zv5-state-row"><span className="zv5-sd zv5-empty">∅</span>{t('stateEmpty')}</div>
                  <div className="zv5-state-row"><span className="zv5-sd zv5-err">✕</span>{t('stateErr')}</div>
                  <div className="zv5-state-row"><span className="zv5-sd zv5-suc">✓</span>{t('stateOk')}</div>
                </div>
              </div>
              <div className="zv5-znote zv5-card">
                <div className="zv5-zt">{t('zNoteT')}</div>
                <div className="zv5-zb">{t('zNoteB')}</div>
              </div>
              <div className="zv5-note-line">{t('buildBase')} {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''}</div>
            </aside>
          </div>
        </div>
      </div>

      {/* لوحة الأوامر Ctrl+K */}
      <div className={`zv5-cmdk${paletteOpen ? ' zv5-open' : ''}`} role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) togglePalette(false); }}>
        <div className="zv5-cmdk-box">
          <div className="zv5-cmdk-in">
            <span>⌘</span>
            <input
              ref={cmdInputRef}
              value={paletteQuery}
              onChange={(e) => setPaletteQuery(e.target.value)}
              placeholder={t('search')}
              aria-label={t('search')}
            />
            <kbd>Esc</kbd>
          </div>
          <div className="zv5-cmdk-list">
            {paletteItems.length === 0 ? <div className="zv5-cmdk-empty">{t('cmdEmpty')}</div> : (
              <>
                <div className="zv5-cmdk-sec">{t('secWorkspaces')}</div>
                {paletteItems.slice(0, 12).map((item, index) => (
                  <div
                    key={item.key}
                    className={`zv5-cmdk-row${index === paletteSel ? ' zv5-sel' : ''}`}
                    onMouseEnter={() => setPaletteSel(index)}
                    onClick={() => { togglePalette(false); item.run(); }}
                  >
                    <span className="zv5-ci">{item.meta.startsWith('ws') ? '▸' : item.meta === '↻' ? '↻' : item.meta === '⏻' ? '⏻' : '⇄'}</span>
                    {item.label}
                    <span className="zv5-cm">{item.meta}</span>
                  </div>
                ))}
              </>
            )}
          </div>
          <div className="zv5-cmdk-foot">
            <span><kbd>↑↓</kbd>{t('navHint')}</span><span><kbd>↵</kbd>{t('enterHint')}</span><span><kbd>Esc</kbd>{t('escHint')}</span>
          </div>
        </div>
      </div>

      <div className={`zv5-toast${toast ? ' zv5-show' : ''}`}>{toast}</div>
    </div>
  );
};

/* ═══ الجذر: قفل → سطح ═══ */
const WorkspacesSurfaceV5: React.FC = () => {
  const [lang, setLang] = useState<Lang>('ar');
  const [userName, setUserName] = useState('');
  if (!userName) {
    return <Lock lang={lang} onLang={() => setLang((l) => (l === 'ar' ? 'fr' : 'ar'))} onEnter={(n) => { setUserName(n); }} />;
  }
  return (
    <Surface
      name={userName}
      lang={lang}
      onLang={() => setLang((l) => (l === 'ar' ? 'fr' : 'ar'))}
      onLogout={() => { void apiJson('/api/admin/auth/logout', {}).finally(() => setUserName('')); }}
    />
  );
};

export default WorkspacesSurfaceV5;
