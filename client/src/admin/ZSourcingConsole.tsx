import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Clipboard, ExternalLink, ScanSearch, Trash2 } from '../components/QatafoIcons';
import { Button, DataTable, Field, PageHeader, Select } from './components';
import { adminApi } from './api';

/**
 * Z SOURCING — CONSOLE D'EXPLOITATION (ZWS-01 / WS09 Discovery & Sourcing).
 *
 * Limites architecturales (commande du propriétaire, 28/11 + ZWS-01) :
 *  • Le MOTEUR reste dans src/zsourcing (Nexscope) — cette console n'y touche
 *    pas : aucun scoring, aucune traduction, aucun MOQ recalculé ici.
 *  • Elle consomme UNIQUEMENT les endpoints existants : POST /api/zsourcing/search,
 *    /image, /item — le routeur est rate-limité (30 / 10 min par identité).
 *  • « ≈ TND » est le taux brut de pricing_config (fx.tndPerCny) : outil de
 *    lecture pour l'acheteur, JAMAIS un prix — la marge commerciale reste dans
 *    le moteur calculatePrice.
 *  • Aucun stockage nouveau : le journal des opérations et la sélection de
 *    travail vivent dans la SESSION (état React). Un historique serveur
 *    nécessiterait une table — décision du propriétaire en attente (commande
 *    de design §15 : pas de schéma sans approbation séparée). Rien n'est
 *    inventé : ce qui n'est pas enregistré n'est pas affiché.
 */

type ZsourcingProduct = {
  offerId: string;
  /** DataTable exige { id? } — l'identifiant métier reste offerId. */
  id?: string;
  title?: string;
  productUrl?: string;
  priceCny?: number | null;
  quantityBegin?: number | null;
  moq?: string | number | null;
  salesOrderCount?: number | null;
  monthlySold?: string | null;
  repurchaseRate?: string | null;
  tradeScore?: string | null;
  levelName?: string | null;
  supplier?: string | null;
  deliveryTime?: string | null;
  unit?: string | null;
  consignPrice?: number | null;
  sourceType?: string | null;
  shopUrl?: string | null;
};

type ZsourcingSearchResult = {
  products: ZsourcingProduct[];
  pageInfo: { pageIndex: number; pageSize: number; hasMore: boolean | null };
  endpointCalled: string;
  durationMs: number;
  total?: number | null;
  zhQueryUsed?: string;
  fx?: { tndPerCny: number | null; source: string; fetchedAt: string | null };
};

type ZsourcingTier = { min: number; max: number | null; price: number | null; id?: string };

type ZsourcingDetail = {
  offerId?: string;
  title?: string;
  productUrl?: string;
  images?: string[];
  priceCny?: number | null;
  moq?: string | number | null;
  unit?: string | null;
  tiers?: ZsourcingTier[];
  supplier?: { name?: string | null; location?: string | null; rating?: string | null };
  specs?: Array<{ name: string; value: string }>;
  variants?: Array<{ name: string; options: Array<{ label: string; image?: string | null; price?: number | null }> }>;
  fx?: { tndPerCny: number | null; source: string };
};

type ServerSummary = { hours: number; total: number; ok: number; errors: number; avgDurationMs: number | null; lastErrorCode: string | null; lastErrorAt: string | null };
type ServerRow = { id: string; kind: string; status: string; error_code?: string | null; query_text?: string | null; zh_query?: string | null; result_total?: number | null; result_count?: number | null; duration_ms?: number | null; endpoint_called?: string | null; provider?: string | null; requested_by_name?: string | null; created_at: string; filters?: Record<string, unknown> | null };

type OperationLog = {
  id: string;
  at: string;
  kind: 'search' | 'image' | 'detail';
  label: string;
  ok: boolean;
  code?: string;
  durationMs?: number;
  total?: number | null;
  endpointCalled?: string;
};

/* ───── couche d'appel — les seules entrées : les trois POST du routeur ───── */

