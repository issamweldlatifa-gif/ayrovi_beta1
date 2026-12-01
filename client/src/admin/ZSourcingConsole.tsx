import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Clipboard, ExternalLink, ScanSearch, Trash2 } from '../components/QatafoIcons';
import { Button, DataTable, Field, PageHeader, Select } from './components';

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

export const ZSourcingConsolePage: React.FC = () => {
  const [tab, setTab] = useState<'search' | 'image' | 'compare' | 'operations'>('search');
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

  // D + E : sélection de travail, comparaison et journal — en SESSION.
  const [detail, setDetail] = useState<ZsourcingDetail | null>(null);
  const [detailBusy, setDetailBusy] = useState('');
  const [selection, setSelection] = useState<ZsourcingProduct[]>([]);
  const [log, setLog] = useState<OperationLog[]>([]);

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
      </div>

      {notice ? <p className="admin-block-small"><CheckCircle2 size={15} /> {notice}</p> : null}
      {error ? <p className="admin-block-small" style={{ color: 'var(--admin-danger, #b42318)' }}><AlertCircle size={15} /> {error}</p> : null}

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

      {tab === 'operations' ? (
        <section className="admin-card">
          <h3>Journal de la session — ce qui a réellement été appelé</h3>
          {log.length ? (
            <DataTable<OperationLog>
              rows={log}
              rowKey={(row: OperationLog) => row.id}
              emptyText=""
              columns={[
                { key: 'at', label: 'À', render: (row: OperationLog) => new Date(row.at).toLocaleTimeString('fr-FR') },
                { key: 'kind', label: 'Type', render: (row: OperationLog) => (row.kind === 'search' ? 'Mots-clés' : row.kind === 'image' ? 'Image' : 'Détail') },
                { key: 'label', label: 'Objet', render: (row: OperationLog) => fmt(row.label).slice(0, 60) },
                {
                  key: 'result', label: 'Résultat', render: (row: OperationLog) => (row.ok
                    ? <><CheckCircle2 size={14} /> {row.durationMs != null ? `${row.durationMs} ms` : ''}{row.total != null ? ` · ${row.total} offre(s)` : ''}{row.endpointCalled ? ` · ${row.endpointCalled}` : ''}</>
                    : <><AlertCircle size={14} /> {row.code || 'échec'}</>),
                },
              ]}
            />
          ) : (
            <p className="admin-block-small">Aucune opération dans cette session — le journal ne montre que des appels réels, jamais un historique reconstruit.</p>
          )}
          <p className="admin-block-small">Qualité et surveillance : chaque ligne porte la durée mesurée et l'endpoint réellement appelé. Les erreurs portent le code du serveur (ZS_NEXSCOPE_NOT_CONFIGURED, ZS_QUERY_TOO_LONG, ZS_IMAGE_FORMAT_UNSUPPORTED…). Un journal persistant côté serveur exigerait une table nouvelle — décision du propriétaire en attente, conformément à la commande de design §15.</p>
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
