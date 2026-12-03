/* ════════════════════════════════════════════════════════════════════════════════
 * ZcV6ResourceScreen — محرك الشاشة العام v6 (Phase 3 · بقية المجموعات)
 *
 * يرسم أي قسم من **إعلانه الحقيقي** (ResourceDescriptor من /back-office/resources —
 * نفس مصدر الحقيقة الذي تستهلكه الكونسول الحالية، صفر تكرار):
 *   · القائمة من نفس endpoint القائمة الحي (`prefix?page&search&status`) بنفس عقد
 *     ResourceWorkspace الحالي (POST prefix / PUT prefix/:id) — بلا أي endpoint جديد.
 *   · الأعمدة بنظائرها المعلنة (code/status/money/datetime/entity) والحالات بألوانها
 *     المعلنة (descriptor.statuses) والفلاتر من status.field.
 *   · الأفعال موبوطة بالقدرات الحقيقية (capabilities من /back-office/resources/:key):
 *     create/edit يعملان فعلاً (نفس عقد POST/PUT الحالي) · view يعرض لوحة تفاصيل ·
 *     approve/assign/delete/export تفتح الشاشة الحية الكاملة بصدق (منطقها يُعاد على
 *     البلاطات في دورة مجموعتها).
 *   · حالات صادقة: سكيليتون (عقد 420ms) · ∅ فارغ · ✕ HTTP · 🔒 صلاحية بالاسم.
 * ════════════════════════════════════════════════════════════════════════════════ */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { adminApi } from '../api';
import type { ResourceDescriptor, BackOfficeColumnDef, BackOfficeFieldDef } from '../back-office/framework';
import { ZcPageHeader, ZcFilters, ZcTable, ZcModal, ZcField, ZcInput, ZcDetails, ZcEmpty, ZcToast, type ZcRow, type ZcCallState } from './tiles';

type Row = Record<string, unknown>;

const toneOf = (tone: string | undefined, value: string): string => {
  const t = `${tone ?? ''} ${value}`.toLowerCase();
  if (/(refus|cancel|reject|fail|bad|danger|err)/.test(t)) return 'dg';
  if (/(pend|wait|attente|warn|review|brouillon|draft)/.test(t)) return 'pr';
  if (/(ok|valid|paid|paye|active|approved|livre|done|succ)/.test(t)) return 'ok';
  return 'nt';
};

const renderCell = (column: BackOfficeColumnDef, row: Row, lang: 'ar' | 'fr'): React.ReactNode => {
  const raw = row[column.key];
  const value = raw === undefined || raw === null || raw === '' ? '—' : String(raw);
  const label = column.labels?.[value] ?? value;
  switch (column.render) {
    case 'code':
      return <span style={{ color: 'var(--zc-blue)', fontWeight: 800, direction: 'ltr', display: 'inline-block' }}>{value}</span>;
    case 'status':
      return <span className={`zc-st ${toneOf(column.labels ? undefined : '', value)}`}>{label}</span>;
    case 'money':
      return <b style={{ direction: 'ltr', display: 'inline-block' }}>{value}</b>;
    case 'datetime':
      return <span style={{ color: 'var(--zc-muted)', direction: 'ltr', display: 'inline-block' }}>{value.slice(0, 16).replace('T', ' ')}</span>;
    case 'entity':
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--zc-blue-soft)', color: 'var(--zc-blue)', display: 'grid', placeItems: 'center', fontSize: 8.5, fontWeight: 800 }}>{value.slice(0, 2).toUpperCase()}</span>
          {value}
        </span>
      );
    default:
      return <span>{label}</span>;
  }
};

