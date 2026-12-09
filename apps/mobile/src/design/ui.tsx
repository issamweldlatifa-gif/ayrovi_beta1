import { TEXT_FRAME } from './tokens.mobile';
/**
 * Briques d'interface minimales du shell. Pas de bibliothèque : chaque élément
 * ici est utilisé par au moins un écran, rien n'est ajouté « au cas où ».
 */
import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated, Dimensions, Modal, Platform, Pressable, StyleSheet, Switch,
  Text, TextInput, View, useWindowDimensions,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle as RNTextStyle,
  type LayoutChangeEvent, type ViewStyle,
} from 'react-native';
import { NavigationIcon as Ionicons } from '@/design/NavigationIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, webDirection, type TextRole } from './theme';
import { actionDirectionFor, responsiveMetricsFor, rowDirectionFor } from './layoutLogic';
import { COMMERCE, RHYTHM, veil } from './tokens.mobile';
import { BrandEyeLoader } from './BrandEntrance';
import { useT } from '@/i18n';

/* ── Texte ─────────────────────────────────────────────────────────────────── */

export interface AppTextProps {
  children: ReactNode;
  /** Rôle sémantique depuis identity.json : aucune graisse libre à l'appel. */
  variant?: TextRole;
  color?: string;
  align?: 'auto' | 'center';
  numberOfLines?: number;
  style?: StyleProp<RNTextStyle>;
  /** Rôle lu par les lecteurs d'écran — `alert` pour un message d'échec. */
  accessibilityRole?: TextProps['accessibilityRole'];
  /** Lu automatiquement quand le texte change (compteur de résultats filtrés). */
  accessibilityLiveRegion?: TextProps['accessibilityLiveRegion'];
  onTextLayout?: TextProps['onTextLayout'];
  onLayout?: TextProps['onLayout'];
  /** Lien en ligne (mentions dans un paragraphe) : le Text imbriqué reste tappable. */
  onPress?: TextProps['onPress'];
  /**
   * Plafond du grossissement système pour CE texte (titres, libellés de
   * bouton) : la taille choisie dans les réglages reste respectée, mais un
   * titre ne casse plus la page en trois lignes. Absent = aucun plafond.
   */
  maxFontSizeMultiplier?: number;
  /**
   * Un montant sur UNE ligne (barre d'achat) : le texte rétrécit, jusqu'à
   * `minimumFontScale`, plutôt que d'être coupé ou de toucher le bouton voisin.
   */
  adjustsFontSizeToFit?: boolean;
  minimumFontScale?: number;
  testID?: string;
}

