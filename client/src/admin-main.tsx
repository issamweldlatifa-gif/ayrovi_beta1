import './services/formerBrandStorage';
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/journey.css';
// ZADM-UIX Phase 6 (Design Freeze v1.0, ratifié 30/11) : les deux jeux de tokens des
// consoles sont chargés ADDITIVEMENT — aucune règle existante n'est remplacée, aucune
// valeur consommée par le code actuel (A-5). La peau Management s'appliquera écran par
// écran en Phase 7 ; la peau Admin Console est celle de /console (ConsoleApp).
import './design/management-tokens.css';
import './design/console-tokens.css';
import { AdminApp } from './admin/AdminApp';
import { ConsoleApp } from './console/ConsoleApp';
import { LocaleProvider } from './i18n/LocaleContext';
import { NavigationHistoryProvider } from './navigation/NavigationHistory';

// D-10 : /console est la coquille de gouvernance centrale (surface additive, même
// bundle admin.html, même session) ; /admin reste LA console d'exploitation, inchangée.
const isConsoleSurface = window.location.pathname === '/console' || window.location.pathname.startsWith('/console/');
// Phase 7 : l'attribut choisit la peau au niveau racine — 'mg' (violet/navy) pour la
// console d'exploitation, 'cn' (noir/cobalt) pour /console. management-skin.css scope
// ses rôles sur html[data-console-skin='mg'] : aucune surface client n'est touchée.
document.documentElement.dataset.consoleSkin = isConsoleSurface ? 'cn' : 'mg';
const Root = isConsoleSurface ? ConsoleApp : AdminApp;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><LocaleProvider><NavigationHistoryProvider><Root /></NavigationHistoryProvider></LocaleProvider></React.StrictMode>,
);
