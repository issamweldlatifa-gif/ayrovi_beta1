# -*- coding: utf-8 -*-
# اعتماد العرض 10: glyphs السبرايت بدل الإيموجي في v6 + حارس CI
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8').write(s)

# ── 1) tiles.tsx ──
p = 'client/src/admin/v6/tiles.tsx'
src = rd(p)

old = "import React, { useEffect, useRef, useState } from 'react';"
assert old in src
src = src.replace(old, """import React, { useEffect, useRef, useState } from 'react';
// اعتماد العرض 10 (04/12): chrome وبلاطات v6 بأيقونات السبرايت الموحد — صفر إيموجي (حارس CI).
import { ArrowDown, Bell, Check, Eye, LayoutGrid, Loader2, LogOut, Lock, Pencil, Plus, RefreshCw, Search, Trash2, X } from '../../components/QatafoIcons';""")

old = "        🔍 <span>{lang === 'ar' ? 'قلّب في الشاشات والأوامر…' : 'Rechercher écrans, actions…'}</span><kbd>Ctrl K</kbd>"
assert old in src
src = src.replace(old, "        <Search size={14} /> <span>{lang === 'ar' ? 'قلّب في الشاشات والأوامر…' : 'Rechercher écrans, actions…'}</span><kbd>Ctrl K</kbd>")

old = "          🔔{notifications ? <span"
assert old in src
src = src.replace(old, "          <Bell size={16} />{notifications ? <span")

# زر إغلاق الشجرة الجانبية + المودال: ✕ (تحكم) → glyph X
old = "          <button onClick={onClose} style={{ marginInlineStart: 'auto', color: 'var(--zc-muted)', fontSize: 16 }}>✕</button>"
assert old in src
src = src.replace(old, "          <button onClick={onClose} aria-label=\"close\" style={{ marginInlineStart: 'auto', color: 'var(--zc-muted)', display: 'grid', placeItems: 'center' }}><X size={15} /></button>")

old = "        <button onClick={onClose} style={{ marginInlineStart: 'auto', color: 'var(--zc-muted)', fontSize: 15 }}>✕</button>"
assert old in src
src = src.replace(old, "        <button onClick={onClose} aria-label=\"close\" style={{ marginInlineStart: 'auto', color: 'var(--zc-muted)', display: 'grid', placeItems: 'center' }}><X size={14} /></button>")

# ZcTable: أيقونة الإجراء ReactNode (glyphs) بدل نص إيموجي
old = "  rowActions?: { action: string; title: string; icon: string; onRun: (id: string) => void }[];"
assert old in src
src = src.replace(old, "  rowActions?: { action: string; title: string; icon: React.ReactNode; onRun: (id: string) => void }[];")

# ZcEmpty: icon يقبل ReactNode
old = "export const ZcEmpty: React.FC<{ icon?: string; text: string }> = ({ icon = '∅', text }) => ("
assert old in src
src = src.replace(old, "export const ZcEmpty: React.FC<{ icon?: React.ReactNode; text: string }> = ({ icon = '∅', text }) => (")
wr(p, src)

# ── 2) V6Workspace.tsx ──
p = 'client/src/admin/v6/V6Workspace.tsx'
src = rd(p)

old = "          <button className=\"zc-btn g sm\" onClick={() => { setTick((x) => x + 1); }}>⟳</button>"
assert old in src
src = src.replace(old, "          <button className=\"zc-btn g sm\" aria-label=\"refresh\" onClick={() => { setTick((x) => x + 1); }}><RefreshCw size={13} /></button>")

old = "<ZcEmpty icon=\"🧭\" text={t('هذا القسم غير معروف للجلسة — رجعنا لمركز القيادة.', 'Section inconnue de la session — retour au centre de pilotage.')}"
assert old in src
src = src.replace(old, "<ZcEmpty icon={<Info size={18} />} text={t('هذا القسم غير معروف للجلسة — رجعنا لمركز القيادة.', 'Section inconnue de la session — retour au centre de pilotage.')}")

