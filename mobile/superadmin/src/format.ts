/** Formateurs de l'écran de session (heure à la seconde, libellés FR). */

export function timeLabel(date: Date): string {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function dateLabel(date: Date): string {
  const raw = date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
