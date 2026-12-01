import React from 'react';

/**
 * GARDE-FOU DE SURFACE EMBARQUÉE (retours propriétaire 01/12 : « crash » à
 * l'ouverture de session, applications « manquant de stabilité »). Une
 * exception JavaScript non capturée dans le rendu React laissait la fenêtre
 * blanche — indistinguable d'un crash. Ici, l'erreur est AFFICHÉE honnêtement
 * (message + bouton « Réessayer » qui remonte la vue) au lieu de tuer l'écran
 * en silence. Aucune logique métier : c'est le filet de sécurité commun aux
 * deux surfaces (Zayrovi Workspaces et Super Admin).
 */

interface GuardState { error: Error | null }

export class SurfaceCrashGuard extends React.Component<{ children: React.ReactNode }, GuardState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): GuardState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Même trace que le processus principal (desktop/*/main.js appendCrashLog)
    // via le pont console — visible pour le diagnostic sans devTools.
    console.error('[surface-crash]', error?.stack || error, info?.componentStack || '');
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 14, padding: 32, textAlign: 'center', background: '#0b0b1c', color: '#fff',
        fontFamily: 'inherit', boxSizing: 'border-box',
      }}>
        <strong style={{ fontSize: 17 }}>Une erreur d'affichage est survenue</strong>
        <span style={{ color: 'rgba(255,255,255,0.66)', fontSize: 13.5, maxWidth: 520, lineHeight: 1.6, wordBreak: 'break-word' }}>
          {String(this.state.error?.message || this.state.error)}
        </span>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          style={{
            background: '#4B25DB', color: '#fff', border: 'none', borderRadius: 10,
            padding: '10px 22px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}
        >Réessayer</button>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11.5 }}>
          Les données restent sur le service — rien n'est perdu. Si le problème persiste, fermez puis rouvrez l'application.
        </span>
      </div>
    );
  }
}

export default SurfaceCrashGuard;