async function zsourcingPost<T>(path: '/search' | '/item', body: unknown, csrf: string): Promise<T> {
  const response = await fetch(`/api/zsourcing${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(csrf ? { 'x-csrf-token': csrf } : {}) },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.success !== true) {
    throw Object.assign(new Error(String(payload?.error || `Erreur HTTP ${response.status}`)), { code: payload?.code });
  }
  return payload.data as T;
}

async function zsourcingImage(file: File, csrf: string): Promise<ZsourcingSearchResult> {
  const form = new FormData();
  form.append('image', file);
  const response = await fetch('/api/zsourcing/image', {
    method: 'POST',
    headers: csrf ? { 'x-csrf-token': csrf } : undefined,
    credentials: 'same-origin',
    body: form,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.success !== true) {
    throw Object.assign(new Error(String(payload?.error || `Erreur HTTP ${response.status}`)), { code: payload?.code });
  }
  return payload.data as ZsourcingSearchResult;
}

/* ───── briques locales ───── */

const fmt = (value: unknown) => (value === null || value === undefined || value === '' ? '—' : String(value));
const num = (value: unknown) => (value === null || value === undefined || Number.isNaN(Number(value)) ? null : Number(value));

const CnyTnd: React.FC<{ cny: unknown; fx: number | null }> = ({ cny, fx }) => {
  const price = num(cny);
  if (price === null) return <>—</>;
  return (
    <>
      {price.toLocaleString('fr-FR')} CNY
      {fx ? <span className="admin-block-small"> ≈ {(price * fx).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} TND</span> : null}
    </>
  );
};

/* ───── la console ───── */


interface SourcingOrderLineRow {
  offerId: string;
  title: string;
  productUrl: string | null;
  imageUrl: string | null;
  variantImage: string | null;
  variantLabel: string;
  skuId: string | null;
  color: string | null;
  size: string | null;
  quantity: number;
  moq: number | null;
  unitPriceCny: number | null;
  lineTotalCny: number | null;
  supplier: string | null;
}

interface SourcingOrderRow {
  orderId: string;
  requestId: string;
  status: string;
  buyerId: string;
  buyerLabel: string | null;
  buyerEmail: string | null;
  buyerPhone: string | null;
  note: string | null;
  lines: SourcingOrderLineRow[];
  itemsCount: number;
  totalCny: number | null;
  fxTndPerCny: number | null;
  totalTnd: number | null;
  createdAt: string;
}

export const ZSourcingConsolePage: React.FC = () => {
  const [tab, setTab] = useState<'search' | 'image' | 'compare' | 'operations' | 'orders'>('search');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Recherche par mots-clés — les filtres documentés du routeur, rien de plus.
  const [query, setQuery] = useState('');
  const [zhQuery, setZhQuery] = useState('');
  const [priceStartCny, setPriceStartCny] = useState('');
  const [priceEndCny, setPriceEndCny] = useState('');
  const [moqStart, setMoqStart] = useState('');
  const [moqEnd, setMoqEnd] = useState('');
  const [saleCountMin, setSaleCountMin] = useState('');
  const [sortField, setSortField] = useState('');
  const [pageIndex, setPageIndex] = useState(1);
  const [result, setResult] = useState<ZsourcingSearchResult | null>(null);

  // Recherche par image.
  const [imageFile, setImageFile] = useState<File | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  // D + E : sélection de travail et journal — le journal DURABLE vit dans la
  // table zsourcing_operations (قرار المالك المعلّق رقم 1، منفَّذ) ; le journal
  // de session reste le repli honnête si la lecture serveur échoue.
  const [detail, setDetail] = useState<ZsourcingDetail | null>(null);
  const [detailBusy, setDetailBusy] = useState('');
  const [selection, setSelection] = useState<ZsourcingProduct[]>([]);
  const [log, setLog] = useState<OperationLog[]>([]);
  const [serverRows, setServerRows] = useState<ServerRow[] | null>(null);
  const [serverSummary, setServerSummary] = useState<ServerSummary | null>(null);
  const [serverError, setServerError] = useState('');

  /* طلبات الحريف (أمر المالك 05/12 — تكامل السلة والـ CRM): تُحمَّل عند فتح التبويب. */
  const [ordersRows, setOrdersRows] = useState<SourcingOrderRow[] | null>(null);
  const [ordersError, setOrdersError] = useState('');
  const [ordersOpen, setOrdersOpen] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setOrdersError('');
    try {
      const data = await adminApi<{ rows: SourcingOrderRow[] }>('/zsourcing/orders?limit=100');
      setOrdersRows(data.rows);
    } catch (reason: any) {
      setOrdersError(reason?.message || 'Demandes indisponibles.');
    }
  }, []);

  useEffect(() => {
    if (tab === 'orders') void loadOrders();
  }, [tab, loadOrders]);

  const loadServerLog = useCallback(async () => {
    setServerError('');
    try {
      const data = await adminApi<{ summary: ServerSummary; rows: ServerRow[] }>('/zsourcing/operations?limit=50');
      setServerSummary(data.summary);
      setServerRows(data.rows);
    } catch (reason: any) {
      setServerError(reason?.message || 'Journal serveur indisponible — le journal de session est affiché ci-dessous.');
    }
  }, []);

  useEffect(() => {
    if (tab === 'operations') void loadServerLog();
  }, [tab, loadServerLog]);

  const csrf = useMemo(() => sessionStorage.getItem('zayrovi_admin_csrf') || '', []);

  const record = useCallback((entry: Omit<OperationLog, 'id' | 'at'>) => {
    setLog((current) => [{ ...entry, id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString() }, ...current].slice(0, 60));
  }, []);

  const runSearch = async (page: number) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await zsourcingPost<ZsourcingSearchResult>('/search', {
        query: query.trim() || undefined,
        zhQuery: zhQuery.trim() || undefined,
        pageIndex: page,
        pageSize: 20,
        ...(priceStartCny ? { priceStartCny: Number(priceStartCny) } : {}),
        ...(priceEndCny ? { priceEndCny: Number(priceEndCny) } : {}),
        ...(moqStart ? { moqStart: Number(moqStart) } : {}),
        ...(moqEnd ? { moqEnd: Number(moqEnd) } : {}),
        ...(saleCountMin ? { saleCountMin: Number(saleCountMin) } : {}),
        ...(sortField ? { sortField } : {}),
      }, csrf);
      setResult(data);
      setPageIndex(page);
      setNotice(data.products.length ? `${data.products.length} offre(s) reçue(s)${data.total != null ? ` sur ${data.total.toLocaleString('fr-FR')}` : ''} — ${data.durationMs} ms via ${data.endpointCalled}.` : 'Aucun résultat documenté par le fournisseur pour ce filtre.');
      record({ kind: 'search', label: query.trim() || zhQuery.trim(), ok: true, durationMs: data.durationMs, total: data.total ?? data.products.length, endpointCalled: data.endpointCalled });
      setTab('search');
    } catch (reason: any) {
      setError(reason?.message || 'Recherche refusée.');
      record({ kind: 'search', label: query.trim() || zhQuery.trim(), ok: false, code: reason?.code });
    } finally {
      setBusy(false);
    }
  };

  const runImageSearch = async () => {
    if (!imageFile) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await zsourcingImage(imageFile, csrf);
      setResult(data);
      setPageIndex(1);
      setNotice(`Recherche par image : ${data.products.length} offre(s) — ${data.durationMs} ms.`);
      record({ kind: 'image', label: imageFile.name, ok: true, durationMs: data.durationMs, total: data.total ?? data.products.length, endpointCalled: data.endpointCalled });
      setTab('search');
    } catch (reason: any) {
      setError(reason?.message || 'Recherche par image refusée.');
      record({ kind: 'image', label: imageFile?.name || 'image', ok: false, code: reason?.code });
    } finally {
      setBusy(false);
    }
  };

  const openDetail = async (product: ZsourcingProduct) => {
    setDetailBusy(product.offerId);
    setError('');
    try {
      const data = await zsourcingPost<ZsourcingDetail>('/item', { offerId: product.offerId }, csrf);
      setDetail(data);
      record({ kind: 'detail', label: data.title || product.offerId, ok: true, endpointCalled: 'product_detail' });
    } catch (reason: any) {
      setError(reason?.message || 'Détail indisponible.');
      record({ kind: 'detail', label: product.offerId, ok: false, code: reason?.code });
    } finally {
      setDetailBusy('');
    }
  };

  const toggleSelection = (product: ZsourcingProduct) => {
    setSelection((current) => {
      const exists = current.find((row) => row.offerId === product.offerId);
      if (exists) return current.filter((row) => row.offerId !== product.offerId);
      return [...current, product].slice(0, 6);
    });
  };

  const fx = result?.fx?.tndPerCny ?? null;
  const products = result?.products ?? [];
  const pageInfo = result?.pageInfo;

  return (
    <div className="admin-page">
      <PageHeader
        title="Z Sourcing — console"
        description="Recherche produits et fournisseurs (1688 via Nexscope), MOQ et paliers — le moteur vit dans src/zsourcing, cette console n'y touche pas."
      />

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <Button variant={tab === 'search' ? 'primary' : 'secondary'} onClick={() => setTab('search')}>Recherche par mots</Button>
        <Button variant={tab === 'image' ? 'primary' : 'secondary'} onClick={() => setTab('image')}>Recherche par image</Button>
        <Button variant={tab === 'compare' ? 'primary' : 'secondary'} onClick={() => setTab('compare')}><Clipboard size={15} /> Comparaison ({selection.length})</Button>
        <Button variant={tab === 'operations' ? 'primary' : 'secondary'} onClick={() => setTab('operations')}>Journal de session</Button>
        <Button variant={tab === 'orders' ? 'primary' : 'secondary'} onClick={() => setTab('orders')}>Demandes clients (CRM)</Button>
      </div>

      {notice ? <p className="admin-block-small"><CheckCircle2 size={15} /> {notice}</p> : null}
      {error ? <p className="admin-error"><AlertCircle size={15} /> {error}</p> : null}

      {tab === 'search' ? (
        <>
          <section className="admin-card">
            <h3>Recherche par mots-clés — filtres documentés du fournisseur</h3>
            <div className="admin-form-grid">
              <Field label="Mots-clés"><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ex. tapis de yoga" /></Field>
              <Field label="Mots-clés chinois (zh)" hint="Optionnel, ≤50 caractères — passée telle quelle, aucune traduction automatique (décision 28/11)."><input value={zhQuery} onChange={(e) => setZhQuery(e.target.value)} placeholder="瑜伽垫" /></Field>
              <Field label="Prix CNY min"><input inputMode="numeric" value={priceStartCny} onChange={(e) => setPriceStartCny(e.target.value)} /></Field>
              <Field label="Prix CNY max"><input inputMode="numeric" value={priceEndCny} onChange={(e) => setPriceEndCny(e.target.value)} /></Field>
              <Field label="MOQ min"><input inputMode="numeric" value={moqStart} onChange={(e) => setMoqStart(e.target.value)} /></Field>
              <Field label="MOQ max"><input inputMode="numeric" value={moqEnd} onChange={(e) => setMoqEnd(e.target.value)} /></Field>
              <Field label="Ventes min"><input inputMode="numeric" value={saleCountMin} onChange={(e) => setSaleCountMin(e.target.value)} /></Field>
              <Field label="Tri">
                <Select
                  aria-label="Tri"
                  value={sortField}
                  onChange={(e) => setSortField(e.target.value)}
                  options={[{ value: '', label: 'Par défaut (fournisseur)' }, { value: 'price', label: 'Prix' }, { value: 'sales', label: 'Ventes' }]}
                />
              </Field>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <Button busy={busy} disabled={!query.trim() && !zhQuery.trim()} onClick={() => void runSearch(1)}><ScanSearch size={15} /> Rechercher</Button>
              {pageInfo && pageInfo.pageIndex > 1 ? <Button variant="secondary" busy={busy} onClick={() => void runSearch(pageInfo.pageIndex - 1)}>Page précédente</Button> : null}
              {pageInfo?.hasMore ? <Button variant="secondary" busy={busy} onClick={() => void runSearch(pageInfo.pageIndex + 1)}>Page suivante</Button> : null}
            </div>
            <p className="admin-block-small">Limite du routeur : 30 recherches / 10 min par identité. Le tri suit le fournisseur — aucun réordonnancement local caché.</p>
          </section>

          {products.length ? (
            <section className="admin-card" style={{ marginTop: 14 }}>
              <h3>Résultats — {result?.total != null ? `${result.total.toLocaleString('fr-FR')} au total (documenté)` : `${products.length} sur cette page`}</h3>
              <DataTable<ZsourcingProduct>
                rows={products}
                rowKey={(row: ZsourcingProduct) => row.offerId}
                emptyText="Aucune offre sur cette page — rien n'est inventé pour remplir l'écran."
                columns={[
                  {
                    key: 'offer', label: 'Offre', render: (row: ZsourcingProduct) => (
                      <>
                        <strong>{fmt(row.title).slice(0, 90)}</strong>
                        <span className="admin-block-small">{row.offerId}{row.sourceType ? ` · ${row.sourceType}` : ''}</span>
                      </>
                    ),
                  },
                  {
                    key: 'supplier', label: 'Fournisseur', render: (row: ZsourcingProduct) => (
                      <>{fmt(row.supplier)}<span className="admin-block-small">{fmt(row.deliveryTime)}</span></>
                    ),
                  },
                  { key: 'moq', label: 'MOQ', render: (row: ZsourcingProduct) => fmt(row.quantityBegin ?? row.moq) },
                  { key: 'price', label: 'Prix', render: (row: ZsourcingProduct) => <CnyTnd cny={row.priceCny} fx={fx} /> },
                  { key: 'sales', label: 'Sales', render: (row: ZsourcingProduct) => fmt(row.salesOrderCount ?? row.monthlySold) },
                  { key: 'level', label: 'Niveau', render: (row: ZsourcingProduct) => fmt(row.levelName ?? row.tradeScore) },
                  {
                    key: 'actions', label: 'Actions', render: (row: ZsourcingProduct) => (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <Button variant="secondary" busy={detailBusy === row.offerId} onClick={() => void openDetail(row)}>Détail</Button>
                        {selection.find((item) => item.offerId === row.offerId)
                          ? <Button variant="ghost" onClick={() => toggleSelection(row)}><Trash2 size={14} /> Retirer</Button>
                          : <Button variant="ghost" onClick={() => toggleSelection(row)}><Clipboard size={14} /> Comparer</Button>}
                        {row.productUrl ? <a className="admin-button admin-button--ghost" href={row.productUrl} target="_blank" rel="noreferrer noopener"><ExternalLink size={14} /> Source</a> : null}
                      </div>
                    ),
                  },
                ]}
              />
              {result?.fx ? <p className="admin-block-small">Taux de lecture : 1 CNY ≈ {fx ?? '—'} TND — source {result.fx.source}{result.fx.fetchedAt ? `, relevé ${new Date(result.fx.fetchedAt).toLocaleString('fr-FR')}` : ''}. Lecture brute sans marge : ce n'est PAS un prix de vente.</p> : null}
            </section>
          ) : result ? (
            <section className="admin-card" style={{ marginTop: 14 }}><p className="admin-block-small">Aucune offre sur cette page — rien n'est inventé pour remplir l'écran.</p></section>
          ) : null}
        </>
      ) : null}

      {tab === 'image' ? (
        <section className="admin-card">
          <h3>Recherche par image — PNG / JPG / JPEG (le fournisseur refuse WEBP/GIF)</h3>
          <input ref={imageInput} type="file" accept="image/png,image/jpeg" style={{ display: 'none' }} onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => imageInput.current?.click()}>{imageFile ? imageFile.name : 'Choisir une image…'}</Button>
            <Button busy={busy} disabled={!imageFile} onClick={() => void runImageSearch()}><ScanSearch size={15} /> Chercher par image</Button>
          </div>
          <p className="admin-block-small">Le rejet de format est local et gratuit — aucun appel fournisseur avant validation PNG/JPG. 12 recherches / 10 min.</p>
        </section>
      ) : null}

      {tab === 'compare' ? (
        <section className="admin-card">
          <h3>Comparaison des offres retenues ({selection.length}/6) — sélection de travail en session</h3>
          {selection.length ? (
            <DataTable<ZsourcingProduct>
              rows={selection}
              rowKey={(row: ZsourcingProduct) => row.offerId}
              emptyText=""
              columns={[
                { key: 'offer', label: 'Offre', render: (row: ZsourcingProduct) => <><strong>{fmt(row.title).slice(0, 70)}</strong><span className="admin-block-small">{row.offerId}</span></> },
                { key: 'supplier', label: 'Fournisseur', render: (row: ZsourcingProduct) => fmt(row.supplier) },
                { key: 'moq', label: 'MOQ', render: (row: ZsourcingProduct) => fmt(row.quantityBegin ?? row.moq) },
                { key: 'price', label: 'Prix unitaire', render: (row: ZsourcingProduct) => <CnyTnd cny={row.priceCny} fx={fx} /> },
                { key: 'sales', label: 'Sales', render: (row: ZsourcingProduct) => fmt(row.salesOrderCount ?? row.monthlySold) },
                { key: 'source', label: 'Lien source', render: (row: ZsourcingProduct) => (row.productUrl ? <a href={row.productUrl} target="_blank" rel="noreferrer noopener">Ouvrir</a> : '—') },
                { key: 'remove', label: '', render: (row: ZsourcingProduct) => <Button variant="ghost" onClick={() => toggleSelection(row)}><Trash2 size={14} /></Button> },
              ]}
            />
          ) : (
            <p className="admin-block-small">Aucune offre retenue — utilisez « Comparer » sur une ligne de résultats. L'offre garde son identifiant 1688, son lien produit et son fournisseur : la provenance ne se perd pas.</p>
          )}
          <p className="admin-block-small">Cette sélection vit dans la session du navigateur — la liste d'achat réelle naît chez Purchasing (commande fournisseur), jamais ici. Un registre persistant des présélections = table nouvelle = décision du propriétaire (en attente).</p>
        </section>
      ) : null}

{tab === 'orders' ? (
        <section className="admin-card">
          <h3>Demandes clients — Z Sourcing (config. panier → CRM, ordre du propriétaire 05/12)</h3>
          <p className="admin-block-small">
            Chaque demande arrive avec ses lignes complètes : lien 1688 original, SKU (couleur/taille d'origine) + image de
            variante, quantité par taille/couleur, prix d'origine en CNY — et le total TND calculé côté serveur au taux de
            référence stampé à la réception.
          </p>
          {ordersError ? <p className="admin-error"><AlertCircle size={15} /> {ordersError}</p> : null}
          {ordersRows?.length ? (
            ordersRows.map((row) => (
              <div key={row.orderId} style={{ border: '1px solid var(--line, #ddd)', borderRadius: 8, padding: 12, marginBottom: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <strong>{new Date(row.createdAt).toLocaleString('fr-FR')} · {row.buyerLabel || row.buyerId}</strong>
                  <span>
                    {row.itemsCount} ligne(s) · <strong>{row.totalTnd != null ? `${row.totalTnd.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DT` : '—'}</strong>
                    {row.totalCny != null ? ` (¥${row.totalCny} @ ${row.fxTndPerCny ?? '—'})` : ''}
                  </span>
                </div>
                {row.buyerEmail ? <p className="admin-block-small">{row.buyerEmail}{row.buyerPhone ? ` · ${row.buyerPhone}` : ''}{row.note ? ` · note : ${row.note}` : ''}</p> : null}
                <button
                  type="button"
                  onClick={() => setOrdersOpen((current) => (current === row.orderId ? null : row.orderId))}
                  style={{ marginTop: 6, cursor: 'pointer' }}
                >
                  {ordersOpen === row.orderId ? 'Masquer les lignes' : 'Voir les lignes d\'achat'}
                </button>
                {ordersOpen === row.orderId ? (
                  <table style={{ width: '100%', marginTop: 8, borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left' }}>Produit</th>
                        <th style={{ textAlign: 'left' }}>Variantes (SKU)</th>
                        <th style={{ textAlign: 'left' }}>Qté</th>
                        <th style={{ textAlign: 'left' }}>Prix CNY</th>
                        <th style={{ textAlign: 'left' }}>Lien 1688</th>
                      </tr>
                    </thead>
                    <tbody>
                      {row.lines.map((line, lineIndex) => (
                        <tr key={`${line.offerId}-${lineIndex}`}>
                          <td style={{ padding: '6px 4px' }}>
                            {line.variantImage ? <img src={line.variantImage} alt="" width={36} height={36} style={{ verticalAlign: 'middle', marginRight: 6, objectFit: 'cover' }} /> : null}
                            {line.title}
                          </td>
                          <td style={{ padding: '6px 4px' }}>
                            {line.variantLabel || '—'}{line.skuId ? ` · SKU ${line.skuId}` : ''}
                          </td>
                          <td style={{ padding: '6px 4px' }}>{line.quantity}{line.moq != null ? ` (MOQ ${line.moq})` : ''}</td>
                          <td style={{ padding: '6px 4px' }}>
                            {line.unitPriceCny != null ? `¥${line.unitPriceCny}` : '—'}{line.lineTotalCny != null ? ` → ¥${line.lineTotalCny}` : ''}
                          </td>
                          <td style={{ padding: '6px 4px' }}>
                            {line.productUrl ? <a href={line.productUrl} target="_blank" rel="noreferrer">Ouvrir ↗</a> : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
              </div>
            ))
          ) : !ordersError ? (
            <p className="admin-block-small">Aucune demande client reçue — la liste se remplit dès qu'un client envoie son panier depuis l'application.</p>
          ) : null}
        </section>
      ) : null}

      {tab === 'operations' ? (
        <section className="admin-card">
          <h3>Journal des opérations — registre durable (24 h et 50 dernières)</h3>
          {serverSummary ? (
            <p className="admin-block-small">
              24 h : <strong>{serverSummary.total}</strong> opération(s) — {serverSummary.ok} réussite(s), {serverSummary.errors} échec(s)
              {serverSummary.avgDurationMs != null ? `, durée moyenne ${serverSummary.avgDurationMs} ms` : ''}
              {serverSummary.lastErrorCode ? `, dernier échec ${serverSummary.lastErrorCode}` : ''}.
            </p>
          ) : null}
          {serverError ? <p className="admin-error"><AlertCircle size={15} /> {serverError}</p> : null}
          {serverRows?.length ? (
            <DataTable<ServerRow>
              rows={serverRows}
              rowKey={(row: ServerRow) => row.id}
              emptyText=""
              columns={[
                { key: 'at', label: 'À', render: (row: ServerRow) => new Date(row.created_at).toLocaleString('fr-FR') },
                { key: 'kind', label: 'Type', render: (row: ServerRow) => (row.kind === 'search' ? 'Mots-clés' : row.kind === 'image' ? 'Image' : 'Détail') },
                { key: 'label', label: 'Objet', render: (row: ServerRow) => fmt(row.query_text).slice(0, 50) },
                {
                  key: 'result', label: 'Résultat', render: (row: ServerRow) => (row.status === 'OK'
                    ? <>{row.result_count ?? 0} offre(s){row.result_total != null ? ` / ${row.result_total}` : ''}{row.duration_ms != null ? ` · ${row.duration_ms} ms` : ''}{row.endpoint_called ? ` · ${row.endpoint_called}` : ''}</>
                    : <>{row.error_code || 'échec'}</>),
                },
              ]}
            />
          ) : !serverError ? (
            <p className="admin-block-small">Aucune opération enregistrée côté serveur — la table se remplit à chaque recherche réelle, rien n'est reconstruit.</p>
          ) : null}
          {log.length ? (
            <p className="admin-block-small">Cette session : {log.length} appel(s) suivi(s) localement avant réception du registre.</p>
          ) : null}
          <p className="admin-block-small">Registre permanent (table zsourcing_operations — قرار المالك المعلّق رقم 1، منفَّذ) : chaque recherche réelle y écrit sa durée, son endpoint et son résultat — le succès et l'échec. L'attribution d'identité au requérant reste une décision de protection séparée.</p>
        </section>
      ) : null}

      {detail ? (
        <section className="admin-card" style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
            <h3>Détail de l'offre — {fmt(detail.title).slice(0, 80)}</h3>
            <Button variant="ghost" onClick={() => setDetail(null)}>Fermer</Button>
          </div>
          <div className="admin-grid-2">
            <div>
              {(detail.images ?? []).length ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  {detail.images!.slice(0, 6).map((src, index) => <img key={index} src={src} alt="" style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 10 }} />)}
                </div>
              ) : null}
              <p className="admin-block-small">MOQ : {fmt(detail.moq)} · Unité : {fmt(detail.unit)} · Prix indicatif : <CnyTnd cny={detail.priceCny} fx={detail.fx?.tndPerCny ?? fx} /></p>
              {detail.supplier?.name ? (
                <p className="admin-block-small">
                  Fournisseur : <strong>{detail.supplier.name}</strong>
                  {detail.supplier.location ? ` · ${detail.supplier.location}` : ''}{detail.supplier.rating ? ` · notation ${detail.supplier.rating}` : ''}
                </p>
              ) : null}
              {detail.productUrl ? <p><a href={detail.productUrl} target="_blank" rel="noreferrer noopener">Fiche source chez le fournisseur</a></p> : null}
            </div>
            <div>
              {(detail.tiers ?? []).length ? (
                <>
                  <h4>Paliers de prix (documentés)</h4>
                  <DataTable<ZsourcingTier>
                    rows={detail.tiers!}
                    rowKey={(_row: ZsourcingTier, index?: number) => `tier-${index}`}
                    emptyText=""
                    columns={[
                      { key: 'min', label: 'Quantité min', render: (row: ZsourcingTier) => String(row.min) },
                      { key: 'max', label: 'Quantité max', render: (row: ZsourcingTier) => (row.max === null ? '—' : String(row.max)) },
                      { key: 'price', label: 'Prix', render: (row: ZsourcingTier) => <CnyTnd cny={row.price} fx={detail.fx?.tndPerCny ?? fx} /> },
                    ]}
                  />
                </>
              ) : null}
              {(detail.variants ?? []).length ? (
                <>
                  <h4>Variantes</h4>
                  {detail.variants!.map((group) => (
                    <p key={group.name} className="admin-block-small"><strong>{group.name}</strong> : {group.options.map((option) => option.label).slice(0, 12).join(' · ')}</p>
                  ))}
                </>
              ) : null}
              {(detail.specs ?? []).length ? (
                <>
                  <h4>Spécifications</h4>
                  {detail.specs!.slice(0, 12).map((spec) => (
                    <p key={spec.name} className="admin-block-small">{spec.name} : {spec.value}</p>
                  ))}
                </>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
};

export default ZSourcingConsolePage;