export function AppText({
  children, variant = 'body', color, align = 'auto', numberOfLines, style, accessibilityRole,
  testID, accessibilityLiveRegion, onTextLayout, onLayout, onPress, maxFontSizeMultiplier,
  adjustsFontSizeToFit, minimumFontScale,
}: AppTextProps) {
  const theme = useTheme();
  return (
    <Text
      accessibilityRole={accessibilityRole}
      accessibilityLiveRegion={accessibilityLiveRegion}
      testID={testID}
      numberOfLines={numberOfLines}
      onTextLayout={onTextLayout}
      onLayout={onLayout}
      onPress={onPress}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      minimumFontScale={minimumFontScale}
      style={[
        theme.text(variant),
        { color: color ?? theme.colors.ink },
        theme.isRTL ? { textAlign: 'right' } : null,
        align === 'center' ? { textAlign: 'center' } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/* ── Carte ─────────────────────────────────────────────────────────────────── */

export function Card({ children, title, hint, onLayout }: {
  children?: ReactNode;
  title?: string;
  hint?: string;
  /**
   * قياس موضع البطاقة — يحتاجو مسلك الطلب باش يعرف **وين** العميل داخل
   * الاستمارة (المؤشّر يقرا التمرير، موش عدّاد). توسيع البطاقة أفضل من
   * تغليفها بـ`View` زايد: التخطيط يبقى كما هو.
   */
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const theme = useTheme();
  return (
    <View
      onLayout={onLayout}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.card,
          padding: theme.space[3],
          borderColor: theme.colors.line,
        },
      ]}
    >
      {title ? <AppText variant="label" >{title}</AppText> : null}
      {hint ? (
        <AppText variant="caption" color={theme.colors.muted} style={styles.cardHint}>{hint}</AppText>
      ) : null}
      {children}
    </View>
  );
}

/* ── En-tête de section (§18.2-3) ─────────────────────────────────────────── */

/**
 * §18.2-3 : « chaque section commence par un `SectionHeader` — pas de titre
 * libre ». Avant ce composant, chaque écran fabriquait le sien : une taille,
 * une graisse et une marge différentes à chaque fois.
 *
 * Le niveau typographique est FIGÉ dans le composant : `title` (h3)
 * au-dessus, `hint` (caption) en dessous. Un appelant ne choisit pas la
 * hiérarchie, sinon ce n'est plus un système.
 *
 * `action` reste optionnel et cadré à droite (miroir en RTL par `row-reverse`)
 * : c'est le seul ornement autorisé — « voir tout », pas un bouton quelconque.
 */
export function SectionHeader({
  title,
  hint,
  action,
  style,
}: {
  title: string;
  /** Phrase d'intention sous le titre. */
  hint?: string;
  /** Lien « voir tout » — seul ornement autorisé. */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          gap: theme.space[1],
          paddingBottom: theme.space[1],
          // RTL : l'action passe à gauche, le texte à droite.
          flexDirection: theme.isRTL ? 'row-reverse' : 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        },
        style,
      ]}
    >
      {/* 14/11 (rythme) : titre ↔ phrase d'intention = `RHYTHM.inline` (était 2, collé). */}
      <View style={{ flex: 1, gap: RHYTHM.inline }}>
        <AppText variant="h3" accessibilityRole="header" color={theme.colors.ink}>
          {title}
        </AppText>
        {hint ? (
          <AppText variant="caption" color={theme.colors.muted}>
            {hint}
          </AppText>
        ) : null}
      </View>
      {action ? <View style={{ flexShrink: 1, maxWidth: '45%' }}>{action}</View> : null}
    </View>
  );
}

/* ── Ligne clé / valeur (diagnostic) ───────────────────────────────────────── */

export function KeyValue({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.kv,
        {
          borderTopColor: theme.colors.line,
          // En arabe, le libellé part à droite et la valeur à gauche.
          flexDirection: rowDirectionFor(theme.isRTL),
        },
      ]}
    >
      <AppText variant="caption" color={theme.colors.muted}>{label}</AppText>
      <AppText
        variant="captionStrong"
        style={[styles.kvValue, { textAlign: theme.isRTL ? 'left' : 'right' }]}
      >
        {value}
      </AppText>
    </View>
  );
}

/* ── Sélecteur segmenté ───────────────────────────────────────────────────── */

export interface SegmentedOption<T extends string> { value: T; label: string }

