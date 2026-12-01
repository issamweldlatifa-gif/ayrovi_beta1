import React, { useCallback, useEffect, useState } from 'react';
import { consoleApi, consoleList } from '../api';
import { Badge, Card, dateTime, money, StateLine } from '../ui';

/**
 * ÉTAT DU SERVICE — Phase 1 (directive propriétaire 01/12) : l'état réel du
 * service (/api/ready), les compteurs du jour et la base vivante. Toutes les
 * valeurs proviennent du service live, à la minute — aucun cache mensonger :
 * en cas d'indisponibilité, chaque carte l'affiche clairement.
 */

type ReadyPayload = { status?: string; database?: string; version?: string; commit?: string };

const Counters: React.FC = () => {
  const [state, setState] = useState<{ orders: number | null; customers: number | null; products: number | null; accounts: number | null }>({
    orders: null, customers: null, products: null, accounts: null,
  });
  const [failed, setFailed] = useState(false);
  const [stamp, setStamp] = useState('');

  const load = useCallback(async () => {
    setFailed(false);
    const read = async (run: () => Promise<number | null>): Promise<number | null> => {
      try { return await run(); } catch { return null; }
    };
    const [orders, customers, products, accounts] = await Promise.all([
      read(async () => (await consoleList('/orders?page=1&pageSize=1&days=1')).total),
      read(async () => (await consoleList('/customers?page=1&pageSize=1')).total),
      read(async () => (await consoleList('/products?page=1&pageSize=1')).total),
      read(async () => {
        const rows = await consoleApi<Array<{ active: number }>>('/users');
        return rows.filter((row) => Number(row.active) === 1).length;
      }),
    ]);
    const anyReachable = [orders, customers, products, accounts].some((value) => value !== null);
    setFailed(!anyReachable);
    setState({ orders, customers, products, accounts });
    setStamp(new Date().toLocaleTimeString('fr-FR'));
  }, []);

  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 60_000); return () => window.clearInterval(timer); }, [load]);

  const cells: Array<[string, number | null]> = [
    ['Commandes (24 h)', state.orders],
    ['Clients', state.customers],
    ['Produits', state.products],
    ['Comptes actifs', state.accounts],
  ];
  return (
    <Card title="Base vivante" aside={<span className="sa-stamp">{stamp ? `à ${stamp}` : ''}</span>}>
      {failed
        ? <div className="sa-unreachable">Service indisponible — compteurs inconnus (aucune valeur figée n'est affichée).</div>
        : (
          <div className="sa-counters">
            {cells.map(([label, value]) => (
              <div className="sa-counter" key={label}>
                <strong>{value === null ? '…' : value.toLocaleString('fr-FR')}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}
    </Card>
  );
};

const StateSection: React.FC = () => {
  const [ready, setReady] = useState<{ up: boolean | null; payload: ReadyPayload | null; at: string }>({ up: null, payload: null, at: '' });
  const [finance, setFinance] = useState<{ income: number; orders: number; pending: number; pendingTotal: number } | null>(null);

  const load = useCallback(async () => {
    setReady((current) => ({ ...current, up: null }));
    try {
      const response = await fetch('/api/ready', { credentials: 'omit' });
      const payload = await response.json().catch(() => ({}));
      setReady({ up: response.ok && payload?.status === 'ready', payload, at: new Date().toLocaleTimeString('fr-FR') });
    } catch {
      setReady({ up: false, payload: null, at: new Date().toLocaleTimeString('fr-FR') });
    }
    try {
      const today = new Date().toISOString().slice(0, 10);
      const data = await consoleApi<any>(`/reports/finance?from=${today}&to=${today}`);
      setFinance({ income: Number(data?.income ?? 0), orders: Number(data?.confirmedOrders?.count ?? 0), pending: Number(data?.pendingDeposits?.count ?? 0), pendingTotal: Number(data?.pendingDeposits?.total ?? 0) });
    } catch {
      setFinance(null);
    }
  }, []);

  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 60_000); return () => window.clearInterval(timer); }, [load]);

  return (
    <div className="sa-section">
      <div className="sa-grid sa-grid--2">
        <Card title="Service" aside={<StateLine up={ready.up} />}>
          <dl className="sa-kv">
            <div><dt>Statut</dt><dd>{ready.up === null ? '…' : ready.up ? 'Opérationnel' : 'Indisponible'}</dd></div>
            <div><dt>Base de données</dt><dd>{ready.payload?.database ?? (ready.up === false ? '—' : '…')}</dd></div>
            <div><dt>Version</dt><dd>{ready.payload?.version ?? '—'}</dd></div>
            <div><dt>Version déployée</dt><dd className="sa-mono">{ready.payload?.commit ? String(ready.payload.commit).slice(0, 12) : '—'}</dd></div>
            <div><dt>Dernière vérification</dt><dd>{ready.at || '…'}</dd></div>
          </dl>
        </Card>
        <Card title="Aujourd'hui">
          {finance
            ? (
              <dl className="sa-kv">
                <div><dt>Encaissé (payé)</dt><dd>{money(finance.income)}</dd></div>
                <div><dt>Commandes confirmées</dt><dd>{finance.orders.toLocaleString('fr-FR')}</dd></div>
                <div><dt>Paiements à vérifier</dt><dd>{finance.pending.toLocaleString('fr-FR')} · {money(finance.pendingTotal)}</dd></div>
              </dl>
            )
            : <div className="sa-unreachable">Rapport financier indisponible — aucune valeur figée n'est affichée.</div>}
        </Card>
      </div>
      <Counters />
    </div>
  );
};

export default StateSection;
