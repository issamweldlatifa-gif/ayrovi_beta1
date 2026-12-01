# Décision de design — /superadmin (01/12/2026)

**Décision du propriétaire** : le design « Session OS » est ADOPTÉ comme design
officiel de la page d'entrée `/superadmin`, présent dans l'application.

- Référence d'inspiration : écran de session Windows (sign-in).
- Composition : fond d'écran flouté riche (5 halates cobalt/indigo/cyan + ambre/magenta/
  violet, faisceau diagonal, grain de film, vignette, dérive lente respectant
  `prefers-reduced-motion`), avatar circulaire Z centré, UNE saisie à la fois avec
  flèche de continuation (email → mot de passe → code 2FA), rangée « Options de
  connexion » réelle, coin bas-gauche « Connexion classique » (→ /admin),
  coin bas-droit : état système VIVANT via /api/ready.
- Interdiction maintenue : aucune donnée métier sur cet écran (sas d'identité).
- Implémentation : `client/src/superadmin/SuperAdminApp.tsx` +
  `client/src/superadmin/superadmin-design-d.css` — commit 4095213.
- Compte : seeding additif SUPER_ADMIN via `ZAYROVI_OWNER_EMAIL` /
  `ZAYROVI_OWNER_PASSWORD` (env Render, idempotent, testé — tests/owner-superadmin).