export function Segmented<T extends string>({
  options, value, onChange, label,
}: { options: SegmentedOption<T>[]; value: T; onChange: (next: T) => void; label?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.segmentedBlock}>
      {label ? <AppText variant="caption" color={theme.colors.muted}>{label}</AppText> : null}
      <View style={[styles.segmented, { borderColor: theme.colors.lineControl, borderRadius: theme.radius.control }]}>
        {options.map((option, index) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(option.value)}
              style={[
                styles.segment,
                {
                  minHeight: theme.geometry.minTarget,
                  // Segment choisi : violet clair en mode clair ; surface sombre nette en mode sombre.
                  backgroundColor: active
                    ? (theme.mode === 'dark' ? theme.colors.surface : theme.colors.accentSoft)
                    : 'transparent',
                  // Le séparateur suit le côté de la lecture, pas la gauche.
                  [theme.isRTL ? 'borderRightWidth' : 'borderLeftWidth']:
                    index === 0 ? 0 : StyleSheet.hairlineWidth,
                  [theme.isRTL ? 'borderRightColor' : 'borderLeftColor']: theme.colors.lineControl,
                },
              ]}
            >
              <AppText
                variant="label"
                color={active ? (theme.mode === 'dark' ? theme.colors.ink : theme.colors.onAccentSoft) : theme.colors.ink}
                align="center"
              >
                {option.label}
              </AppText>
              {active ? (
                <View
                  pointerEvents="none"
                  testID={`segment-indicator-${option.value}`}
                  style={[
                    styles.segmentIndicator,
                    { backgroundColor: theme.mode === 'dark' ? theme.colors.ink : theme.colors.action },
                  ]}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ── Boutons ───────────────────────────────────────────────────────────────── */

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** Pictogramme posé avant le libellé (ex. logo Google). */
  leading?: ReactNode;
  /** `busy` = action en cours : le bouton le DIT au lieu de rester muet. */
  busy?: boolean;
  disabled?: boolean;
  /**
   * `main`     : CTA principal ENCRE (`action`, noir — blanc en mode sombre) :
   *              se connecter, valider un formulaire, continuer. Plus de bleu (18/11).
   * `commerce` : CTA d'ACHAT jaune « Za. » #FBB80F, libellé noir — ajouter au
   *              panier, Commander, payer, confirmer la commande. Toujours COURT
   *              (voir `PurchaseBar`) : le jaune reste ≤ 4 % de l'écran.
   * `solid`    : bouton plein encre (défaut).
   * `quiet`    : bouton secondaire à contour.
   * `danger`   : action destructrice (supprimer, retirer, se déconnecter) —
   *              contour et libellé ROUGES (`status.danger.fg`), fond `canvas`.
   */
  tone?: 'main' | 'commerce' | 'solid' | 'quiet' | 'danger';
  /**
   * Pleine largeur du conteneur (Q8). Sans cette option, un bouton ne se
   * dimensionnait qu'à son texte : deux boutons côte à côte sortaient avec
   * deux largeurs différentes, et un écran entier gardait un bouton rétréci au
   * milieu. C'est exactement le défaut de « centrage et de gabarit » signalé.
   */
  block?: boolean;
  /** Laisse le parent décider (ex. `flex: 1` dans une rangée). */
  style?: StyleProp<ViewStyle>;
  /** Contexte lu par le lecteur d'écran (ex. « passer à la caisse »). */
  accessibilityHint?: string;
  /**
   * `lg` : 48 pt de haut, libellé 16 — les écrans de connexion (référence
   * Zalando). `md` (défaut) : gabarit compact du reste de l'application.
   */
  size?: 'md' | 'lg';
  testID?: string;
}

/** Épaisseur du contour des boutons « quiet » (référence : contour net, pas un filet). */
export const BUTTON_OUTLINE_WIDTH = 2;

/**
 * Rôles (maquette v2 approuvée le 18/11/2026 — plus aucun bleu) :
 *   • `main`     : ENCRE pleine (`action`), CTA principal hors achat : se connecter, valider.
 *   • `commerce` : JAUNE #FBB80F, libellé noir — UNIQUEMENT l'achat (panier, Commander, payer).
 *   • `solid`    : défaut — fond encre (`ink`), libellé `canvas` (noir/blanc,
 *                  inversés en mode sombre), `secondary` quand on appuie.
 *   • `quiet`    : bouton secondaire — fond `canvas`, contour et libellé `ink`.
 *   • `danger`   : même gabarit que `quiet`, contour et libellé ROUGES (14/11) —
 *                  jamais plein : le seul bouton plein coloré reste le jaune d'achat.
 * Désactivé : même forme, opacité réduite. Occupé : le cercle d'attente prend
 * la place du pictogramme de tête, dans la couleur du libellé.
 */
export function Button({ label, onPress, busy = false, disabled = false, tone = 'solid', block = false, style, accessibilityHint, testID, leading, size = 'md' }: ButtonProps) {
  const theme = useTheme();
  const large = size === 'lg';
  const labelVariant = large ? 'bodyStrong' : 'button';
  // Libellé plafonné : le bouton garde sa hauteur même en très grande police.
  const labelScale = large ? 1.3 : undefined;
  const blocked = busy || disabled;
  const danger = tone === 'danger';
  const quiet = tone === 'quiet' || danger;
  const main = tone === 'main';
  const commerce = tone === 'commerce';
  const commerceYellow = COMMERCE.action;
  const commercePressed = COMMERCE.actionPressed;
  const dangerInk = theme.status.danger.fg;
  const labelColor = commerce ? COMMERCE.onAction : danger ? dangerInk : quiet ? theme.colors.ink : main ? theme.colors.onAction : theme.colors.canvas;
  // Attente visible DANS le bouton (v10.8, commande du propriétaire : « Animated Logo
  // Loader — الديناميكي للعلامة وقت عملية كبيرة كيما الدفع ») : l'œil qui regarde
  // remplace le pictogramme de tête — plus aucun cercle qui tourne dans l'app.
  const lead = busy
    ? <BrandEyeLoader size={22} testID={testID ? `${testID}-busy` : undefined} />
    : leading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        block ? { alignSelf: 'stretch' } : null,
        {
          minHeight: large ? theme.geometry.controlHeight : Math.max(theme.chrome.button, theme.geometry.minTarget),
          // Système de boutons : pastille compacte (CTA), contour encre épais en mode « quiet ».
          borderRadius: theme.radius.cta,
          borderWidth: quiet ? BUTTON_OUTLINE_WIDTH : StyleSheet.hairlineWidth,
          backgroundColor: quiet
            ? theme.colors.canvas
            : commerce
              ? (pressed ? commercePressed : commerceYellow)
              : main
                ? (pressed ? theme.colors.actionHover : theme.colors.action)
                : (pressed ? theme.colors.secondary : theme.colors.ink),
          borderColor: danger ? dangerInk : quiet ? theme.colors.ink : commerce ? commerceYellow : main ? theme.colors.action : theme.colors.ink,
          opacity: disabled && !busy ? theme.opacity.disabled : pressed && quiet ? theme.opacity.dimmed : 1,
        },
        style,
      ]}
    >
      {lead ? (
        // Pictogramme (ex. logo Google) posé avant le libellé, dans le sens de lecture.
        <View style={[styles.leadingRow, { flexDirection: rowDirectionFor(theme.isRTL) }]}>
          {lead}
          <AppText variant={labelVariant} color={labelColor} align="center" maxFontSizeMultiplier={labelScale}>
            {label}
          </AppText>
        </View>
      ) : (
        <AppText variant={labelVariant} color={labelColor} align="center" maxFontSizeMultiplier={labelScale}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

/**
 * Barre d'ACHAT (maquette v2 du 18/11/2026) : le montant à gauche (légende discrète
 * + prix en gras), un bouton jaune COURT à droite (`COMMERCE.compactWidth`). Un CTA
 * jaune pleine largeur couvrait ≈ 6 % de l'écran ; ce gabarit le garde sous 4 %.
 * Sans montant, le bouton reste court et se cale en fin de ligne.
 */
const CART_PURCHASE_TONE = "commerce" as const;

export function PurchaseBar({ amount, caption, note, aside, stacked = false, style, testID, ...button }: Omit<ButtonProps, 'tone' | 'block' | 'size'> & {
  /** Montant déjà formaté (jamais inventé : absent ⇒ rien à gauche). */
  amount?: string | null;
  /** Légende au-dessus du montant (« Total »). */
  caption?: string;
  /** Mention sous le montant (« TVA incluse »). */
  note?: string;
  /** Le panier met le montant et le CTA sur deux rangées pour éviter la troncature. */
  stacked?: boolean;
  /** Contenu libre à gauche à la place du montant (ex. bloc prix Lens). */
  aside?: ReactNode;
}) {
  const theme = useTheme();
  if (stacked) return (
    <View style={[styles.buyStack, style]} testID={testID ? `${testID}-bar` : undefined}>
      {aside ?? (amount ? <View style={[styles.buyTotalRow, { flexDirection: rowDirectionFor(theme.isRTL) }]}>
        <View style={styles.buyTotalTitle}>
          {caption ? <AppText variant="bodyStrong">{caption}</AppText> : null}
          {note ? <AppText variant="caption" color={theme.colors.muted}>{note}</AppText> : null}
        </View>
        <AppText variant="h3" color={theme.colors.ink} testID={testID ? `${testID}-amount` : undefined}>{amount}</AppText>
      </View> : null)}
      <Button {...button} testID={testID} tone={CART_PURCHASE_TONE} size="lg" block />
    </View>
  );
  const left = aside ?? (amount ? (
    <View style={styles.buyAmount}>
      {caption ? <AppText variant="caption" color={theme.colors.muted} numberOfLines={1}>{caption}</AppText> : null}
      <AppText variant="h3" color={theme.colors.ink} numberOfLines={1} maxFontSizeMultiplier={1.15} testID={testID ? `${testID}-amount` : undefined}>{amount}</AppText>
      {note ? <AppText variant="caption" color={theme.colors.muted} numberOfLines={1}>{note}</AppText> : null}
    </View>
  ) : null);
  return (
    <View style={[styles.buyBar, { flexDirection: rowDirectionFor(theme.isRTL) }, style]} testID={testID ? `${testID}-bar` : undefined}>
      <View style={styles.buyLeft}>{left}</View>
      <Button {...button} testID={testID} tone={CART_PURCHASE_TONE} size="lg" style={styles.buyButton} />
    </View>
  );
}

/**
 * Groupe d’actions qui ne laisse pas les libellés localisés déborder : rangée
 * de même largeur en espace confortable, pile pleine largeur sur mobile.
 */
export function ResponsiveActionGroup({ children, style, testID }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const direction = actionDirectionFor(responsiveMetricsFor(width).breakpoint, theme.isRTL);

  return (
    <View
      testID={testID}
      style={[styles.actionGroup, { flexDirection: direction, gap: theme.space[1] }, style]}
    >
      {Children.map(children, (child) => child == null ? null : (
        <View style={direction === 'row' ? styles.actionItemRow : styles.actionItem}>
          {child}
        </View>
      ))}
    </View>
  );
}

/* ── Ligne de réglage et ligne de navigation ───────────────────────────────── */

export interface LinkRowProps {
  label: string;
  /** Détail court à droite du libellé (compteur, statut). */
  value?: string;
  onPress: () => void;
  /** Nom d'icône Ionicons. */
  icon?: string;
  /** `danger` pour une action destructrice (supprimer un favori, une adresse). */
  tone?: 'default' | 'danger';
}

/** Ligne cliquable d'un menu : icône, libellé, valeur éventuelle, chevron. */
export function LinkRow({ label, value, onPress, icon, tone = 'default', testID }: LinkRowProps & { testID?: string }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.linkRow,
        {
          flexDirection: rowDirectionFor(theme.isRTL),
          minHeight: theme.geometry.minTarget,
          borderTopColor: theme.colors.line,
          opacity: pressed ? theme.opacity.subtle : 1,
        },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon as keyof typeof Ionicons.glyphMap}
          size={theme.iconSize.sm}
          color={tone === 'danger' ? theme.status.danger.fg : theme.colors.ink}
          accessibilityElementsHidden
        />
      ) : null}
      <AppText variant="body" color={tone === 'danger' ? theme.status.danger.fg : undefined} style={styles.linkLabel}>
        {label}
      </AppText>
      {value ? <AppText variant="caption" color={theme.colors.muted}>{value}</AppText> : null}
      <Ionicons
        name={theme.isRTL ? 'chevron-back' : 'chevron-forward'}
        size={theme.iconSize.sm}
        color={theme.colors.muted}
        accessibilityElementsHidden
      />
    </Pressable>
  );
}

