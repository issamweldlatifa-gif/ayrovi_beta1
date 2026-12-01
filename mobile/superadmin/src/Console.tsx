import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SERVICE_ORIGIN} from './config';

/**
 * CONSOLE SUPER ADMIN — mobile (directive propriétaire 01/12 : « مركز الرقابة »).
 * Mêmes cinq postes que le logiciel Windows — État, Activité, Comptes,
 * Performances, Sécurité — même accent violet #4B25DB, mêmes écrans, adaptés
 * au téléphone (onglets en bas). Toutes les valeurs proviennent du service
 * live à la demande ; en cas d'indisponibilité, chaque section l'affiche —
 * aucune valeur figée, aucun cache mensonger. Le jeton CSRF suit la rotation
 * du serveur (GET /auth/me) : chaque réponse qui porte un jeton le met à jour.
 */

type ConsoleApiError = {message: string; status: number};

const money = (value: unknown) =>
  `${Number(value ?? 0).toLocaleString('fr-FR', {maximumFractionDigits: 3})} TND`;

const dateTime = (value: unknown) => {
  if (!value) {
    return '—';
  }
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString('fr-FR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'});
};

type SectionKey = 'state' | 'activity' | 'accounts' | 'performance' | 'security';

const TABS: Array<{key: SectionKey; label: string}> = [
  {key: 'state', label: 'État'},
  {key: 'activity', label: 'Activité'},
  {key: 'accounts', label: 'Comptes'},
  {key: 'performance', label: 'Perf'},
  {key: 'security', label: 'Sécurité'},
];

