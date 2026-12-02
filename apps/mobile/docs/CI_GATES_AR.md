# بوابات CI الموبايل — كيف تُقرأ وماذا نفعل عند الفشل

_آخر تحديث: 26/11/2026 (جولة ZWS-01 ج2+3)._

## الworkflows التي تلمس هذا المجلد

| Workflow | يشتغل متى | الخطوات | المخرج |
|---|---|---|---|
| `Mobile — APK Android (démo)` | أي لمسة تحت `apps/mobile/**` | audit-gate → tokens:check → typecheck → `npm test` → `npm run test:ui` → بناء APK demo موقّع debug | artifact `ZAYROVI-demo-apk` |
| `Mobile — ZAYROVI app` | أي لمسة تحت `apps/mobile/**` | نفس البوابة (بنسخة قياس الحجم) | قياسات + تحقّق |
| `Super Admin APK (React Native)` | لمسة تحت `mobile/superadmin/**` | typecheck + اختبارات كونسول Super Admin | APK Super Admin |

## بروتوكول فشل «Tests composants» (test:ui)

1. نشغّل محلياً نفس الأمر في نفس المجلد: `npm run test:ui` — ولمرّة ببيئة CI: `CI=true npm run test:ui`.
2. إذا عدّى محلياً مرّتين والفشل في CI فقط = **نفاذية العدّاء** (runner) — لا نغيّر كود بلا دليل؛
   نعيد إطلاق البناء بلمسة حقيقية (توثيق أو إصلاح) تحت `apps/mobile/**`.
3. إذا فشل محلياً: نصلح في هذا المجلد قبل أي رفع — البوابة ما تنجمش تتفادى.

## سجل النفاذيات المُعاد إطلاقها

- 01/12 (ba6c376): test:ui فشل مرتين متتاليتين على العدّاء — 506/506 محلياً → إعادة إطلاق ✓ (démo + ZAYROVI app خضرا).
- 02/12 (5fdf5be): نفس النمط على لفّة وثائقية فقط (صفر تغيير apps/mobile) — تحقّق محلي 506/506 مرة ثالثة → إعادة إطلاق.

## قاعدة الأمان (ما تتغيرش بلا قرار مالك)

- `audit-gate.mjs` يمنع أي advisory high/critical غير مُراجَع؛ الاستثناءات فقط في
  `security/audit-allowlist.json` بمهلة انتهاء — للadvisories **بلا إصلاح منشور** فقط.
- advisory له إصلاح خارج المدى المعلَن (مثل `tar` GHSA-25mm-r35j-6hgm: الإصلاح 8.0.x
  بينما `@capacitor/cli` تعلن `^7.5.3`) يُحلّ بـ**override مُراجَع ومُوثّق** في الجذر،
  ماشي بallowlist.
