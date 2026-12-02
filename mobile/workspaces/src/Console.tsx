import React, {useCallback, useEffect, useState} from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import {SERVICE_ORIGIN} from './config';
import {BUILD_INFO} from './buildInfo';
import {WORKSPACES, type ResourceSpec, type WorkspaceSpec} from './catalog';

/**
 * Console ZAYROVI Workspaces — application React Native réelle (aucune WebView).
 * Les données viennent des mêmes endpoints GET que la console web ; chaque état
 * est honnête (chargement / vide / erreur avec code HTTP / succès). Session :
 * le cookie posé par l'écran de verrouillage porte tous les appels.
 */

const TIMEOUT_MS = 45_000;
const ACCENT = '#0866FF';
const INK = '#12244a';
const MUTED = '#5f6f95';
const CARD = '#ffffff';
const BG = '#eef2fa';

type CallResult = {status: number; payload: Record<string, unknown>};

async function getJson(path: string): Promise<CallResult> {
  const response = await fetch(SERVICE_ORIGIN + path, {signal: AbortSignal.timeout(TIMEOUT_MS)});
  const payload = await response.json().catch(() => ({}));
  return {status: response.status, payload: (payload ?? {}) as Record<string, unknown>};
}

function rowsOf(payload: Record<string, unknown>): Record<string, unknown>[] {
  const data = payload.data;
  if (Array.isArray(data)) return data.filter((row) => row && typeof row === 'object') as Record<string, unknown>[];
  if (data && typeof data === 'object') {
    const inner = data as Record<string, unknown>;
    for (const key of ['rows', 'items', 'orders', 'customers', 'publications', 'lines', 'entries']) {
      if (Array.isArray(inner[key])) {
        return (inner[key] as unknown[]).filter((row) => row && typeof row === 'object') as Record<string, unknown>[];
      }
    }
  }
  return [];
}

function pairsOf(payload: Record<string, unknown>): [string, string][] {
  const data = payload.data;
  const out: [string, string][] = [];
  const pushObject = (source: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(source)) {
      if (['rows', 'items', 'lines', 'entries', 'orders', 'customers', 'publications'].includes(key)) continue;
      if (['number', 'string', 'boolean'].includes(typeof value)) out.push([key, String(value)]);
    }
  };
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const inner = data as Record<string, unknown>;
    if (inner.summary && typeof inner.summary === 'object') pushObject(inner.summary as Record<string, unknown>);
    pushObject(inner);
  }
  return out.slice(0, 12);
}

const pick = (row: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim()) return String(value);
  }
  return '';
};

const TITLE_KEYS = ['reference', 'name', 'title', 'subject', 'label', 'email', 'code', 'requested_by_name', 'id'];
const META_KEYS = ['status', 'state', 'priority', 'channel'];
const VALUE_KEYS = ['total', 'amount', 'grand_total', 'price', 'quantity', 'moq'];
const DATE_KEYS = ['created_at', 'createdAt', 'date', 'requested_at', 'updated_at'];

type LoadState =
  | {phase: 'loading'}
  | {phase: 'empty'}
  | {phase: 'error'; message: string}
  | {phase: 'rows'; rows: Record<string, unknown>[]}
  | {phase: 'pairs'; pairs: [string, string][]};