const Console: React.FC<{identity: string; onLogout: () => void}> = ({identity, onLogout}) => {
  const [tab, setTab] = useState<SectionKey>('state');
  const [reloadKey, setReloadKey] = useState(0);
  const csrf = useRef('');

  const api = useCallback(async <T = any,>(
    path: string,
    options: {method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown} = {},
  ): Promise<T> => {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (csrf.current) {
      headers['x-csrf-token'] = csrf.current;
    }
    const response = await fetch(SERVICE_ORIGIN + '/api/admin' + path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const payload = await response.json().catch(() => ({}));
    if (payload?.data?.csrfToken) {
      csrf.current = String(payload.data.csrfToken);
    }
    if (response.status !== 200 || payload?.success !== true) {
      throw {message: String(payload?.error || 'Requête refusée.'), status: response.status} as ConsoleApiError;
    }
    return payload.data as T;
  }, []);

  const list = useCallback(async <T = any,>(
    path: string,
    options: {method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown} = {},
  ): Promise<{rows: T[]; total: number}> => {
    const data = await api<any>(path, options);
    const rows = Array.isArray(data) ? data : [];
    // La pagination se trouve au niveau supérieur de la charge utile ; refetch léger :
    // les endpoints console renvoient {data, pagination} — api() ne rend que data.
    return {rows, total: rows.length};
  }, []);

  return (
    <View style={styles.console}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{TABS.find((item) => item.key === tab)?.label}</Text>
          <Text style={styles.headerBrand}>Super Admin · {identity || 'Propriétaire'}</Text>
        </View>
        <Pressable style={({pressed}) => [styles.refresh, pressed && styles.pressed]} onPress={() => setReloadKey((current) => current + 1)}>
          <Text style={styles.refreshText}>↻</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        key={`${tab}-${reloadKey}`}
        removeClippedSubviews={false}
      >
        {tab === 'state' && <StateSection api={api} />}
        {tab === 'activity' && <ActivitySection api={api} list={list} />}
        {tab === 'accounts' && <AccountsSection api={api} list={list} />}
        {tab === 'performance' && <PerformanceSection api={api} list={list} />}
        {tab === 'security' && <SecuritySection api={api} list={list} />}
      </ScrollView>

      <View style={[styles.tabbar, {paddingBottom: 12}]}>
        {TABS.map((item) => (
          <Pressable
            key={item.key}
            style={styles.tab}
            onPress={() => setTab(item.key)}
          >
            <Text style={[styles.tabLabel, tab === item.key && styles.tabLabelActive]}>{item.label}</Text>
          </Pressable>
        ))}
        <Pressable style={styles.tab} onPress={onLogout}>
          <Text style={styles.tabLabelLogout}>Sortir</Text>
        </Pressable>
      </View>
    </View>
  );
};

/* ───── briques ───── */

const Card: React.FC<{title?: string; children: React.ReactNode}> = ({title, children}) => (
  <View style={styles.card}>
    {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
    {children}
  </View>
);

const Badge: React.FC<{tone: 'ok' | 'off' | 'warn' | 'accent'; label: string}> = ({tone, label}) => (
  <View style={[styles.badge, styles[`badge_${tone}`]]}>
    <Text style={styles.badgeText}>{label}</Text>
  </View>
);

const Kv: React.FC<{label: string; value: string}> = ({label, value}) => (
  <View style={styles.kv}>
    <Text style={styles.kvLabel}>{label}</Text>
    <Text style={styles.kvValue}>{value}</Text>
  </View>
);

const ErrorBox: React.FC<{message: string}> = ({message}) => (
  <View style={styles.errorBox}>
    <Text style={styles.errorText}>{message}</Text>
  </View>
);

const OkBox: React.FC<{message: string}> = ({message}) => (
  <View style={styles.okBox}>
    <Text style={styles.okText}>{message}</Text>
  </View>
);

const Note: React.FC<{children: string}> = ({children}) => <Text style={styles.note}>{children}</Text>;

const Btn: React.FC<{label: string; onPress: () => void; tone?: 'accent' | 'danger' | 'ghost'; disabled?: boolean}> = ({label, onPress, tone = 'ghost', disabled}) => (
  <Pressable
    disabled={disabled}
    style={({pressed}) => [styles.btn, styles[`btn_${tone}`], pressed && styles.pressed, disabled && styles.disabled]}
    onPress={onPress}
  >
    <Text style={styles.btnText}>{label}</Text>
  </Pressable>
);

/* ───── ÉTAT ───── */

type ReadyPayload = {status?: string; database?: string; version?: string; commit?: string};

const StateSection: React.FC<{api: <T = any,>(path: string, options?: any) => Promise<T>}> = ({api: _api}) => {
  const [ready, setReady] = useState<{up: boolean | null; payload: ReadyPayload | null; at: string}>({up: null, payload: null, at: ''});
  const [counters, setCounters] = useState<{orders: number | null; customers: number | null; products: number | null; accounts: number | null}>({orders: null, customers: null, products: null, accounts: null});
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setReady((current) => ({...current, up: null}));
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/ready');
      const payload = await response.json().catch(() => ({}));
      setReady({up: response.ok && payload?.status === 'ready', payload, at: new Date().toLocaleTimeString('fr-FR')});
    } catch {
      setReady({up: false, payload: null, at: new Date().toLocaleTimeString('fr-FR')});
    }
    const read = async (path: string): Promise<number | null> => {
      try {
        const response = await fetch(SERVICE_ORIGIN + '/api/admin' + path);
        const payload = await response.json().catch(() => ({}));
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        return Number(payload?.pagination?.total ?? rows.length);
      } catch {
        return null;
      }
    };
    const [orders, customers, products] = await Promise.all([
      read('/orders?page=1&pageSize=1&days=1'),
      read('/customers?page=1&pageSize=1'),
      read('/products?page=1&pageSize=1'),
    ]);
    let accounts: number | null = null;
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/users');
      const payload = await response.json().catch(() => ({}));
      if (Array.isArray(payload?.data)) {
        accounts = payload.data.filter((row: any) => Number(row?.active) === 1).length;
      }
    } catch {
      accounts = null;
    }
    const anyReachable = [orders, customers, products, accounts].some((value) => value !== null);
    setFailed(!anyReachable);
    setCounters({orders, customers, products, accounts});
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <View>
      <View style={styles.grid2}>
        <Card title="Service">
          <View style={styles.stateRow}>
            <View style={[styles.stateDot, ready.up === false && styles.stateDotDown]} />
            <Text style={styles.stateText}>
              {ready.up === null ? 'Vérification…' : ready.up ? 'Opérationnel' : 'Indisponible'}
            </Text>
          </View>
          <Kv label="Base de données" value={ready.payload?.database ?? '—'} />
          <Kv label="Version" value={ready.payload?.version ?? '—'} />
          <Kv label="Version déployée" value={ready.payload?.commit ? String(ready.payload.commit).slice(0, 12) : '—'} />
          <Kv label="Vérifié à" value={ready.at || '…'} />
        </Card>
        <Card title="Aujourd'hui">
          <Kv label="Statut" value={ready.up === null ? '…' : ready.up ? 'Opérationnel' : 'Indisponible'} />
          <Note>Pull to refresh pour actualiser les compteurs.</Note>
        </Card>
      </View>
      <Card title="Base vivante">
        {failed ? (
          <Note>Service indisponible — compteurs inconnus (aucune valeur figée n'est affichée).</Note>
        ) : (
          <View style={styles.grid2}>
            <View style={styles.counter}>
              <Text style={styles.counterValue}>{counters.orders === null ? '…' : counters.orders.toLocaleString('fr-FR')}</Text>
              <Text style={styles.counterLabel}>Commandes (24 h)</Text>
            </View>
            <View style={styles.counter}>
              <Text style={styles.counterValue}>{counters.customers === null ? '…' : counters.customers.toLocaleString('fr-FR')}</Text>
              <Text style={styles.counterLabel}>Clients</Text>
            </View>
            <View style={styles.counter}>
              <Text style={styles.counterValue}>{counters.products === null ? '…' : counters.products.toLocaleString('fr-FR')}</Text>
              <Text style={styles.counterLabel}>Produits</Text>
            </View>
            <View style={styles.counter}>
              <Text style={styles.counterValue}>{counters.accounts === null ? '…' : counters.accounts.toLocaleString('fr-FR')}</Text>
              <Text style={styles.counterLabel}>Comptes actifs</Text>
            </View>
          </View>
        )}
      </Card>
    </View>
  );
};