export function ToggleRow({ label, value, onChange, disabled = false }: {
  label: string; value: boolean; onChange: (next: boolean) => void; disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.linkRow, { flexDirection: rowDirectionFor(theme.isRTL), borderTopColor: theme.colors.line, minHeight: theme.geometry.minTarget }]}>
      <AppText variant="body" style={styles.linkLabel}>{label}</AppText>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        accessibilityRole="switch"
        accessibilityLabel={label}
        trackColor={{ false: theme.colors.lineControl, true: theme.colors.accent }}
        thumbColor={theme.colors.surface}
      />
    </View>
  );
}

/* ── Champ de saisie (liens marchands, phase P3) ───────────────────────────── */

/** Épaisseur du contour d'un champ qui a le focus. */
export const FIELD_FOCUS_WIDTH = 2;

type FocusHandler = NonNullable<TextInputProps['onFocus']>;
type BlurHandler = NonNullable<TextInputProps['onBlur']>;

/**
 * Habillage COMMUN de tous les champs de saisie (`Field`, commentaire…) :
 *   • fond blanc (`canvas`) — les formulaires sont blancs dans l'identité ;
 *   • contour gris de contrôle au repos (`lineControl`, ≥ 3:1 sur blanc) ;
 *   • contour VIOLET épaissi au focus (`focus`), curseur et poignées violets ;
 *   • non éditable : fond `disabled`, texte `muted`.
 * La taille extérieure ne bouge jamais : le contour plus épais du focus est
 * compensé dans le padding (`inset`), le texte ne saute donc pas.
 */