old = "              🛡 {t('أمان الحساب (2FA)', 'Sécurité du compte (2FA)')}"
assert old in src
src = src.replace(old, "              <Lock size={13} /> {t('أمان الحساب (2FA)', 'Sécurité du compte (2FA)')}")

old = "              ⏻ {t('خروج', 'Se déconnecter')}"
assert old in src
src = src.replace(old, "              <LogOut size={13} /> {t('خروج', 'Se déconnecter')}")

old = "              <span>⌘</span>"
assert old in src
src = src.replace(old, "              <Search size={14} />")

# استيراد glyphs
old = "import React, { useCallback, useEffect, useMemo, useState } from 'react';"
assert old in src
src = src.replace(old, """import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Info, Lock, LogOut, RefreshCw, Search } from '../../components/QatafoIcons';""")
wr(p, src)

# ── 3) ZcV6ResourceScreen.tsx ──
p = 'client/src/admin/v6/ZcV6ResourceScreen.tsx'
src = rd(p)

old = " *   · حالات صادقة: سكيليتون (عقد 420ms) · ∅ فارغ · ✕ HTTP · 🔒 صلاحية بالاسم."
assert old in src
src = src.replace(old, " *   · حالات صادقة: سكيليتون (عقد 420ms) · ∅ فارغ · ✕ HTTP · صلاحية مرفوضة بالاسم (حارس CI: صفر إيموجي).")

old = "      if (descriptor.actions.includes('view')) actions.push({ action: 'view', title: 'view', icon: '👁', onRun:"
assert old in src
src = src.replace(old, "      if (descriptor.actions.includes('view')) actions.push({ action: 'view', title: 'view', icon: <Eye size={12} />, onRun:")

old = "      if (descriptor.actions.includes('edit') && may('edit', true)) actions.push({ action: 'edit', title: 'edit', icon: '✎', onRun:"
assert old in src
src = src.replace(old, "      if (descriptor.actions.includes('edit') && may('edit', true)) actions.push({ action: 'edit', title: 'edit', icon: <Pencil size={12} />, onRun:")

old = "      if (descriptor.actions.includes(action)) actions.push({ action, title: action, icon: action === 'delete' ? '🗑' : action === 'export' ? '⇩' : '✓', onRun:"
assert old in src
src = src.replace(old, "      if (descriptor.actions.includes(action)) actions.push({ action, title: action, icon: action === 'delete' ? <Trash2 size={12} /> : action === 'export' ? <ArrowDown size={12} /> : <Check size={12} />, onRun:")

old = "<ZcEmpty icon=\"🧩\" text={t('هذا السطح مخصص بمنطق خاص (ويزارد/استوديو/محرك)"
assert old in src
src = src.replace(old, "<ZcEmpty icon={<LayoutGrid size={18} />} text={t('هذا السطح مخصص بمنطق خاص (ويزارد/استوديو/محرك)")

old = " }}>＋ {t('جديد', 'Nouveau')}</button>"
assert old in src
src = src.replace(old, " }}><Plus size={12} /> {t('جديد', 'Nouveau')}</button>")

old = "            <button className=\"zc-btn g sm\" onClick={() => void load(page)}>⟳</button>"
assert old in src
src = src.replace(old, "            <button className=\"zc-btn g sm\" aria-label=\"refresh\" onClick={() => void load(page)}><RefreshCw size={13} /></button>")

old = "        title={modal?.kind === 'create' ? `＋ ${descriptor.label}` : modal?.kind === 'edit' ? `✎ ${descriptor.label}` : descriptor.label}"
assert old in src
src = src.replace(old, "        title={modal?.kind === 'create' ? `${descriptor.label} — ${t('جديد', 'Nouveau')}` : modal?.kind === 'edit' ? `${descriptor.label} — ${t('تعديل', 'Modification')}` : descriptor.label}")

old = "import { adminApi } from '../api';"
assert old in src
src = src.replace(old, """import { adminApi } from '../api';
import { ArrowDown, Check, Eye, LayoutGrid, Pencil, Plus, RefreshCw, Trash2 } from '../../components/QatafoIcons';""")
wr(p, src)

print('glyph upgrade done')
