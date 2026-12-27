import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Send,
  ShieldCheck,
  AlertTriangle,
  Info,
  X,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  ADVISOR_QUICK_QUESTIONS,
  AdvisorAnswer,
  answerAdvisorQuestion,
  generateLocalInsights,
} from '../services/smartAdvisor';
import type { InsightBasis, FinancialInsight } from '../types/domainV2';

function basisBadge(basis: InsightBasis, isUr: boolean): { label: string; cls: string } {
  if (basis === 'actual_records') {
    return {
      label: isUr ? 'اصل ریکارڈ' : 'Actual Records',
      cls: 'bg-secondary-container text-on-secondary-container',
    };
  }
  if (basis === 'calculated_estimate') {
    return {
      label: isUr ? 'تخمینی حساب' : 'Calculated Estimate',
      cls: 'bg-tertiary-container text-on-tertiary-container',
    };
  }
  return {
    label: isUr ? 'مشورہ' : 'Suggestion',
    cls: 'bg-surface-high text-on-surface',
  };
}

function severityBadge(severity: FinancialInsight['severity'], isUr: boolean): { label: string; cls: string } {
  if (severity === 'critical') {
    return {
      label: isUr ? 'فوری توجہ' : 'Critical',
      cls: 'bg-error-container text-on-error-container',
    };
  }
  if (severity === 'warning') {
    return {
      label: isUr ? 'انتباہ' : 'Warning',
      cls: 'bg-tertiary-container text-on-tertiary-container',
    };
  }
  return {
    label: isUr ? 'معلومات' : 'Info',
    cls: 'bg-secondary-container text-on-secondary-container',
  };
}

