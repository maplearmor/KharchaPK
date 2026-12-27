import React, { useState } from 'react';
import { Type, CheckCircle2, Globe, ArrowLeftRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { URDU_PREVIEW_SAMPLES, URDU_FONT_ASSETS } from '../utils/typography';

export const UrduTypographyView: React.FC = () => {
  const { state, t, updateSettings } = useStore();
  const isUr = state.settings.language === 'ur';
  const [useNastaliq, setUseNastaliq] = useState(true);
  const [sampleAmount, setSampleAmount] = useState('12500');
  const [sampleNote, setSampleNote] = useState('گھر کے اخراجات اور بجلی کا بل');
  const [sampleAccount, setSampleAccount] = useState('HBL');
  const [dialogOpen, setDialogOpen] = useState(false);

  const urduClass = useNastaliq ? 'font-urdu' : 'font-sans leading-normal';
  const urduHeadClass = useNastaliq ? 'font-urdu-heading' : 'font-sans font-bold leading-snug';

  return (
    <div className="space-y-6">
      {/* Header & Before/After Toggle */}
      <section className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <Type className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-headline font-bold text-xl text-on-surface">
                {t('navTypographyFull')}
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                {isUr
                  ? 'آف لائن Noto Nastaliq Urdu فونٹ اور دو لسانی (Urdu + English + PKR) ترتیب کا مکمل معائنہ۔'
                  : 'Verify offline-bundled Noto Nastaliq Urdu shaping, vertical clearance, RTL alignment, and mixed Urdu/English/PKR bidi isolation.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUseNastaliq((v) => !v)}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold active:scale-[0.98] transition-all"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {useNastaliq
                ? isUr
                  ? 'نظام کا عام فونٹ دیکھیں'
                  : 'Compare: System Fallback'
                : isUr
                  ? 'Noto Nastaliq Urdu فعال کریں'
                  : 'Switch to Noto Nastaliq Urdu'}
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ language: isUr ? 'en' : 'ur' })
              }
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full bg-primary text-on-primary text-xs font-semibold active:scale-[0.98] transition-all"
            >
              <Globe className="w-3.5 h-3.5" />
              {isUr ? 'Switch App to EN (LTR)' : 'ایپ اردو (RTL) میں دیکھیں'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-outline-variant/50 text-xs text-on-surface-variant">
          {URDU_FONT_ASSETS.map((a) => (
            <span key={a.file} className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
              <span dir="ltr" className="font-mono text-[11px]">
                {a.file}
              </span>
              <span>({a.label})</span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
            <span dir="ltr" className="font-mono text-[11px]">
              /fonts/OFL.txt
            </span>
            <span>(SIL OFL 1.1)</span>
          </span>
        </div>
      </section>

      {/* Required Core Pakistani Financial Sample Strings */}
      <section className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline font-bold text-base sm:text-lg text-on-surface">
            {isUr ? 'بنیادی اردو مالیاتی الفاظ' : 'Core Urdu Financial Vocabulary'}
          </h3>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant">
            {useNastaliq ? 'Noto Nastaliq Urdu (Offline)' : 'System Fallback'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3" dir="rtl">
          {URDU_PREVIEW_SAMPLES.map((phrase) => (
            <div
              key={phrase}
              className="rounded-2xl bg-surface-low px-4 py-3.5 flex flex-col justify-center min-h-[76px]"
            >
              <span className={`${urduHeadClass} text-lg sm:text-xl font-bold text-on-surface`}>
                {phrase}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Size & Weight Hierarchy Scale */}
      <section className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 space-y-5">
        <h3 className="font-headline font-bold text-base sm:text-lg text-on-surface">
          {isUr ? 'فونٹ سائز اور وزن کی جانچ' : 'Scale, Weight & Long Paragraph Verification'}
        </h3>

        <div className="divide-y divide-outline-variant/50" dir="rtl">
          <div className="py-4">
            <div className="text-[11px] text-on-surface-variant mb-1" dir="ltr">
              Display / Large Heading — Bold 700 · 30px · line-height: 1.85
            </div>
            <div className={`${urduHeadClass} text-2xl sm:text-[30px] font-bold text-primary`}>
              خرچہ پی کے — گھر کے اخراجات اور بچت کا ہدف
            </div>
          </div>

          <div className="py-4">
            <div className="text-[11px] text-on-surface-variant mb-1" dir="ltr">
              Medium Text — Regular 400 · 16px · line-height: 2.05
            </div>
            <p className={`${urduClass} text-base text-on-surface`}>
              اپنی ماہانہ آمدنی کو گھر کے بلز، کریانہ، اسکول کی فیس، طبی اخراجات، گاڑی کا خرچ، کمیٹی اور زکوٰۃ و صدقہ میں متوازن طریقے سے تقسیم کریں۔
            </p>
          </div>

          <div className="py-4">
            <div className="text-[11px] text-on-surface-variant mb-1" dir="ltr">
              Small Text — Regular 400 · 12px · line-height: 2.0
            </div>
            <p className={`${urduClass} text-xs text-on-surface-variant`}>
              تمام ڈیٹا آپ کے آلے پر محفوظ رہتا ہے۔ زبان تبدیل کرنے سے کوئی بھی ریکارڈ یا رقم ضائع نہیں ہوتی۔
            </p>
          </div>

          <div className="py-4">
            <div className="text-[11px] text-on-surface-variant mb-1" dir="ltr">
              Bold Emphasis — Bold 700 · 16px · Diacritics Check (زکوٰۃ، کمیٹی، طبی)
            </div>
            <p className={`${urduClass} text-base font-bold text-on-surface`}>
              زکوٰۃ اور صدقہ کی ادائیگی: نصاب چاندی اور سونے کی موجودہ قیمت کے مطابق خودکار حساب۔
            </p>
          </div>
        </div>
      </section>

      {/* Mixed Urdu + English + PKR Bidirectional Isolation */}
      <section className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 space-y-4">
        <h3 className="font-headline font-bold text-base sm:text-lg text-on-surface">
          {isUr ? 'مخلوط اردو، انگریزی اور PKR ارقام' : 'Mixed Urdu, English & PKR Bidirectional Isolation'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" dir="rtl">
          <div className="rounded-2xl bg-surface-low px-4 py-3.5 flex items-center justify-between gap-3">
            <span className={`${urduClass} text-sm sm:text-base text-on-surface`}>آج کا بجٹ</span>
            <span className="bidi-ltr font-bold text-base text-primary tabular-nums">PKR 5,000</span>
          </div>
          <div className="rounded-2xl bg-surface-low px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="bidi-ltr text-sm font-semibold text-on-surface">HBL Account Balance</span>
            <span className="bidi-ltr font-bold text-base text-primary tabular-nums">PKR 145,200</span>
          </div>
          <div className="rounded-2xl bg-surface-low px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="bidi-ltr text-sm font-semibold text-on-surface">Meezan Bank · JazzCash · EasyPaisa</span>
            <span className="bidi-ltr text-xs font-semibold text-on-surface-variant">Raast P2P</span>
          </div>
          <div className="rounded-2xl bg-surface-low px-4 py-3.5 flex items-center justify-between gap-3">
            <span className={`${urduClass} text-sm text-on-surface`}>تاریخ</span>
            <span className={`${urduClass} text-sm font-semibold text-on-surface`}>
              <span className="bidi-ltr font-bold me-1">25</span> دسمبر <span className="bidi-ltr font-bold ms-1">2026</span>
            </span>
          </div>
          <div className="rounded-2xl bg-surface-low px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="bidi-ltr text-sm font-medium text-on-surface">Electricity Bill:</span>
            <span className="bidi-ltr font-bold text-base text-error tabular-nums">PKR 12,500</span>
          </div>
          <div className="rounded-2xl bg-surface-low px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="bidi-ltr text-sm font-medium text-on-surface">Transaction ID:</span>
            <span className="bidi-ltr font-mono text-xs font-semibold text-on-surface bg-surface-lowest px-2.5 py-1 rounded-lg border border-outline-variant/60">
              ABC123456
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Controls: Buttons, Inputs, Dropdowns, Table & Dialog */}
      <section className="rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-soft p-5 sm:p-6 space-y-5">
        <h3 className="font-headline font-bold text-base sm:text-lg text-on-surface">
          {isUr ? 'بٹن، فارم، ڈراپ ڈاؤن اور ڈائیلاگ جانچ' : 'Buttons, Forms, Dropdowns & Dialog Check'}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4" dir="rtl">
          <label className="block">
            <span className={`${urduClass} text-xs font-semibold text-on-surface-variant block mb-1`}>
              خرچہ کی تفصیل (Urdu Input)
            </span>
            <input
              type="text"
              value={sampleNote}
              onChange={(e) => setSampleNote(e.target.value)}
              className={`${urduClass} w-full min-h-[46px] px-3.5 rounded-xl bg-surface-low border border-outline-variant/60 text-sm text-on-surface focus:border-primary focus:outline-none`}
            />
          </label>

          <label className="block">
            <span className={`${urduClass} text-xs font-semibold text-on-surface-variant block mb-1`}>
              رقم (PKR Numeric LTR Input)
            </span>
            <input
              type="number"
              dir="ltr"
              value={sampleAmount}
              onChange={(e) => setSampleAmount(e.target.value)}
              className="bidi-ltr w-full min-h-[46px] px-3.5 rounded-xl bg-surface-low border border-outline-variant/60 text-sm font-bold text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </label>

          <label className="block">
            <span className={`${urduClass} text-xs font-semibold text-on-surface-variant block mb-1`}>
              والیٹ منتخب کریں (Dropdown)
            </span>
            <select
              value={sampleAccount}
              onChange={(e) => setSampleAccount(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-surface-low border border-outline-variant/60 text-sm font-semibold text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="HBL">HBL Account</option>
              <option value="Meezan">Meezan Bank</option>
              <option value="JazzCash">JazzCash</option>
              <option value="EasyPaisa">EasyPaisa</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5" dir="rtl">
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className={`${urduClass} min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-sm font-semibold active:scale-[0.98] transition-all`}
          >
            ڈائیلاگ ٹیسٹ کھولیں
          </button>
          <span className={`${urduClass} inline-flex items-center min-h-[44px] px-5 rounded-full bg-secondary-container text-on-secondary-container text-sm font-semibold`}>
            ماہانہ آمدنی محفوظ کریں
          </span>
          <span className={`${urduClass} inline-flex items-center min-h-[44px] px-5 rounded-full bg-tertiary-container text-on-tertiary-container text-sm font-semibold`}>
            زکوٰۃ اور صدقہ
          </span>
        </div>

        {/* Sample Table */}
        <div className="overflow-x-auto rounded-2xl border border-outline-variant/60" dir="rtl">
          <table className="w-full text-start text-sm">
            <thead className="bg-surface-low text-on-surface-variant">
              <tr>
                <th className={`${urduClass} px-4 py-3 text-start font-semibold`}>مد</th>
                <th className={`${urduClass} px-4 py-3 text-start font-semibold`}>والیٹ</th>
                <th className={`${urduClass} px-4 py-3 text-end font-semibold`}>رقم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              <tr>
                <td className={`${urduClass} px-4 py-3 text-on-surface`}>بجلی کا بل</td>
                <td className="px-4 py-3"><span className="bidi-ltr text-xs font-medium text-on-surface-variant">{sampleAccount}</span></td>
                <td className="px-4 py-3 text-end"><span className="bidi-ltr font-bold tabular-nums text-on-surface">PKR {Number(sampleAmount || 0).toLocaleString('en-US')}</span></td>
              </tr>
              <tr>
                <td className={`${urduClass} px-4 py-3 text-on-surface`}>گھر کے اخراجات</td>
                <td className="px-4 py-3"><span className="bidi-ltr text-xs font-medium text-on-surface-variant">JazzCash</span></td>
                <td className="px-4 py-3 text-end"><span className="bidi-ltr font-bold tabular-nums text-primary">PKR 5,000</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-surface-lowest border border-outline-variant/60 shadow-2xl p-6 space-y-4" dir="rtl">
            <h4 className={`${urduHeadClass} text-xl font-bold text-on-surface`}>
              خرچہ پی کے — ڈائیلاگ تصدیق
            </h4>
            <p className={`${urduClass} text-sm text-on-surface-variant`}>
              آج کا بجٹ <span className="bidi-ltr font-bold text-primary">PKR 5,000</span> باقی ہے اور <span className="bidi-ltr font-semibold text-on-surface">{sampleAccount}</span> سے <span className="bidi-ltr font-bold text-on-surface">PKR {Number(sampleAmount || 0).toLocaleString('en-US')}</span> درج ہونے کو ہے۔
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className={`${urduClass} min-h-[40px] px-4 rounded-full bg-surface-container text-on-surface text-xs font-semibold`}
              >
                بند کریں
              </button>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className={`${urduClass} min-h-[40px] px-5 rounded-full bg-primary text-on-primary text-xs font-semibold`}
              >
                ٹھیک ہے
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