const Console: React.FC<{
  identity: string;
  systemUp: boolean | null;
  onLogout: () => void;
}> = ({identity, systemUp, onLogout}) => {
  const [active, setActive] = useState<WorkspaceSpec | null>(null);
  const [resource, setResource] = useState<ResourceSpec | null>(null);
  const [state, setState] = useState<LoadState>({phase: 'loading'});
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (spec: ResourceSpec, soft: boolean) => {
    if (soft) setRefreshing(true);
    else setState({phase: 'loading'});
    try {
      const result = await getJson(spec.endpoint);
      if (result.status === 401) {
        setState({phase: 'error', message: 'Session expirée (HTTP 401) — Fermer la session puis reconnectez-vous.'});
        return;
      }
      if (result.status === 403) {
        setState({phase: 'error', message: 'Accès refusé (HTTP 403) — ce compte n’a pas la permission de lecture de cet espace.'});
        return;
      }
      if (result.status >= 400) {
        setState({phase: 'error', message: `Le service a répondu HTTP ${result.status} — réessayez plus tard.`});
        return;
      }
      if (spec.kind === 'pairs') {
        const pairs = pairsOf(result.payload);
        setState(pairs.length ? {phase: 'pairs', pairs} : {phase: 'empty'});
        return;
      }
      const rows = rowsOf(result.payload);
      setState(rows.length ? {phase: 'rows', rows} : {phase: 'empty'});
    } catch {
      setState({phase: 'error', message: 'Service injoignable — vérifiez la connexion, puis tirez pour actualiser.'});
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (resource) void load(resource, false);
  }, [resource, load]);

  const openWorkspace = (ws: WorkspaceSpec) => {
    if (!ws.live || !ws.resources?.length) return;
    setActive(ws);
    setResource(ws.resources[0]);
  };

  const back = () => {
    if (resource && active && active.resources && active.resources.length > 1 && resource !== active.resources[0]) {
      setResource(active.resources[0]);
      return;
    }
    setResource(null);
    setActive(null);
  };

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <View style={[styles.header, styles.shadow]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retour"
          onPress={back}
          style={styles.backWrap}>
          <Text style={[styles.backText, resource ? {} : styles.backHidden]}>{'‹'}</Text>
        </Pressable>
        <View style={styles.headerMain}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {resource && active ? resource.label : 'ZAYROVI Workspaces'}
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {resource && active
              ? `${active.code} · ${active.label}`
              : `${identity || 'Espace d’exploitation'} · build ${BUILD_INFO.id}`}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer la session"
          onPress={onLogout}
          style={styles.logout}>
          <Text style={styles.logoutText}>Sortir</Text>
        </Pressable>
      </View>

      {resource ? (
        <FlatList
          style={styles.body}
          contentContainerStyle={styles.listContent}
          data={state.phase === 'rows' ? state.rows : []}
          keyExtractor={(_item, index) => `row-${index}`}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => resource && void load(resource, true)}
              colors={[ACCENT]}
              tintColor={ACCENT}
            />
          }
          ListHeaderComponent={
            state.phase === 'pairs' ? (
              <View style={styles.cardWrap}>
                {state.pairs.map(([key, value]) => (
                  <View key={key} style={styles.pairRow}>
                    <Text style={styles.pairKey} numberOfLines={2}>{key}</Text>
                    <Text style={styles.pairValue} numberOfLines={2}>{value}</Text>
                  </View>
                ))}
              </View>
            ) : undefined
          }
          renderItem={({item}) => {
            const title = pick(item, TITLE_KEYS) || '—';
            const meta = pick(item, META_KEYS);
            const value = pick(item, VALUE_KEYS);
            const date = pick(item, DATE_KEYS);
            return (
              <View style={[styles.cardWrap, styles.rowCard]}>
                <View style={styles.rowTop}>
                  <Text style={styles.rowTitle} numberOfLines={2}>{title}</Text>
                  {value ? <Text style={styles.rowValue}>{value}</Text> : null}
                </View>
                <View style={styles.rowMeta}>
                  {meta ? <Text style={styles.chip}>{meta}</Text> : null}
                  {date ? <Text style={styles.rowDate}>{date.slice(0, 19).replace('T', ' ')}</Text> : null}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            state.phase === 'loading' ? (
              <Text style={styles.note}>Chargement…</Text>
            ) : state.phase === 'empty' ? (
              <Text style={styles.note}>Aucune donnée pour le moment — l’espace est vide, rien d’inventé.</Text>
            ) : state.phase === 'error' ? (
              <Text style={[styles.note, styles.noteError]}>{state.message}</Text>
            ) : undefined
          }
        />
      ) : (
        <ScrollView style={styles.body} contentContainerStyle={styles.homeContent}>
          <View style={[styles.cardWrap, styles.healthCard]}>
            <View style={[styles.dot, systemUp === false && styles.dotDown, systemUp === null && styles.dotWait]} />
            <Text style={styles.healthText}>
              {systemUp === null ? 'Vérification du service…' : systemUp ? 'Système opérationnel' : 'Service indisponible'}
            </Text>
          </View>
          {WORKSPACES.map((ws) => (
            <Pressable
              key={ws.id}
              accessibilityRole="button"
              accessibilityLabel={ws.label}
              onPress={() => openWorkspace(ws)}
              style={({pressed}) => [styles.cardWrap, styles.wsCard, pressed && styles.pressed]}>
              <View style={styles.wsTop}>
                <Text style={styles.wsCode}>{ws.code}</Text>
                <Text style={styles.wsLabel} numberOfLines={1}>{ws.label}</Text>
                <Text style={[styles.wsTag, ws.live ? styles.wsTagLive : styles.wsTagWeb]}>
                  {ws.live ? 'natif' : 'web'}
                </Text>
              </View>
              {ws.live && ws.resources ? (
                <Text style={styles.wsHint} numberOfLines={1}>
                  {ws.resources.map((res) => res.label).join(' · ')}
                </Text>
              ) : (
                <Text style={styles.wsHint} numberOfLines={2}>{ws.hint}</Text>
              )}
            </Pressable>
          ))}
          <Text style={styles.footerNote}>
            build {BUILD_INFO.id}{BUILD_INFO.at ? ` · ${BUILD_INFO.at}` : ''} — les espaces « web » restent gérés
            depuis la console /admin ; rien n’est simulé ici.
          </Text>
        </ScrollView>
      )}
    </View>
  );
};