/* ───── ACTIVITÉ ───── */

type AuditRow = {id: string; action: string; module: string; user_name?: string; created_at: string; ip_address?: string};
type SessionRow = {id: string; user_name: string; user_email: string; user_role: string; created_at: string; last_seen_at: string; mfa_verified: number};

const MODULE_CHIPS = ['', 'USERS', 'SETTINGS', 'ORDERS', 'CMS', 'FINANCE'];

const ActivitySection: React.FC<{
  api: <T = any,>(path: string, options?: any) => Promise<T>;
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({api, list}) => {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [module, setModule] = useState('');
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [armed, setArmed] = useState('');
  const [sessionError, setSessionError] = useState('');

  const loadJournal = useCallback(async () => {
    setError('');
    try {
      const response = await fetch(SERVICE_ORIGIN + `/api/admin/audit-logs?pageSize=20&page=1${module ? `&module=${module}` : ''}`);
      const payload = await response.json().catch(() => ({}));
      if (response.status === 200 && payload?.success === true) {
        setRows(Array.isArray(payload.data) ? payload.data : []);
      } else {
        setError(String(payload?.error || 'Journal indisponible.'));
      }
    } catch {
      setError('Journal indisponible.');
    }
  }, [module]);

  const loadSessions = useCallback(async () => {
    setSessionError('');
    try {
      setSessions(await api<SessionRow[]>('/auth/sessions'));
    } catch (reason: any) {
      setSessionError(reason?.message || 'Sessions indisponibles.');
    }
  }, [api]);

  useEffect(() => {
    void loadJournal();
    void loadSessions();
  }, [loadJournal, loadSessions]);

  const revoke = async (id: string) => {
    try {
      await api(`/auth/sessions/${id}`, {method: 'DELETE'});
      setArmed('');
      await loadSessions();
    } catch (reason: any) {
      setSessionError(reason?.message || 'Révocation refusée.');
    }
  };

  return (
    <View>
      <Card title="Journal d'activité">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={{gap: 8}}>
          {MODULE_CHIPS.map((value) => (
            <Pressable key={value || 'all'} onPress={() => setModule(value)} style={[styles.chip, module === value && styles.chipActive]}>
              <Text style={[styles.chipText, module === value && styles.chipTextActive]}>{value || 'Tous'}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {error ? <ErrorBox message={error} /> : null}
        {rows?.length ? (
          rows.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.action} · {row.module}</Text>
                <Text style={styles.rowSub}>{row.user_name || '—'} · {dateTime(row.created_at)}{row.ip_address ? ` · ${row.ip_address}` : ''}</Text>
              </View>
            </View>
          ))
        ) : !error ? <Note>Aucune activité pour ce filtre.</Note> : null}
      </Card>

      <Card title="Sessions ouvertes">
        <Btn label="Rafraîchir" onPress={() => void loadSessions()} />
        {sessionError ? <ErrorBox message={sessionError} /> : null}
        {sessions?.length
          ? sessions.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.user_name} · {row.user_role}</Text>
                <Text style={styles.rowSub}>{row.user_email} · activité {dateTime(row.last_seen_at)}</Text>
                <View style={{flexDirection: 'row', marginTop: 4}}>
                  {Number(row.mfa_verified) === 1 ? <Badge tone="ok" label="2FA" /> : <Badge tone="off" label="2FA —" />}
                </View>
              </View>
              {armed === row.id ? (
                <Btn label="Confirmer" tone="danger" onPress={() => void revoke(row.id)} />
              ) : (
                <Btn label="Fermer" onPress={() => setArmed(row.id)} />
              )}
            </View>
          ))
          : !sessionError ? <Note>Aucune session ouverte.</Note> : null}
      </Card>
    </View>
  );
};