export function useFieldChrome({ onFocus, onBlur, editable = true }: {
  onFocus?: FocusHandler;
  onBlur?: BlurHandler;
  editable?: boolean;
} = {}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const active = focused && editable;
  const borderWidth = active ? FIELD_FOCUS_WIDTH : StyleSheet.hairlineWidth;
  return {
    focused: active,
    inset: borderWidth - StyleSheet.hairlineWidth,
    style: {
      color: editable ? theme.colors.ink : theme.colors.muted,
      backgroundColor: editable ? theme.colors.canvas : theme.colors.disabled,
      borderColor: active ? theme.colors.focus : theme.colors.lineControl,
      borderWidth,
    },
    inputProps: {
      placeholderTextColor: theme.colors.muted,
      // Android : la sélection est un aplat — on la veut translucide ; iOS
      // dérive lui-même la transparence depuis la teinte pleine.
      selectionColor: Platform.OS === 'android' ? theme.colors.selection : theme.colors.focus,
      cursorColor: theme.colors.focus,
      selectionHandleColor: theme.colors.focus,
      onFocus: ((event) => { setFocused(true); onFocus?.(event); }) as FocusHandler,
      onBlur: ((event) => { setFocused(false); onBlur?.(event); }) as BlurHandler,
    },
  };
}