const styles = {
  root: {flex: 1 as const, backgroundColor: BG},
  shadow: {
    shadowColor: '#0b1530',
    shadowOpacity: 0.12 as const,
    shadowRadius: 12 as const,
    shadowOffset: {width: 0, height: 4},
    elevation: 4 as const,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 46,
    paddingBottom: 12,
    backgroundColor: CARD,
    borderBottomWidth: 1,
    borderBottomColor: '#dbe3f4',
  },
  backWrap: {width: 34, height: 34, alignItems: 'center' as const, justifyContent: 'center' as const},
  backText: {color: INK, fontSize: 26, fontWeight: '700' as const, lineHeight: 30},
  backHidden: {opacity: 0},
  headerMain: {flex: 1 as const},
  headerTitle: {color: INK, fontSize: 17, fontWeight: '700' as const},
  headerSub: {color: MUTED, fontSize: 11.5, marginTop: 2},
  logout: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#c7d3ec',
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#f6f8fd',
  },
  logoutText: {color: INK, fontSize: 12.5, fontWeight: '600' as const},
  body: {flex: 1 as const},
  homeContent: {padding: 14, paddingBottom: 40, gap: 10},
  listContent: {padding: 14, paddingBottom: 40, gap: 10},
  cardWrap: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#dbe3f4',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  healthCard: {flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8},
  dot: {width: 9, height: 9, borderRadius: 5, backgroundColor: '#17a34a'},
  dotDown: {backgroundColor: '#b42318'},
  dotWait: {backgroundColor: '#d9a514'},
  healthText: {color: INK, fontSize: 13, fontWeight: '600' as const},
  wsCard: {gap: 6},
  pressed: {opacity: 0.85},
  wsTop: {flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8},
  wsCode: {color: ACCENT, fontSize: 11.5, fontWeight: '800' as const, letterSpacing: 0.6},
  wsLabel: {flex: 1 as const, color: INK, fontSize: 14.5, fontWeight: '700' as const},
  wsTag: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden' as const,
    fontSize: 10.5,
    fontWeight: '700' as const,
  },
  wsTagLive: {backgroundColor: '#e3eeff', color: ACCENT},
  wsTagWeb: {backgroundColor: '#f1f3f8', color: MUTED},
  wsHint: {color: MUTED, fontSize: 11.5, lineHeight: 16},
  footerNote: {color: MUTED, fontSize: 10.5, lineHeight: 15, marginTop: 6},
  rowCard: {gap: 8},
  rowTop: {flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8},
  rowTitle: {flex: 1 as const, color: INK, fontSize: 14, fontWeight: '700' as const},
  rowValue: {color: INK, fontSize: 13, fontWeight: '800' as const},
  rowMeta: {flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8},
  chip: {
    backgroundColor: '#eef2fa',
    color: INK,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden' as const,
    fontSize: 10.5,
    fontWeight: '600' as const,
  },
  rowDate: {color: MUTED, fontSize: 11},
  pairRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#edf1f9',
  },
  pairKey: {color: MUTED, fontSize: 12, flex: 1 as const},
  pairValue: {color: INK, fontSize: 13, fontWeight: '700' as const, flex: 1 as const, textAlign: 'right' as const},
  note: {color: MUTED, fontSize: 13, lineHeight: 19, textAlign: 'center' as const, marginTop: 26},
  noteError: {color: '#b42318'},
};

export default Console;