/* ───── COMPTES ───── */

type UserRow = {id: string; email: string; name: string; role: string; active: number; totp_enabled: number; last_login_at?: string};

const ROLE_CHIPS = ['ADMIN', 'CONTENT_MANAGER', 'ORDER_MANAGER'];

const AccountsSection: React.FC<{
  api: <T = any,>(path: string, options?: any) => Promise<T>;
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({api, list}) => {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [selfId, setSelfId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({name: '', email: '', password: '', role: 'ADMIN'});
  const [resetFor, setResetFor] = useState('');
  const [resetPassword, setResetPassword] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setRows((await list<UserRow>('/users')).rows);
      const me = await api<{id: string}>('/auth/me');
      setSelfId(String(me?.id ?? ''));
    } catch (reason: any) {
      setError(reason?.message || 'Comptes indisponibles.');
    }
  }, [api, list]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (id: string, action: () => Promise<unknown>, message: string) => {
    setBusy(id);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Action refusée.');
    } finally {
      setBusy('');
    }
  };

  const create = async () => {
    setBusy('new');
    setError('');
    setNotice('');
    try {
      await api('/users', {method: 'POST', body: form});
      setNotice(`Compte « ${form.name} » créé — il ouvre Zayrovi Workspaces.`);
      setForm({name: '', email: '', password: '', role: 'ADMIN'});
      setCreating(false);
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Création refusée.');
    } finally {
      setBusy('');
    }
  };

  return (
    <View>
      {notice ? <OkBox message={notice} /> : null}
      {error ? <ErrorBox message={error} /> : null}
      <Card title="Comptes d'exploitation">
        <Btn label="+ Nouveau compte" tone="accent" onPress={() => setCreating((current) => !current)} />
        {rows?.length
          ? rows.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name}{row.id === selfId ? ' (vous)' : ''} · {row.role}</Text>
                <Text style={styles.rowSub}>{row.email} · {Number(row.active) === 1 ? 'Actif' : 'Désactivé'} · 2FA {Number(row.totp_enabled) === 1 ? 'oui' : '—'}</Text>
              </View>
              {row.id !== selfId ? (
                <View style={styles.actionsRow}>
                  <Btn
                    label={Number(row.active) === 1 ? 'Désactiver' : 'Activer'}
                    disabled={busy === row.id}
                    onPress={() => void run(row.id, () => api(`/users/${row.id}`, {method: 'PUT', body: {active: Number(row.active) !== 1}}), Number(row.active) === 1 ? 'Compte désactivé — sessions coupées.' : 'Compte réactivé.')}
                  />
                  {resetFor === row.id ? (
                    <View style={{gap: 6}}>
                      <TextInput
                        style={styles.input}
                        value={resetPassword}
                        onChangeText={setResetPassword}
                        placeholder="Nouveau mot de passe (12+)"
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        secureTextEntry
                        autoCapitalize="none"
                      />
                      <Btn
                        label="Enregistrer"
                        tone="accent"
                        disabled={busy === row.id || resetPassword.length < 12}
                        onPress={() => void run(row.id, () => api(`/users/${row.id}`, {method: 'PUT', body: {password: resetPassword}}), 'Mot de passe réinitialisé — sessions coupées.').then(() => {
                          setResetFor('');
                          setResetPassword('');
                        })}
                      />
                      <Btn label="Annuler" onPress={() => {
                        setResetFor('');
                        setResetPassword('');
                      }} />
                    </View>
                  ) : (
                    <Btn label="Mot de passe" onPress={() => setResetFor(row.id)} />
                  )}
                  {Number(row.totp_enabled) === 1 ? (
                    <Btn label="Reset 2FA" tone="danger" disabled={busy === row.id} onPress={() => void run(row.id, () => api(`/users/${row.id}`, {method: 'PUT', body: {resetTwoFactor: true}}), '2FA réinitialisée.')} />
                  ) : null}
                </View>
              ) : null}
            </View>
          ))
          : !error ? <Note>Chargement des comptes…</Note> : null}
        {creating ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>Nouveau compte d'exploitation</Text>
            <TextInput style={styles.input} value={form.name} onChangeText={(value) => setForm({...form, name: value})} placeholder="Nom complet" placeholderTextColor="rgba(255,255,255,0.5)" autoCapitalize="words" />
            <TextInput style={styles.input} value={form.email} onChangeText={(value) => setForm({...form, email: value})} placeholder="agent@zayrovi.tn" placeholderTextColor="rgba(255,255,255,0.5)" autoCapitalize="none" keyboardType="email-address" />
            <TextInput style={styles.input} value={form.password} onChangeText={(value) => setForm({...form, password: value})} placeholder="Mot de passe (12+)" placeholderTextColor="rgba(255,255,255,0.5)" secureTextEntry autoCapitalize="none" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop: 8}} contentContainerStyle={{gap: 8}}>
              {ROLE_CHIPS.map((role) => (
                <Pressable key={role} onPress={() => setForm({...form, role})} style={[styles.chip, form.role === role && styles.chipActive]}>
                  <Text style={[styles.chipText, form.role === role && styles.chipTextActive]}>{role}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{flexDirection: 'row', gap: 8, marginTop: 10}}>
              <Btn label="Créer le compte" tone="accent" disabled={busy === 'new' || !form.name || !form.email || form.password.length < 12} onPress={() => void create()} />
              <Btn label="Annuler" onPress={() => setCreating(false)} />
            </View>
          </View>
        ) : null}
        <Note>Les comptes d'exploitation ouvrent « Zayrovi Workspaces ». Désactiver un compte ou changer son mot de passe ferme immédiatement ses sessions.</Note>
      </Card>
    </View>
  );
};