export const SmartAdvisorView: React.FC = () => {
  const { state, updateDomainV2, notify } = useStore();
  const isUr = state.settings.language === 'ur';

  const [queryInput, setQueryInput] = useState('');
  const [history, setHistory] = useState<AdvisorAnswer[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    const existing = state.domainV2?.financialInsights ?? [];
    return existing.filter((i) => i.dismissed).map((i) => i.id);
  });

  const liveInsights = useMemo(
    () => generateLocalInsights(state, isUr),
    [state, isUr]
  );

  const visibleInsights = useMemo(
    () => liveInsights.filter((ins) => !dismissedIds.includes(ins.id)),
    [liveInsights, dismissedIds]
  );

  const askQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const ans = answerAdvisorQuestion(trimmed, state, isUr);
    setHistory((prev) => [ans, ...prev.slice(0, 14)]);
    setQueryInput('');
  };

  const handleDismiss = (ins: FinancialInsight) => {
    setDismissedIds((prev) => (prev.includes(ins.id) ? prev : [...prev, ins.id]));
    updateDomainV2(
      (domain) => {
        const exists = domain.financialInsights.some((x) => x.id === ins.id);
        const now = new Date().toISOString();
        const nextList = exists
          ? domain.financialInsights.map((x) =>
              x.id === ins.id ? { ...x, dismissed: true, updatedAt: now } : x
            )
          : [{ ...ins, dismissed: true, updatedAt: now }, ...domain.financialInsights];
        return { ...domain, financialInsights: nextList.slice(0, 50) };
      },
      {
        entityTable: 'financialInsights',
        entityId: ins.id,
        action: 'update',
        summary: `Dismissed insight: ${ins.title}`,
      }
    );
    notify(isUr ? 'الرٹ چھپا دیا گیا۔' : 'Insight dismissed.');
  };

  const handleRestoreDismissed = () => {
    setDismissedIds([]);
    updateDomainV2(
      (domain) => ({
        ...domain,
        financialInsights: domain.financialInsights.map((x) => ({
          ...x,
          dismissed: false,
          updatedAt: new Date().toISOString(),
        })),
      }),
      {
        entityTable: 'financialInsights',
        entityId: 'all',
        action: 'update',
        summary: 'Restored dismissed advisor insights',
      }
    );
    notify(isUr ? 'تمام الرٹس دوبارہ دکھائے جا رہے ہیں۔' : 'Dismissed insights restored.');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Local-First Privacy Banner */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-headline font-bold text-xl sm:text-2xl text-on-surface">
                {isUr ? 'سمارٹ فنانشل ایڈوائزر' : 'Smart Financial Advisor'}
              </h1>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                {isUr
                  ? 'آپ کے اصل کھاتے، بلز، تنخواہ اور گروسری ریکارڈ پر مبنی فوری حساب و الرٹس۔'
                  : 'Ask household finance questions answered strictly from your local ledger, bills, and savings records.'}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isUr ? '100% آف لائن اور محفوظ' : '100% Local & Private'}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-low text-xs text-on-surface-variant flex items-start gap-2.5">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p>
            {isUr
              ? 'تمام حسابات اور الرٹس صرف آپ کے آلے پر موجود ڈیٹا سے تیار کیے جاتے ہیں۔ بینک SMS، رسیدیں یا ذاتی ریکارڈ آپ کی اجازت کے بغیر کہیں بھی اپلوڈ نہیں کیے جاتے۔'
              : 'All calculations and anomaly checks run deterministically offline on your device. Bank SMS alerts, receipts, and personal records are never uploaded externally without explicit consent.'}
          </p>
        </div>
      </section>

      {/* Ask a Question + Prompt Chips */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(queryInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder={
              isUr
                ? 'پوچھیں: اس ماہ گروسری پر کتنا خرچ ہوا؟ کیا 50,000 کی خریداری ممکن ہے؟'
                : 'Ask: e.g. Can I afford a PKR 50,000 purchase this month?'
            }
            className="flex-1 rounded-xl bg-surface-low border border-outline-variant px-4 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={!queryInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-95 disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            {isUr ? 'پوچھیں' : 'Ask'}
          </button>
        </form>

        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-2">
            {isUr ? 'تیز سوالات' : 'Quick Household Queries'}
          </p>
          <div className="flex flex-wrap gap-2">
            {ADVISOR_QUICK_QUESTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => askQuestion(isUr ? item.ur : item.en)}
                className="px-3 py-1.5 rounded-full bg-surface-low border border-outline-variant text-xs font-medium text-on-surface hover:border-primary hover:bg-secondary-container/40 transition-colors text-start"
              >
                {isUr ? item.ur : item.en}
              </button>
            ))}
          </div>
        </div>

        {/* Answers Feed */}
        {history.length > 0 ? (
          <div className="flex flex-col gap-3 pt-2 border-t border-outline-variant">
            {history.map((item, idx) => {
              const badge = basisBadge(item.basis, isUr);
              return (
                <article
                  key={`${item.question}-${idx}`}
                  className="p-4 rounded-xl bg-surface-low flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {item.question}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <p className="text-sm text-on-surface leading-relaxed flex-1">
                      {item.answer}
                    </p>
                    {item.headlineMetric && (
                      <span
                        className="font-headline font-bold text-lg text-primary tabular-nums shrink-0"
                        dir="ltr"
                      >
                        {item.headlineMetric}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-surface-low text-center text-sm text-on-surface-variant">
            {isUr
              ? 'اوپر کسی سوال پر کلک کریں یا اپنا سوال لکھیں۔'
              : 'Select any quick question above or type your own query to calculate an answer from your ledger.'}
          </div>
        )}
      </section>

      {/* Proactive Insights & Anomaly Detection */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-accent shrink-0" />
            <div>
              <h2 className="font-headline font-bold text-lg text-on-surface">
                {isUr ? 'اخراجات کے الرٹس اور غیر معمولی تبدیلیاں' : 'Proactive Insights & Anomaly Alerts'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {isUr
                  ? 'بجٹ تجاوز، غیر معمولی بڑے خرچ، ڈبل اندراج، مہنگائی اور منفی کیش فلو کی خودکار جانچ۔'
                  : 'Automatic local checks for budget overruns, 2.5× spikes, duplicate entries, grocery surges, and payday cash flow risk.'}
              </p>
            </div>
          </div>
          {dismissedIds.length > 0 && (
            <button
              type="button"
              onClick={handleRestoreDismissed}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {isUr ? `چھپے الرٹس دکھائیں (${dismissedIds.length})` : `Show Dismissed (${dismissedIds.length})`}
            </button>
          )}
        </div>

        {visibleInsights.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-low flex flex-col items-center gap-2 text-center">
            <CheckCircle2 className="w-7 h-7 text-primary" />
            <p className="text-sm font-medium text-on-surface">
              {isUr ? 'اس وقت کوئی الرٹ یا غیر معمولی خرچ نہیں ملا۔' : 'All clear — no active anomalies or warnings detected.'}
            </p>
            <p className="text-xs text-on-surface-variant">
              {isUr
                ? 'نئے بلز، لین دین اور گروسری قیمتیں درج کرنے پر یہاں خودکار تجزیہ ظاہر ہوگا۔'
                : 'Alerts update automatically as you record transactions, bills, grocery prices, and income.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleInsights.map((ins) => {
              const sev = severityBadge(ins.severity, isUr);
              const basis = basisBadge(ins.basis, isUr);
              return (
                <article
                  key={ins.id}
                  className="p-4 rounded-xl bg-surface-low flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${sev.cls}`}>
                          {sev.label}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${basis.cls}`}>
                          {basis.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDismiss(ins)}
                        aria-label={isUr ? 'چھپائیں' : 'Dismiss insight'}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <h3 className="font-semibold text-sm text-on-surface">{ins.title}</h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">{ins.body}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