const FieldInput: React.FC<{ field: BackOfficeFieldDef; value: unknown; onChange: (v: string) => void; disabled?: boolean; statusOptions?: { value: string; label: string }[] }> = ({ field, value, onChange, disabled, statusOptions }) => {
  const common = { disabled, 'aria-label': field.label, style: { width: '100%' } as React.CSSProperties };
  if (field.type === 'textarea' || field.type === 'list') {
    return <textarea {...common} rows={3} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />;
  }
  if (field.type === 'select') {
    const options = field.options?.length ? field.options : statusOptions?.map((s) => s.value) ?? [];
    return (
      <select {...common} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((option) => <option key={option} value={option}>{field.options?.length ? option : statusOptions?.find((s) => s.value === option)?.label ?? option}</option>)}
      </select>
    );
  }
  if (field.type === 'boolean') {
    return <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked ? '1' : '')} disabled={disabled} aria-label={field.label} />;
  }
  return <ZcInput type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} disabled={disabled} aria-label={field.label} />;
};

export const ZcV6ResourceScreen: React.FC<{
  descriptor: ResourceDescriptor;
  lang: 'ar' | 'fr';
  userLabel: string;
  onOpenReal: (section: string, focus?: string) => void;
  onToast: (message: string) => void;
}> = ({ descriptor, lang, userLabel: _userLabel, onOpenReal, onToast }) => {
  const t = (ar: string, fr: string) => (lang === 'ar' ? ar : fr);
  const prefix = descriptor.api.prefix;
  const isGeneric = descriptor.api.kind === 'generic' && Boolean(prefix);

  const [state, setState] = useState<ZcCallState>({ phase: 'loading' });
  const [rows, setRows] = useState<Row[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [capabilities, setCapabilities] = useState<Partial<Record<string, boolean | null>>>({});
  const [modal, setModal] = useState<null | { kind: 'create' } | { kind: 'edit'; row: Row } | { kind: 'view'; row: Row }>(null);
  const [form, setForm] = useState<Row>({});
  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const searchTimer = useRef<number | undefined>(undefined);

  const toast = useCallback((m: string) => setToastMsg(m), []);

  /* القدرات الحقيقية من مصفوفة المركز (نفس endpoint الكونسول الحالية) */
  useEffect(() => {
    let alive = true;
    adminApi<{ data: ResourceDescriptor }>(`/back-office/resources/${encodeURIComponent(descriptor.key)}`)
      .then((r) => { if (alive) setCapabilities(r.data?.capabilities ?? {}); })
      .catch(() => { /* مصفوفة غائبة لا تكسر الشاشة — نفس قاعدة الكونسول الحالية */ });
    return () => { alive = false; };
  }, [descriptor.key]);

  const load = useCallback(async (targetPage: number) => {
    if (!isGeneric) { setState({ phase: 'ready' }); setRows([]); return; }
    setState({ phase: 'loading' });
    try {
      const params = new URLSearchParams({ page: String(targetPage), pageSize: '20' });
      if (search) params.set('search', search);
      if (statusFilter && descriptor.status) params.set(descriptor.status.field, statusFilter);
      const result = await adminApi<{ data?: Row[]; pagination?: { page: number; pageSize: number; total: number; totalPages: number } }>(`${prefix}?${params}`);
      const data = result.data ?? [];
      setRows(data);
      setPagination(result.pagination ?? { page: targetPage, pageSize: 20, total: data.length, totalPages: 1 });
      setState(data.length ? { phase: 'ready' } : { phase: 'empty' });
    } catch (reason: unknown) {
      const http = (reason as { status?: number })?.status;
      setState({ phase: 'error', http, message: http === 403 ? t('الحرس الحقيقي يمنع هذه القائمة لحسابك', 'Le vrai guard refuse cette liste pour ce compte') : (reason as Error)?.message || t('القائمة غير متاحة', 'Liste indisponible') });
      setRows([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefix, isGeneric, search, statusFilter, descriptor.status]);

  /* 200ms debounce + عقد ال420ms في البلاطة نفسها */
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(page); }, 200);
    return () => window.clearTimeout(timer);
  }, [load, page]);

  const may = (action: string, fallback?: boolean): boolean => {
    const cap = capabilities[action];
    if (cap === false) return false;
    if (cap === true) return true;
    if (cap === null || cap === undefined) return fallback ?? descriptor.actions.includes(action as never);
    return false;
  };

  const save = async () => {
    if (!modal || modal.kind === 'view') return;
    setBusy(true);
    try {
      const editing = modal.kind === 'edit' ? modal.row : null;
      const url = editing ? `${prefix}/${editing.id}` : prefix;
      await adminApi(url, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(form) });
      setModal(null);
      toast(t('✓ محفوظ — نفس عقد POST/PUT الحي', '✓ Enregistré — contrat POST/PUT réel'));
      await load(editing ? pagination.page : 1);
    } catch (reason: unknown) {
      const http = (reason as { status?: number })?.status;
      toast(`✕ HTTP ${http ?? '—'} — ${t('الحرس الحقيقي رفض الحفظ', 'le vrai guard a refusé')}`);
    } finally {
      setBusy(false);
    }
  };

  const statusOptions = descriptor.statuses ?? [];
  const zcRows: ZcRow[] = rows.map((row, index) => ({
    id: String(row.id ?? index),
    cells: descriptor.columns.map((column) => renderCell(column, row, lang)),
  }));

  const rowActions = useMemo(() => {
    const actions: { action: string; title: string; icon: string; onRun: (id: string) => void }[] = [];
    if (descriptor.actions.includes('view')) actions.push({ action: 'view', title: 'view', icon: '👁', onRun: (id) => { const row = rows.find((r) => String(r.id) === id); if (row) setModal({ kind: 'view', row }); } });
    if (descriptor.actions.includes('edit') && may('edit', true)) actions.push({ action: 'edit', title: 'edit', icon: '✎', onRun: (id) => { const row = rows.find((r) => String(r.id) === id); if (row) { setForm({ ...row }); setModal({ kind: 'edit', row }); } } });
    for (const action of ['approve', 'assign', 'delete', 'export'] as const) {
      if (descriptor.actions.includes(action)) actions.push({ action, title: action, icon: action === 'delete' ? '🗑' : action === 'export' ? '⇩' : '✓', onRun: () => { toast(t('هذا الإجراء بمنطقه الكامل في الشاشة الحية — تُعاد على البلاطات في دورة مجموعتها', 'action complète dans l’écran réel — reconstruite à son tour')); onOpenReal(descriptor.section); } });
    }
    return actions;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [descriptor, rows, capabilities, lang]);

  if (!isGeneric) {
    return (
      <div style={{ padding: '0 2px' }}>
        <ZcPageHeader
          eyebrow={`${descriptor.section} · ${descriptor.module}`}
          title={descriptor.label}
          description={descriptor.description}
          source={descriptor.section}
          actions={<button className="zc-btn p sm" onClick={() => onOpenReal(descriptor.section)}>{t('الشاشة الحية الكاملة', 'Écran réel complet')} ↗</button>}
        />
        <div className="zc-card" style={{ padding: 16 }}>
          <ZcEmpty icon="🧩" text={t('هذا السطح مخصص بمنطق خاص (ويزارد/استوديو/محرك) — بياناته وإجراءاته تُعاد ببلاطات v6 في دورة مجموعتها. لا شيء يُحاكى هنا.', 'Surface dédiée à logique propre — reconstruite en tuiles v6 à son tour. Rien n’est simulé ici.')} />
        </div>
        <ZcToast message={toastMsg} />
      </div>
    );
  }

  return (
    <div style={{ padding: '0 2px' }}>
      <ZcPageHeader
        eyebrow={`${descriptor.section} · ${descriptor.module}/${descriptor.domain}`}
        title={descriptor.label}
        description={descriptor.description}
        source={`${prefix} · list`}
        actions={
          <>
            {descriptor.actions.includes('create') && may('create', true) ? (
              <button className="zc-btn p sm" onClick={() => { setForm({}); setModal({ kind: 'create' }); }}>＋ {t('جديد', 'Nouveau')}</button>
            ) : null}
            <button className="zc-btn g sm" onClick={() => void load(page)}>⟳</button>
            <button className="zc-btn g sm" onClick={() => onOpenReal(descriptor.section)}>{t('الشاشة الحية', 'Écran réel')} ↗</button>
          </>
        }
      />
      <ZcFilters
        source={descriptor.api.prefix}
        searchPlaceholder={t('بحث…', 'Rechercher…')}
        onSearch={(q) => { window.clearTimeout(searchTimer.current); searchTimer.current = window.setTimeout(() => { setSearch(q); setPage(1); }, 200); }}
        chips={[{ key: '', label: t('الكل', 'Toutes') }, ...statusOptions.map((s) => ({ key: s.value, label: s.label }))]}
        activeChip={statusFilter}
        onChip={(key) => { setStatusFilter(key); setPage(1); }}
      />
      <div style={{ height: 10 }} />
      <ZcTable
        columns={descriptor.columns.map((column) => ({ key: column.key, label: column.label, sortable: column.sortable }))}
        state={state}
        rows={zcRows}
        rowActions={rowActions}
        emptyText={t('لا شيء بعد — القائمة فارغة صادقة، لا بيانات مخترعة.', 'Rien pour l’instant — liste vide honnête.')}
        errorRetry={() => void load(page)}
        retryLabel={t('إعادة المحاولة', 'Réessayer')}
        footer={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', fontSize: 10.5, color: 'var(--zc-muted)' }}>
            <span>{pagination.total} · {t('صفحة', 'page')} {pagination.page}/{pagination.totalPages}</span>
            <span style={{ display: 'flex', gap: 6 }}>
              <button className="zc-btn g sm" disabled={pagination.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>‹</button>
              <button className="zc-btn g sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>›</button>
            </span>
          </div>
        }
      />
      {descriptor.canonicalOf ? (
        <div style={{ marginTop: 8, fontSize: 10, color: 'var(--zc-muted)' }}>
          ℹ️ {t('سطح تاريخي — السيد الكانوني:', 'Surface historique — canonique :')} <code style={{ direction: 'ltr' }}>{descriptor.canonicalOf}</code>
        </div>
      ) : null}

      {/* B08 + B10 — نماذج الإنشاء/التعديل بنفس عقد الكونسول */}
      <ZcModal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.kind === 'create' ? `＋ ${descriptor.label}` : modal?.kind === 'edit' ? `✎ ${descriptor.label}` : descriptor.label}
        width={modal?.kind === 'view' ? 'lg' : 'md'}
        body={
          modal?.kind === 'view' ? (
            <ZcDetails
              columns={2}
              rows={[
                ...descriptor.columns.map((column) => ({ key: column.label, value: renderCell(column, (modal as { row: Row }).row, lang) })),
                { key: t('التدقيق', 'Audit'), value: <code style={{ fontSize: 10, direction: 'ltr' }}>{descriptor.audit.module}/{descriptor.audit.resourceType}</code> },
              ]}
            />
          ) : (
            <>
              {descriptor.fields.length ? descriptor.fields.map((field) => (
                <ZcField key={field.key} label={field.label} required={field.required} hint={field.hint}>
                  <FieldInput field={field} value={form[field.key]} onChange={(v) => setForm((f) => ({ ...f, [field.key]: v }))} disabled={busy || field.readonly} statusOptions={statusOptions} />
                </ZcField>
              )) : <ZcEmpty text={t('لا حقول معلنة لهذا المورد — التعديل يتم من الشاشة الحية.', 'Aucun champ déclaré — édition dans l’écran réel.')} />}
              <div style={{ fontSize: 9.5, color: 'var(--zc-faint)', marginTop: 6, direction: 'ltr' }}>
                {modal?.kind === 'create' ? `POST ${prefix}` : `PUT ${prefix}/${String((modal as { row?: Row })?.row?.id ?? '')}`}
              </div>
            </>
          )
        }
        footer={
          modal?.kind === 'view' ? (
            <button className="zc-btn g" onClick={() => setModal(null)}>{t('إغلاق', 'Fermer')}</button>
          ) : (
            <>
              <button className="zc-btn g" onClick={() => setModal(null)} disabled={busy}>{t('إلغاء', 'Annuler')}</button>
              {descriptor.fields.length ? <button className="zc-btn p" onClick={() => void save()} disabled={busy}>{busy ? '…' : t('حفظ', 'Enregistrer')}</button> : null}
            </>
          )
        }
      />
      <ZcToast message={toastMsg} />
    </div>
  );
};

export default ZcV6ResourceScreen;