/* ───── PERFORMANCES ───── */

type OrderRow = {id: string; order_number?: string; recipient_name?: string; total_tnd?: number; created_at?: string};

const PerformanceSection: React.FC<{
  api: <T = any,>(path: string, options?: any) => Promise<T>;
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({api, list}) => {
  const [report, setReport] = useState<any>(null);
  const [pending, setPending] = useState<OrderRow[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const today = new Date();
      const from = `${today.toISOString().slice(0, 7)}-01`;
      const to = today.toISOString().slice(0, 10);
      setReport(await api<any>(`/reports/finance?from=${from}&to=${to}`));
    } catch (reason: any) {
      setError(reason?.message || 'Rapport indisponible.');
    }
    try {
      const response = await fetch(SERVICE_ORIGIN + '/api/admin/orders?page=1&pageSize=8&status=AWAITING_PAYMENT_VERIFICATION');
      const payload = await response.json().catch(() => ({}));
      if (response.status === 200 && payload?.success === true) {
        setPending(Array.isArray(payload.data) ? payload.data : []);
      } else {
        setPending(null);
      }
    } catch {
      setPending(null);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const monthly = Array.isArray(report?.monthly) ? report.monthly : [];
  const peak = Math.max(1, ...monthly.flatMap((row: any) => [Number(row.income ?? 0), Number(row.expenses ?? 0)]));

  return (
    <View>
      {error ? <ErrorBox message={error} /> : null}
      <View style={styles.grid2}>
        <View style={styles.kpi}>
          <Text style={styles.kpiValue}>{report ? money(report.income) : '—'}</Text>
          <Text style={styles.kpiLabel}>Encaissé (mois)</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiValue}>{report ? money(report.expenses) : '—'}</Text>
          <Text style={styles.kpiLabel}>Dépenses (mois)</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiValue}>{report ? money(report.profit) : '—'}</Text>
          <Text style={styles.kpiLabel}>Résultat</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiValue}>{report ? String(Number(report.pendingDeposits?.count ?? 0).toLocaleString('fr-FR')) : '—'}</Text>
          <Text style={styles.kpiLabel}>À vérifier</Text>
        </View>
      </View>

      <Card title="Six derniers mois — revenus vs dépenses">
        {monthly.length ? (
          <View style={styles.chart}>
            {monthly.map((row: any) => (
              <View key={row.month} style={styles.chartCol}>
                <View style={styles.chartBars}>
                  <View style={[styles.barIncome, {height: Math.max(4, (Number(row.income ?? 0) / peak) * 120)}]} />
                  <View style={[styles.barExpenses, {height: Math.max(4, (Number(row.expenses ?? 0) / peak) * 120)}]} />
                </View>
                <Text style={styles.chartMonth}>{row.month.slice(5)}/{row.month.slice(2, 4)}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Note>Chargement du graphique…</Note>
        )}
      </Card>

      <Card title="Paiements en attente de vérification">
        {pending?.length
          ? pending.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.order_number || row.id}</Text>
                <Text style={styles.rowSub}>{row.recipient_name || '—'} · {money(row.total_tnd)} · {dateTime(row.created_at)}</Text>
              </View>
            </View>
          ))
          : <Note>Aucun paiement en attente.</Note>}
        <Note>La vérification se décide dans « Zayrovi Workspaces » — surveillance seule ici.</Note>
      </Card>
    </View>
  );
};