export function Field(props: TextInputProps & { label?: string }) {
  const theme = useTheme();
  const { label, style, onFocus, onBlur, ...rest } = props;
  const chrome = useFieldChrome({ onFocus, onBlur, editable: rest.editable !== false });
  return (
    <View style={styles.segmentedBlock}>
      {label ? <AppText variant="caption" color={theme.colors.muted}>{label}</AppText> : null}
      <TextInput
        {...chrome.inputProps}
        {...rest}
        accessibilityLabel={rest.accessibilityLabel ?? label}
        style={[
          theme.text('body'),
          {
            ...chrome.style,
            borderRadius: theme.radius.control,
            minHeight: theme.geometry.controlHeight,
            paddingHorizontal: TEXT_FRAME.inputHorizontal - chrome.inset,
            paddingVertical: TEXT_FRAME.inputVertical - chrome.inset,
            textAlignVertical: rest.multiline ? 'top' : 'center',
            ...webDirection(theme.isRTL),
          },
          style,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  leadingRow: { alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: RHYTHM.tight },
  buyStack: { gap: 8 },
  buyTotalRow: { flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  buyTotalTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 },
  buyBar: { alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  buyLeft: { flex: 1, minWidth: 0 },
  buyAmount: { gap: 2 },
  buyButton: { minWidth: COMMERCE.compactWidth, paddingHorizontal: 20 },
  drawerScrim: { flex: 1, backgroundColor: veil(0.45) },
  drawerPanel: {
    position: 'absolute', top: 0, bottom: 0,
    paddingHorizontal: 16, gap: 4,
    borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth,
  },
  drawerItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  linkLabel: { flex: 1 },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  actionGroup: { alignItems: 'stretch' },
  actionItem: { alignItems: 'stretch' },
  actionItemRow: { flex: 1, minWidth: 0, alignItems: 'stretch' },
  card: { gap: 8, borderWidth: StyleSheet.hairlineWidth },
  cardHint: { marginBottom: 2 },
  kv: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    gap: 12, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth,
  },
  kvValue: { flexShrink: 1 },
  segmentedBlock: { gap: 6 },
  segmented: { flexDirection: 'row', borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  /** Filet d'onglet actif : posé en absolu, il ne déplace pas le libellé. */
  segmentIndicator: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
});

/* ── Tiroir latéral (menu) ─────────────────────────────────────────────────── */

/**
 * Un tiroir — pas une bibliothèque, pas un « au cas où » : il sert au menu
 * latéral de l'application.
 *
 * Choix délibéré : `Animated` de React Native, PAS Reanimated. Reanimated
 * exige un greffon Babel que ce projet n'a pas (pas de `babel.config.js`) ;
 * l'ajouter pour une seule animation serait une dépendance de plus et une
 * source de panne à la construction. `Animated` est déjà là, tourne sur le
 * thread natif, et respecte `theme.motion.reduced`.
 *
 * Le tiroir sort du bord de DÉPART (`start`), pas de la gauche : en arabe,
 * l'interface se lit de droite à gauche, et un menu qui sort de la gauche
 * arrive « de derrière » la lecture.
 */
export interface DrawerProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Bord d'où sort le tiroir. */
  side?: 'start' | 'end';
  surfaceColor?: string;
}

export function Drawer({ visible, onClose, children, side = 'start', surfaceColor }: DrawerProps) {
  const theme = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const reduced = theme.motion.reduced === 0;
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reduced ? 0 : theme.motion.standard,
      useNativeDriver: true,
    }).start(({ finished }) => {
      // Démontage APRÈS la sortie : couper le Modal trop tôt tronque l'animation.
      if (finished && !visible) setMounted(false);
    });
  }, [progress, reduced, theme.motion.standard, visible]);

  const width = Math.min(320, Dimensions.get('window').width * 0.82);
  const fromStart = (side === 'start') === theme.isRTL ? 'right' : 'left';
  const offset = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [fromStart === 'left' ? -width : width, 0],
  });

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[styles.drawerScrim, { opacity: progress }]}
          accessibilityElementsHidden
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.drawerPanel,
            {
              width,
              backgroundColor: surfaceColor ?? theme.colors.canvas,
              borderLeftColor: theme.colors.line,
              borderRightColor: theme.colors.line,
              paddingTop: insets.top + theme.space[3],
              paddingBottom: insets.bottom + theme.space[3],
              [fromStart === 'left' ? 'left' : 'right']: 0,
              transform: [{ translateX: offset }],
            },
          ]}
          accessibilityViewIsModal
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Une entrée de tiroir : cible tactile pleine, état désactivé EXPLIQUÉ. */
export function DrawerItem({
  icon, label, hint, onPress, active = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint?: string;
  onPress: () => void;
  active?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.drawerItem,
        {
          flexDirection: rowDirectionFor(theme.isRTL),
          minHeight: theme.geometry.minTarget,
          backgroundColor: active ? theme.colors.surface : 'transparent',
          borderRadius: theme.radius.control,
          opacity: pressed ? theme.opacity.subtle : 1,
        },
      ]}
    >
      <Ionicons
        name={icon}
        size={theme.iconSize.md}
        color={active ? theme.colors.accentText : theme.colors.ink}
        accessibilityElementsHidden
      />
      {/* 14/11 (rythme) : titre ↔ phrase d'intention = `RHYTHM.inline` (était 2, collé). */}
      <View style={{ flex: 1, gap: RHYTHM.inline }}>
        <AppText variant="label" color={theme.colors.ink}>{label}</AppText>
        {hint ? <AppText variant="caption" color={theme.colors.muted}>{hint}</AppText> : null}
      </View>
      <Ionicons
        name={theme.isRTL ? 'chevron-back' : 'chevron-forward'}
        size={theme.iconSize.sm}
        color={theme.colors.muted}
        accessibilityElementsHidden
      />
    </Pressable>
  );
}
