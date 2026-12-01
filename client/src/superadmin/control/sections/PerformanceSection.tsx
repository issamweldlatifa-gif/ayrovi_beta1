import React, { useCallback, useEffect, useState } from 'react';
import { consoleApi, consoleList } from '../api';
import { Badge, Card, money, EmptyRow, ErrorBox } from '../ui';

/**
 * PERFORMANCES — Phase 3 (directive propriétaire 01/12) : lecture exécutive.
 * KPI financiers du mois en cours (rapport finance réel), six derniers mois
 * en barres (revenus vs dépenses — CSS pur, aucune bibliothèque), et la file
 * des paiements en attente de vérification (lecture seule : la décision se
 * prend dans Workspaces, le propriétaire surveille ici).
 */

type OrderRow = { id: string; order_number?: string; recipient_name?: string; total_tnd?: number; status?: string; created_at?: string };

const PerformanceSection: React.FC = () => {
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<OrderRow[] | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const today = new Date();
      const from = `${today.toISOString().slice(0, 7)}-01`;
      const to = today.toISOString().slice(0, 10);
      setReport(await consoleApi<any>(`/reports/finance?from=${from}&to=${to}`));
    } catch (reason: any) { setError(reason?.message || 'Rapport indisponible.'); }
    try { setPending((await consoleList<OrderRow>('/orders?page=1&pageSize=8&status=AWAITING_PAYMENT_VERIFICATION')).rows); }
    catch { setPending(null); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const monthly = Array.isArray(report?.monthly) ? report.monthly : [];
  const peak = Math.max(1, ...monthly.flatMap((row: any) => [Number(row.income ?? 0), Number(row.expenses ?? 0)]));

  return (
    <div className="sa-section">
      <div className="sa-grid sa-grid--4">
        {[
          ['Encaissé (mois)', report ? money(report.income) : '—'],
          ['Dépenses (mois)', report ? money(report.expenses) : '—'],
          ['Résultat', report ? money(report.profit) : '—'],
          ['À vérifier', report ? `${Number(report.pendingDeposits?.count ?? 0).toLocaleString('fr-FR')} · ${money(report.pendingDeposits?.total ?? 0)}` : '—'],
        ].map(([label, value]) => (
          <div className="sa-kpi" key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {error && <ErrorBox message={error} />}

      <Card title="Six derniers mois — revenus vs dépenses">
        {!error && monthly.length === 0 && <EmptyRow>Chargement du graphique…</EmptyRow>}
        {monthly.length > 0 && (
          <div className="sa-chart" role="img" aria-label="Revenus et dépenses des six derniers mois">
            {monthly.map((row: any) => (
              <div className="sa-chart-col" key={row.month}>
                <div className="sa-chart-bars">
                  <span className="sa-bar sa-bar--income" style={{ height: `${Math.max(2, (Number(row.income ?? 0) / peak) * 100)}%` }} title={`Revenus ${money(row.income)}`} />
                  <span className="sa-bar sa-bar--expenses" style={{ height: `${Math.max(2, (Number(row.expenses ?? 0) / peak) * 100)}%` }} title={`Dépenses ${money(row.expenses)}`} />
                </div>
                <span className="sa-chart-month">{row.month.slice(5)}/{row.month.slice(2, 4)}</span>
              </div>
            ))}
          </div>
        )}
        <footer className="sa-legend">
          <span><i className="sa-legend-swatch sa-legend-swatch--income" />Revenus encaissés</span>
          <span><i className="sa-legend-swatch sa-legend-swatch--expenses" />Dépenses</span>
        </footer>
      </Card>

      <Card title="Paiements en attente de vérification" aside={<Badge tone="warn">lecture seule</Badge>}>
        {pending === null && !error && <EmptyRow>Chargement de la file…</EmptyRow>}
        {pending?.length === 0 && <EmptyRow>Aucun paiement en attente.</EmptyRow>}
        {pending && pending.length > 0 && (
          <table className="sa-table">
            <thead><tr><th>Commande</th><th>Destinataire</th><th>Montant</th><th>Reçue le</th></tr></thead>
            <tbody>
              {pending.map((row) => (
                <tr key={row.id}>
                  <td className="sa-mono">{row.order_number || row.id}</td>
                  <td>{row.recipient_name || '—'}</td>
                  <td>{money(row.total_tnd)}</td>
                  <td>{row.created_at ? new Date(row.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="sa-note">La vérification des paiements se décide dans « Zayrovi Workspaces » — cette file est ici pour la surveillance, sans écriture.</p>
      </Card>
    </div>
  );
};

export default PerformanceSection;