/* ───── SÉCURITÉ ───── */

const SecuritySection: React.FC<{
  api: <T = any,>(path: string, options?: any) => Promise<T>;
  list: <T = any,>(path: string, options?: any) => Promise<{rows: T[]; total: number}>;
}> = ({api, list}) => {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [env, setEnv] = useState<any>(null);
  const [selfTest, setSelfTest] = useState<{ok: boolean | null; detail: string}>({ok: null, detail: ''});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setUsers((await list<UserRow>('/users')).rows);
    } catch (reason: any) {
      setError(reason?.message || 'Comptes indisponibles.');
    }
    try {
      setEnv(await api<any>('/core/environment'));
    } catch {
      setEnv(null);
    }
    try {
      const detail = await api<any>('/core/environment/self-test');
      setSelfTest({ok: true, detail: String(detail?.status ?? detail?.result ?? 'ok')});
    } catch (reason: any) {
      setSelfTest({ok: false, detail: reason?.message || 'auto-test indisponible'});
    }
  }, [api, list]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetTwoFactor = async (row: UserRow) => {
    setBusy(row.id);
    setError('');
    setNotice('');
    try {
      await api(`/users/${row.id}`, {method: 'PUT', body: {resetTwoFactor: true}});
      setNotice(`2FA réinitialisée pour « ${row.name} ».`);
      await load();
    } catch (reason: any) {
      setError(reason?.message || 'Action refusée.');
    } finally {
      setBusy('');
    }
  };

  const exportSnapshot = async () => {
    setError('');
    setNotice('');
    try {
      const [accounts, settings, audit, finance] = await Promise.all([
        list('/users'),
        list('/settings').catch(() => ({rows: [] as any[], total: 0})),
        list('/audit-logs?pageSize=100&page=1').catch(() => ({rows: [] as any[], total: 0})),
        api<any>(`/reports/finance?from=${new Date().toISOString().slice(0, 7)}-01&to=${new Date().toISOString().slice(0, 10)}`).catch(() => null),
      ]);
      const snapshot = {
        kind: 'zayrovi-superadmin-snapshot',
        exported_at: new Date().toISOString(),
        accounts: accounts.rows,
        settings: settings.rows.map((row: any) => ({setting_key: row.setting_key, setting_value: row.setting_value})),
        audit_recent: audit.rows.slice(0, 100).map((row: any) => ({created_at: row.created_at, action: row.action, module: row.module, user_name: row.user_name})),
        finance_current_month: finance,
      };
      await Share.share({message: JSON.stringify(snapshot, null, 2), title: 'ZAYROVI Super Admin — instantané'});
      setNotice('Instantané partagé — aucun serveur nouveau, aucun service distant.');
    } catch (reason: any) {
      setError(reason?.message || 'Export refusé.');
    }
  };

  return (
    <View>
      {notice ? <OkBox message={notice} /> : null}
      {error ? <ErrorBox message={error} /> : null}
      <Card title="Double authentification des comptes">
        {users?.length
          ? users.map((row) => (
            <View key={row.id} style={styles.listRow}>
              <View style={{flex: 1}}>
                <Text style={styles.rowTitle}>{row.name} · {row.role}</Text>
                <Text style={styles.rowSub}>{row.email}</Text>
              </View>
              {Number(row.totp_enabled) === 1 ? (
                <Btn label="Réinitialiser" tone="danger" disabled={busy === row.id} onPress={() => void resetTwoFactor(row)} />
              ) : (
                <Badge tone="off" label="Non configurée" />
              )}
            </View>
          ))
          : !error ? <Note>Chargement…</Note> : null}
        <Note>Un compte avec 2FA active exige le code à sa connexion. « Réinitialiser » annule sa configuration : l'agent la refait à sa prochaine ouverture.</Note>
      </Card>

      <Card title="Plateforme — lecture">
        <Kv label="Auto-test du noyau" value={selfTest.ok === null ? '…' : selfTest.ok ? selfTest.detail : selfTest.detail} />
        <Kv label="Répertoire des données" value={env?.dataDirectory ? String(env.dataDirectory) : '—'} />
        <Btn label="Revérifier" onPress={() => void load()} />
        <Note>Lecture seule : aucun lancement d'action d'exploitation depuis cette console.</Note>
      </Card>

      <Card title="Sauvegarde manuelle">
        <Note>Instantané JSON (comptes, réglages, 100 dernières entrées d'audit, finance du mois) partagé depuis l'appareil — aucun serveur nouveau, aucun service distant.</Note>
        <Btn label="Exporter l'instantané" tone="accent" onPress={() => void exportSnapshot()} />
        <Note>Programmes suivants (sur décision du propriétaire) : adhésions et sauvegardes planifiées — sans engagement payant sans accord exprès.</Note>
      </Card>
    </View>
  );
};

