/**
 * StatusBadge — primitive du design system ZAYROVI.
 *
 * Primitive d'interface du back office, déplacée telle quelle depuis client/src/admin/components.tsx
 * (P3/T2) : le moteur ne définit plus ses propres composants, il les réexporte depuis la couche
 * client/src/design/. Markup et classes inchangés — le style reste dans admin/admin.css, la couche
 * d'application unique sans aucun littéral de couleur.
 *
 * P2 — لمسة الترحيل الأولى (05/12، السبب التشغيلي المسجل من أدلة الإنتاج 04/12: الشارات
 * ظهرت فرنسية داخل شل عربي): العناوين أصبحت ثنائية [fr, ar] وتُرسم بلغة المكتب
 * (OfficeLanguageContext — يزوّدها BackOfficeSession من مبدّل الشل نفسه). خارج
 * المزوّد الافتراضي fr كما كان (الأسطح القديمة بلا رجوع). لا تغيير في الأنغام
 * ولا في الmarkup — الحالة المجهولة تُرسم كما تصل حرفياً.
 */
import React, { useContext } from 'react';
import { OfficeLanguageContext } from '../../admin/back-office/OfficeLocale';

const statusLabels: Record<string, [string, string]> = {
  ACTIVE: ['Actif', 'نشط'], INACTIVE: ['Inactif', 'موقوف'], DRAFT: ['Brouillon', 'مسودة'], SCHEDULED: ['Programmé', 'مبرمج'], COMPLETED: ['Terminé', 'منتهي'], ARCHIVED: ['Archivé', 'مؤرشف'],
  PUBLISHED: ['Publié', 'منشور'], EXPIRED: ['Expiré', 'منتهي الصلاحية'], AVAILABLE: ['Disponible', 'متوفر'], LIMITED: ['Limité', 'محدود'], OUT_OF_STOCK: ['Épuisé', 'نفد'],
  CREATED: ['Créée', 'منشأ'], AWAITING_DEPOSIT: ['Acompte attendu', 'انتظار العربون'], AWAITING_PAYMENT_VERIFICATION: ['Vérification paiement', 'انتظار تحقق الدفع'],
  CONFIRMED: ['Confirmée', 'مؤكد'], PREPARING: ['En préparation', 'قيد التحضير'], SHIPPED: ['Expédiée', 'مُشحن'], IN_TRANSIT: ['En transit', 'في الطريق'],
  OUT_FOR_DELIVERY: ['En livraison', 'في التوصيل'], DELIVERED: ['Livrée', 'مُسلّم'], CANCELLED: ['Annulée', 'ملغى'], PAID: ['Payé', 'مسدد'],
  PENDING: ['En attente', 'قيد الانتظار'], PENDING_VERIFICATION: ['À vérifier', 'ينتظر التحقق'], PARTIALLY_PAID: ['Partiellement payé', 'مسدد جزئياً'], IN_REVIEW: ['En cours', 'قيد المراجعة'], QUOTED: ['Devis envoyé', 'عرض مُرسل'], REJECTED: ['Refusée', 'مرفوض'], FAILED: ['Échoué', 'فاشل'], REFUNDED: ['Remboursé', 'مُسترد'], RETURNED: ['Retourné', 'مُرجَع'],
  STANDARD: ['Standard', 'عادي'], EXPRESS: ['Express', 'سريع'], SUPER_ADMIN: ['Super Admin', 'Super Admin'], ADMIN: ['Admin', 'Admin'], CONTENT_MANAGER: ['Contenu', 'محتوى'], ORDER_MANAGER: ['Commandes', 'طلبات'],
  // حالات العربون (dépôt)
  NONE: ['—', '—'], SUBMITTED: ['Preuve reçue', 'إثبات مُستلم'], VERIFIED: ['Prix confirmé', 'سعّر مؤكد'], PENDING_MANUAL: ['À vérifier manuellement', 'ينتظر تحقق يدوي'],
  PROCESSING: ['Extraction en cours', 'استخراج جار'], REVIEW: ['En révision', 'قيد المراجعة'], QUEUED: ['En file', 'في الصف'], PARTIAL: ['Partiel', 'جزئي'],
  EXTRACTED: ['Extrait', 'مُستخرج'], NEEDS_REVIEW: ['À vérifier', 'ينتظر التحقق'], NOT_STARTED: ['Non démarré', 'لم يبدأ'],
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const lang = useContext(OfficeLanguageContext);
  const t = (fr: string, ar: string) => (lang === 'ar' ? ar : fr);
  const normalized = String(status || '').toUpperCase();
  const tone = ['ACTIVE','PAID','DELIVERED','PUBLISHED','AVAILABLE','COMPLETED','QUOTED','VERIFIED','EXTRACTED','CONFIRMED'].includes(normalized) ? 'success'
    : ['CANCELLED','FAILED','OUT_OF_STOCK','ARCHIVED','EXPIRED','BLOCKED','REJECTED'].includes(normalized) ? 'danger'
      : ['SCHEDULED','AWAITING_DEPOSIT','AWAITING_PAYMENT_VERIFICATION','PENDING','PENDING_VERIFICATION','PENDING_MANUAL','LIMITED','EXPRESS','QUEUED','PROCESSING','PARTIAL','REVIEW','NEEDS_REVIEW'].includes(normalized) ? 'warning' : 'neutral';
  const pair = statusLabels[normalized];
  return <span className={`status-badge status-badge--${tone}`}>{pair ? t(pair[0], pair[1]) : String(status || '')}</span>;
};
