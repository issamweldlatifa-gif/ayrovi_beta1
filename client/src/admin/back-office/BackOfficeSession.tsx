/**
 * P3 — الاستبدال الكامل (توجيه المالك «Shell قديم يحذف ويعوض كله بل جديد» 03/12).
 *
 * هذا الملف هو **نواة الجلسة عديمة الرأس** المستخرجة حرفياً من إطار `BackOfficeShell`
 * القديم قبل حذفه: روابط العمق (`?section=&request=&focus=`/`?order=`)، مستمع popstate،
 * حارس القسم المجهول (يرجع للوحة)، `can()` من صلاحيات الهوية، `navigate()` مع حفظ
 * المسار، تدفق مسودات المجلة، وسياق لغة المكتب (OfficeLanguageContext).
 *
 * الإطار القديم (rail, worktabs, density, theme toggles, screenbar) **حُذف** — الشل
 * الوحيد هو `v6/V6Workspace` المعتمد من المالك. الشاشات الحقيقية تُستضاف داخله عبر
 * `renderSection` وتستهلك نفس الـctx السابق — صفر تغيير في منطق أي شاشة.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { pushUrlPreservingNavigation } from '../../navigation/NavigationHistory';
import { OfficeLanguageContext } from './OfficeLocale';
import { sectionFromAdminPath, useBackOffice } from './framework';

export type BackOfficeRenderContext = {
  section: string;
  navigate: (section: string, request?: string, focus?: string) => void;
  requestedReview: string;
  /** Fiche à ouvrir/mettre en avant (`?focus=`), distincte du filtre `request` (12/11). */
  focusedRecord: string;
  pendingMagazineDraft: string;
  openMagazineDraft: (draftId?: string) => void;
  clearPendingMagazineDraft: () => void;
  can: (permission: string) => boolean;
};

export type BackOfficeIdentity = { name: string; email: string; role: string; permissions: string[] };

type SessionValue = {
  identity: BackOfficeIdentity;
  onLogout: () => void;
  /** نفس عقد الـctx الذي كانت تستهلكه الشاشات من الإطار القديم — دون أي تغيير. */
  ctx: BackOfficeRenderContext;
  lang: 'ar' | 'fr';
  setLang: (lang: 'ar' | 'fr') => void;
  employee: { label?: string | null; code?: string; branch?: string | null } | null | undefined;
  /** بيانات المخزن المشترك (نفس BackOfficeProvider) تعرضها مباشرة للشل v6. */
  store: ReturnType<typeof useBackOffice>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function useBackOfficeSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useBackOfficeSession doit être appelé dans <BackOfficeSession>.');
  return value;
}

export const BackOfficeSession: React.FC<{
  identity: BackOfficeIdentity;
  onLogout: () => void;
  children: React.ReactNode;
}> = ({ identity, onLogout, children }) => {
  const store = useBackOffice();
  const { context, navigation, resources } = store;

  // Garde d'environnement : le rendu serveur (tests, pré-rendu) n'a pas d'URL — la session
  // démarre alors sur le tableau de bord, sans jamais lever d'exception (comme avant).
  const initialParams = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const initialSection = initialParams.get('section')
    || (typeof window === 'undefined' ? null : sectionFromAdminPath(window.location.pathname))
    || 'dashboard';
  const [section, setSection] = useState(initialSection);
  const [requestedReview, setRequestedReview] = useState(initialParams.get('request') || '');
  // `?focus=` ; les anciens liens « Nouvelle commande » portent `?order=`.
  const [focusedRecord, setFocusedRecord] = useState(initialParams.get('focus') || initialParams.get('order') || '');
  const [pendingMagazineDraft, setPendingMagazineDraft] = useState('');
  // اللغة: عالم العمل بلسان واحد — قرار المالك 05/12 «حذف العربية نهائياً من عالم العمل
  // (أصعب فهم للمصطلحات التقنية)» بنطاقه المعتمد: الشل/الدخول/EXE فرنسية حصراً،
  // والمتجر وتطبيق الزبائن يبقيان عربيين. العربية تبقى بيانات عرض [fr,ar] غير
  // قابلة للوصول في الشاشات — بلا حذف جراحي لمئات السلاسل (مخاطرة بلا فائدة وظيفية).
  const [lang, setLang] = useState<'ar' | 'fr'>('fr');

  const can = useCallback((permission: string) => identity.permissions.includes(permission as never), [identity.permissions]);
  const navigate = useCallback((id: string, request?: string, focus?: string) => {
    setSection(id); setRequestedReview(request || ''); setFocusedRecord(focus || '');
    const params = new URLSearchParams({ section: id });
    if (request) params.set('request', request);
    if (focus) params.set('focus', focus);
    pushUrlPreservingNavigation(`/admin?${params}`);
    if (id === 'arrival-ingestion') window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
  }, []);
  const openMagazineDraft = useCallback((draftId?: string) => { setPendingMagazineDraft(draftId || ''); navigate('news'); }, [navigate]);
  const clearPendingMagazineDraft = useCallback(() => setPendingMagazineDraft(''), []);

  useEffect(() => {
    const onPop = () => {
      const params = new URLSearchParams(location.search);
      setSection(params.get('section') || sectionFromAdminPath(location.pathname) || 'dashboard');
      setRequestedReview(params.get('request') || '');
      setFocusedRecord(params.get('focus') || params.get('order') || '');
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

  // Le deep-link d'une section inconnue ou non permise retombe sur le tableau de bord (comme avant).
  useEffect(() => {
    if (!navigation) return;
    const known = navigation.groups.flatMap((group) => group.items);
    // Écran hors navigation mais enregistré (fenêtre fusionnée, ex. `audit`) : il reste joignable.
    const registered = resources.some((item) => item.section === section || (item.aliases ?? []).includes(section));
    if (!registered && !known.some((item) => item.section === section || (item as { aliases?: string[] }).aliases?.includes(section))) {
      if (section !== 'dashboard') navigate('dashboard');
    }
  }, [navigation, resources, section, navigate]);

  // اتجاه المستند ولغته يتبعان لغة الشل v6 (الشاشات المدمجة تعتمد عليهما) —
  // وعند مغادرة /admin يُنظّفان كما كان يفعل الإطار القديم.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.lang = lang === 'ar' ? 'ar' : 'fr';
  }, [lang]);
  useEffect(() => () => {
    if (typeof document === 'undefined') return;
    document.documentElement.removeAttribute('dir');
    document.documentElement.lang = 'fr';
  }, []);

  const ctx: BackOfficeRenderContext = { section, navigate, requestedReview, focusedRecord, pendingMagazineDraft, openMagazineDraft, clearPendingMagazineDraft, can };
  const employee = context?.employee;

  return (
    <SessionContext.Provider value={{ identity, onLogout, ctx, lang, setLang, employee, store }}>
      <OfficeLanguageContext.Provider value={lang}>{children}</OfficeLanguageContext.Provider>
    </SessionContext.Provider>
  );
};