/* ───── styles ───── */

const styles = StyleSheet.create({
  console: {flex: 1, backgroundColor: 'rgba(9,8,22,0.72)'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {color: '#fff', fontSize: 19, fontWeight: '700'},
  headerBrand: {color: 'rgba(255,255,255,0.62)', fontSize: 12, marginTop: 2},
  refresh: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshText: {color: '#fff', fontSize: 17, fontWeight: '700'},
  body: {flex: 1},
  bodyContent: {padding: 16, gap: 14, paddingBottom: 28},
  tabbar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(20,16,44,0.94)',
    paddingTop: 8,
    paddingHorizontal: 4,
    gap: 2,
  },
  tab: {flex: 1, alignItems: 'center', paddingVertical: 6},
  tabLabel: {color: 'rgba(255,255,255,0.62)', fontSize: 11.5, fontWeight: '600'},
  tabLabelActive: {color: '#fff'},
  tabLabelLogout: {color: '#f5c56e', fontSize: 11.5, fontWeight: '600'},
  pressed: {opacity: 0.85, transform: [{scale: 0.98}]},
  disabled: {opacity: 0.45},
  card: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  cardTitle: {color: '#fff', fontSize: 14.5, fontWeight: '700', marginBottom: 2},
  grid2: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  grid2Child: {flexBasis: '47%'},
  stateRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4},
  stateDot: {width: 9, height: 9, borderRadius: 5, backgroundColor: '#34d17c'},
  stateDotDown: {backgroundColor: '#f26d6d'},
  stateText: {color: '#fff', fontSize: 13, fontWeight: '600'},
  kv: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4},
  kvLabel: {color: 'rgba(255,255,255,0.6)', fontSize: 12.5, flex: 1},
  kvValue: {color: '#fff', fontSize: 12.5, fontWeight: '600', textAlign: 'right', flex: 1.4},
  counter: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: 'rgba(75,37,219,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(75,37,219,0.4)',
    borderRadius: 14,
    padding: 12,
    gap: 2,
  },
  counterValue: {color: '#fff', fontSize: 22, fontWeight: '800'},
  counterLabel: {color: 'rgba(255,255,255,0.66)', fontSize: 11},
  kpi: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    padding: 12,
    gap: 2,
  },
  kpiValue: {color: '#fff', fontSize: 16, fontWeight: '800'},
  kpiLabel: {color: 'rgba(255,255,255,0.66)', fontSize: 11},
  badge: {borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start'},
  badge_ok: {backgroundColor: 'rgba(52,209,124,0.18)'},
  badge_off: {backgroundColor: 'rgba(255,255,255,0.12)'},
  badge_warn: {backgroundColor: 'rgba(240,180,74,0.18)'},
  badge_accent: {backgroundColor: 'rgba(75,37,219,0.3)'},
  badgeText: {color: '#fff', fontSize: 10.5, fontWeight: '700'},
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  rowTitle: {color: '#fff', fontSize: 13.5, fontWeight: '700'},
  rowSub: {color: 'rgba(255,255,255,0.55)', fontSize: 11.5, marginTop: 1},
  actionsRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end', maxWidth: 150},
  btn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  btn_accent: {backgroundColor: '#4B25DB', borderColor: '#4B25DB'},
  btn_danger: {borderColor: 'rgba(242,109,109,0.55)'},
  btn_ghost: {},
  btnText: {color: '#fff', fontSize: 12, fontWeight: '700'},
  chipsRow: {marginBottom: 6},
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  chipActive: {backgroundColor: '#4B25DB', borderColor: '#4B25DB'},
  chipText: {color: 'rgba(255,255,255,0.78)', fontSize: 11.5, fontWeight: '600'},
  chipTextActive: {color: '#fff'},
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    borderRadius: 10,
    color: '#fff',
    fontSize: 13.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 6,
  },
  form: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
    paddingTop: 10,
    marginTop: 8,
    gap: 4,
  },
  formTitle: {color: '#fff', fontSize: 13.5, fontWeight: '700', marginBottom: 2},
  errorBox: {
    backgroundColor: 'rgba(242,109,109,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(242,109,109,0.45)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: {color: '#ffc9c9', fontSize: 12.5, fontWeight: '600'},
  okBox: {
    backgroundColor: 'rgba(52,209,124,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52,209,124,0.4)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  okText: {color: '#b8f0d2', fontSize: 12.5, fontWeight: '600'},
  note: {color: 'rgba(255,255,255,0.55)', fontSize: 11.5, lineHeight: 17, marginTop: 4},
  chart: {flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 150},
  chartCol: {flex: 1, alignItems: 'center', gap: 6},
  chartBars: {flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 124},
  barIncome: {width: 12, borderRadius: 6, backgroundColor: '#4B25DB'},
  barExpenses: {width: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.3)'},
  chartMonth: {color: 'rgba(255,255,255,0.55)', fontSize: 10},
});

export default Console;
