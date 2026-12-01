import React from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import './superadmin-design-d.css';
import { SuperAdminConsole } from './SuperAdminConsole';
import type { ChangeRow, GovernanceSource, MembershipRow, PolicyRow } from './SuperAdminConsole';

/**
 * APERÇU DESIGN (hors production) — banc de présentation de la console interne
 * « Session OS » : mêmes composants que l'application réelle, alimentés par des
 * données FICTIVES explicitement étiquetées à l'écran. Aucun appel réseau.
 * L'écran de production, lui, lit /api/admin/governance/* via liveGovernanceSource.
 */

const memberships: MembershipRow[] = [
  { id: 'mem-01', employee_id: 'emp-104', system_key: 'zayrovi.management', status: 'ACTIVE', scope: 'all', granted_at: '2026-11-02T09:14:00Z', updated_at: '2026-11-20T10:02:00Z', employee_code: 'ZAY-104', full_name: 'Nizar Belhadj' },
  { id: 'mem-02', employee_id: 'emp-118', system_key: 'zayrovi.console', status: 'ACTIVE', scope: 'governance:read', granted_at: '2026-11-06T14:40:00Z', updated_at: '2026-11-22T08:55:00Z', employee_code: 'ZAY-118', full_name: 'Amira Chaabane' },
  { id: 'mem-03', employee_id: 'emp-121', system_key: 'qatafo.mobile', status: 'PENDING', scope: 'orders:write', granted_at: '2026-11-23T11:20:00Z', updated_at: '2026-11-23T11:20:00Z', employee_code: 'ZAY-121', full_name: 'Yassine Mbarek' },
  { id: 'mem-04', employee_id: 'emp-097', system_key: 'erp.core', status: 'ACTIVE', scope: 'all', granted_at: '2026-10-11T16:05:00Z', updated_at: '2026-11-15T09:47:00Z', employee_code: 'ZAY-097', full_name: 'Salma Gharbi' },
  { id: 'mem-05', employee_id: 'emp-133', system_key: 'zayrovi.management', status: 'SUSPENDED', scope: 'catalog:write', granted_at: '2026-09-28T08:30:00Z', updated_at: '2026-11-18T17:12:00Z', employee_code: 'ZAY-133', full_name: 'Karim Dridi' },
  { id: 'mem-06', employee_id: 'emp-142', system_key: 'qatafo.mobile', status: 'REVOKED', scope: 'orders:write', granted_at: '2026-10-02T13:00:00Z', updated_at: '2026-11-05T12:41:00Z', employee_code: 'ZAY-142', full_name: 'Rania Toumi' },
];

const changes: ChangeRow[] = [
  { id: 'chg-41', kind: 'MEMBERSHIP_GRANT', status: 'APPLIED', proposed_by: 'owner@zayrovi.com', proposed_at: '2026-11-24T09:03:00Z', proposal_reason: 'Activation du compte analyste pour la revue hebdomadaire.', approved_by: 'owner@zayrovi.com', applied_at: '2026-11-24T09:31:00Z', receipt: 'rcp-8841' },
  { id: 'chg-40', kind: 'POLICY_CHANGE', status: 'APPROVED', proposed_by: 'a.chaabane@zayrovi.com', proposed_at: '2026-11-23T15:22:00Z', proposal_reason: 'Relever le quota d’approbations à 2 pour les révocations.', approved_by: 'owner@zayrovi.com', approved_at: '2026-11-23T18:05:00Z' },
  { id: 'chg-39', kind: 'MEMBERSHIP_REVOKE', status: 'PROPOSED', proposed_by: 'a.chaabane@zayrovi.com', proposed_at: '2026-11-25T08:47:00Z', proposal_reason: 'Accès catalog:write suspendu après départ de l’opérateur.' },
  { id: 'chg-38', kind: 'MEMBERSHIP_GRANT', status: 'REJECTED', proposed_by: 'k.dridi@zayrovi.com', proposed_at: '2026-11-21T10:15:00Z', proposal_reason: 'Demande d’accès orders:write hors périmètre du rôle.', approved_by: 'owner@zayrovi.com', approved_at: '2026-11-21T12:30:00Z' },
  { id: 'chg-37', kind: 'POLICY_CHANGE', status: 'EXPIRED', proposed_by: 's.gharbi@zayrovi.com', proposed_at: '2026-11-12T09:00:00Z', proposal_reason: 'Ajustement de la durée de vie des propositions (72 h).' },
  { id: 'chg-36', kind: 'MEMBERSHIP_REVOKE', status: 'APPLIED', proposed_by: 'owner@zayrovi.com', proposed_at: '2026-11-05T11:11:00Z', proposal_reason: 'Révocation planifiée à la clôture du contrat.', approved_by: 'owner@zayrovi.com', applied_at: '2026-11-05T14:02:00Z', receipt: 'rcp-8723' },
];

const policies: PolicyRow[] = [
  { key: 'governance.quorum.approvals', value: '2', updated_by: 'SEED', updated_at: '2026-10-01T00:00:00Z' },
  { key: 'governance.change.ttl.hours', value: '72', updated_by: 'owner@zayrovi.com', updated_at: '2026-11-10T09:26:00Z' },
  { key: 'memberships.autoexpire.days', value: '30', updated_by: 'SEED', updated_at: '2026-10-01T00:00:00Z' },
  { key: 'audit.retention.days', value: '365', updated_by: 'SEED', updated_at: '2026-10-01T00:00:00Z' },
];

const fixtureSource: GovernanceSource = {
  memberships: async () => memberships,
  changes: async () => changes,
  policies: async () => policies,
};

const DesignPreview: React.FC = () => (
  <div className="sa-wall sa-wall--console">
    <div className="sa-scrim" aria-hidden="true" />
    <div className="sa-beam" aria-hidden="true" />
    <div className="sc-preview-ribbon" role="note">Aperçu design — données fictives</div>
    <SuperAdminConsole identity="Propriétaire ZAYROVI" systemUp={true} onLogout={() => {}} source={fixtureSource} />
  </div>
);

createRoot(document.getElementById('root') as HTMLElement).render(<DesignPreview />);
