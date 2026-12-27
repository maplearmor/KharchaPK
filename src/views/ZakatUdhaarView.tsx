import React, { useMemo, useState } from 'react';
import { MessageCircle, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink, formatPkr, formatShortDate, todayIso } from '../utils/hijri';

export const ZakatUdhaarView: React.FC = () => {
  const {
    state,
    t,
    updateSettings,
    addSadaqah,
    addUdhaarEntry,
    settleUdhaar,
    deleteUdhaar,
  } = useStore();

  const isUr = state.settings.language === 'ur';
  const [tab, setTab] = useState<'zakat' | 'udhaar'>('zakat');
  const [nisabType, setNisabType] = useState<'silver' | 'gold'>('silver');
  const [sadaqahRecip, setSadaqahRecip] = useState('');
  const [sadaqahAmt, setSadaqahAmt] = useState('');

  // Udhaar form
  const [showAddUdhaar, setShowAddUdhaar] = useState(false);
  const [uName, setUName] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uDir, setUDir] = useState<'lent' | 'borrowed'>('lent');
  const [uAmt, setUAmt] = useState('');
  const [uDue, setUDue] = useState(todayIso());
  const [uNote, setUNote] = useState('');

  const zakatCalc = useMemo(() => {
    const walletAssets = state.wallets.reduce((s, w) => s + w.balancePkr, 0);
    const goldAssets = state.savingsAssets
      .filter((a) => a.type === 'gold')
      .reduce((s, a) => s + a.currentValuePkr, 0);
    const totalAssets = walletAssets + goldAssets;
    const liabilities = state.udhaarEntries
      .filter((u) => u.direction === 'borrowed')
      .reduce((s, u) => s + Math.max(0, u.principalPkr - u.settledPkr), 0);
    const netWealth = Math.max(0, totalAssets - liabilities);
    const nisabThreshold = nisabType === 'silver' ? state.settings.silverNisabPkr : state.settings.goldNisabPkr;
    const eligible = state.settings.fiqhMode === 'sunni' && netWealth >= nisabThreshold;
    const zakatDue = eligible ? Math.round(netWealth * 0.025) : 0;
    const sadaqahTotal = state.sadaqahEntries.reduce((s, e) => s + e.amountPkr, 0);
    return { totalAssets, liabilities, netWealth, nisabThreshold, eligible, zakatDue, sadaqahTotal };
  }, [state, nisabType]);

  const udhaarTotals = useMemo(() => {
    const lent = state.udhaarEntries
      .filter((u) => u.direction === 'lent')
      .reduce((s, u) => s + Math.max(0, u.principalPkr - u.settledPkr), 0);
    const borrowed = state.udhaarEntries
      .filter((u) => u.direction === 'borrowed')
      .reduce((s, u) => s + Math.max(0, u.principalPkr - u.settledPkr), 0);
    return { lent, borrowed, net: lent - borrowed };
  }, [state.udhaarEntries]);

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label={t('zakatSadaqah')} className="inline-flex self-start p-1 rounded-full bg-surface-container gap-1">
        <button
          role="tab"
          type="button"
          aria-selected={tab === 'zakat'}
          onClick={() => setTab('zakat')}
          className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'zakat' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
          }`}
        >
          {t('zakatSadaqah')}
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={tab === 'udhaar'}
          onClick={() => setTab('udhaar')}
          className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'udhaar' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
          }`}
        >
          {t('udhaarLedger')}
        </button>
      </div>

      {tab === 'zakat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Zakat Calculator */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-on-surface-variant">{t('jurisprudenceFiqh')}</span>
              <div role="tablist" className="inline-flex p-1 rounded-full bg-surface-container gap-1">
                <button
                  role="tab"
                  type="button"
                  aria-selected={state.settings.fiqhMode === 'sunni'}
                  onClick={() => updateSettings({ fiqhMode: 'sunni' })}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    state.settings.fiqhMode === 'sunni' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  {t('sunniZakat')}
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={state.settings.fiqhMode === 'shia'}
                  onClick={() => updateSettings({ fiqhMode: 'shia' })}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    state.settings.fiqhMode === 'shia' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  {t('shiaNoZakat')}
                </button>
              </div>
            </div>

            {state.settings.fiqhMode === 'sunni' ? (
              <article className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-medium text-on-surface-variant">{t('annualZakatDue')}</span>
                    <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
                      {formatPkr(zakatCalc.zakatDue)}
                    </h1>
                    <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
                      {zakatCalc.eligible
                        ? (isUr ? 'نصاب سے زائد' : 'Above')
                        : (isUr ? 'نصاب سے کم' : 'Below')}{' '}
                      {nisabType === 'silver' ? t('silverNisab') : t('goldNisab')} (
                      <span dir="ltr">{formatPkr(zakatCalc.nisabThreshold)}</span>)
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                    {zakatCalc.eligible ? t('eligible') : t('belowNisab')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNisabType('silver')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      nisabType === 'silver'
                        ? 'bg-secondary-container border-primary text-on-secondary-container'
                        : 'bg-surface-low border-outline-variant text-on-surface-variant'
                    }`}
                  >
                    {t('silverNisab')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNisabType('gold')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      nisabType === 'gold'
                        ? 'bg-secondary-container border-primary text-on-secondary-container'
                        : 'bg-surface-low border-outline-variant text-on-surface-variant'
                    }`}
                  >
                    {t('goldNisab')}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-surface-low">
                  <div>
                    <div className="text-xs text-on-surface-variant">{t('zakatableAssets')}</div>
                    <div className="font-headline font-bold text-base text-primary tabular-nums" dir="ltr">
                      {formatPkr(zakatCalc.totalAssets)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-on-surface-variant">{t('lessLiabilities')}</div>
                    <div className="font-headline font-bold text-base text-error tabular-nums" dir="ltr">
                      -{formatPkr(zakatCalc.liabilities)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-outline-variant text-sm">
                  <span className="text-on-surface-variant">{t('netZakatableWealth')}</span>
                  <span className="font-headline font-bold text-on-surface tabular-nums" dir="ltr">
                    {formatPkr(zakatCalc.netWealth)}
                  </span>
                </div>
              </article>
            ) : (
              <article className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-medium text-on-surface-variant">{t('bankZakatDeduction')}</span>
                    <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
                      PKR 0
                    </h1>
                    <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                      {t('shiaModeNote')}
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                    {t('exempt')}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-surface-low flex flex-col gap-2">
                  <div className="flex items-center justify-between text-sm font-semibold text-on-surface">
                    <span>{t('optionalKhums')}</span>
                    <span className="text-xs text-primary">{t('voluntary')}</span>
                  </div>
                  <label className="flex items-center justify-between gap-3 text-xs text-on-surface-variant">
                    <span>{t('annualKhumsLogged')}</span>
                    <input
                      type="number"
                      min="0"
                      value={state.settings.khumsPaidPkr}
                      onChange={(e) => updateSettings({ khumsPaidPkr: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-32 rounded-lg bg-surface-lowest border border-outline-variant px-2.5 py-1.5 text-sm font-mono tabular-nums text-on-surface"
                      dir="ltr"
                    />
                  </label>
                </div>
              </article>
            )}
          </div>

          {/* Sadaqah Tracker */}
          <section className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline font-bold text-lg text-on-surface">{t('dailySadaqah')}</h2>
              <span className="font-headline font-bold text-base text-primary tabular-nums" dir="ltr">
                {formatPkr(zakatCalc.sadaqahTotal)}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {[100, 500, 1000, 2000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    addSadaqah({
                      recipient: isUr ? 'فوری صدقہ' : 'Quick Sadaqah',
                      purpose: isUr ? 'خیرات' : 'Charity',
                      amountPkr: amt,
                      date: todayIso(),
                      walletId: state.wallets[0]?.id || '',
                    })
                  }
                  className="px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold tabular-nums hover:opacity-90"
                  dir="ltr"
                >
                  + PKR {amt.toLocaleString()}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Math.max(0, Number(sadaqahAmt) || 0);
                if (amt <= 0) return;
                addSadaqah({
                  recipient: sadaqahRecip.trim() || (isUr ? 'ایدھی فاؤنڈیشن' : 'Edhi Foundation'),
                  purpose: t('sadaqah'),
                  amountPkr: amt,
                  date: todayIso(),
                  walletId: state.wallets[0]?.id || '',
                });
                setSadaqahRecip('');
                setSadaqahAmt('');
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            >
              <input
                type="text"
                placeholder={isUr ? 'ادارہ (ایدھی، سیلانی، مسجد)' : 'Recipient (Edhi, Saylani, Masjid)'}
                value={sadaqahRecip}
                onChange={(e) => setSadaqahRecip(e.target.value)}
                className="sm:col-span-2 rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="0"
                  value={sadaqahAmt}
                  onChange={(e) => setSadaqahAmt(e.target.value)}
                  className="w-24 flex-1 rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">
                  {t('add')}
                </button>
              </div>
            </form>

            {state.sadaqahEntries.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">{t('noSadaqahYet')}</p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {state.sadaqahEntries.map((s) => (
                  <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm text-on-surface">{s.recipient}</div>
                      <div className="text-xs text-on-surface-variant">
                        {s.purpose} · <span dir="ltr">{formatShortDate(s.date)}</span>
                      </div>
                    </div>
                    <span className="font-headline font-semibold text-sm text-primary tabular-nums" dir="ltr">
                      {formatPkr(s.amountPkr)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        /* Udhaar Ledger */
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-5">
              <span className="text-xs text-on-surface-variant">{t('youLent')}</span>
              <div className="font-headline font-bold text-2xl text-primary tabular-nums mt-1" dir="ltr">
                {formatPkr(udhaarTotals.lent)}
              </div>
            </div>
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-5">
              <span className="text-xs text-on-surface-variant">{t('youBorrowed')}</span>
              <div className="font-headline font-bold text-2xl text-error tabular-nums mt-1" dir="ltr">
                {formatPkr(udhaarTotals.borrowed)}
              </div>
            </div>
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex items-center justify-between gap-2">
              <div>
                <span className="text-xs text-on-surface-variant">{t('netPosition')}</span>
                <div className="font-headline font-bold text-2xl text-on-surface tabular-nums mt-1" dir="ltr">
                  {formatPkr(udhaarTotals.net, true)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUdhaar((s) => !s)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> {t('add')}
              </button>
            </div>
          </div>

          {showAddUdhaar && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!uName.trim()) return;
                const amt = Math.max(0, Number(uAmt) || 0);
                if (amt <= 0) return;
                addUdhaarEntry({
                  personName: uName.trim(),
                  phone: uPhone.trim() || '03000000000',
                  direction: uDir,
                  principalPkr: amt,
                  settledPkr: 0,
                  date: todayIso(),
                  dueDate: uDue,
                  note: uNote.trim() || undefined,
                });
                setUName('');
                setUPhone('');
                setUAmt('');
                setUNote('');
                setShowAddUdhaar(false);
              }}
              className="p-5 rounded-2xl bg-surface-lowest border border-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                placeholder={t('personOrStore')}
                value={uName}
                onChange={(e) => setUName(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="tel"
                placeholder={t('whatsappPhone')}
                value={uPhone}
                onChange={(e) => setUPhone(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                dir="ltr"
              />
              <select
                value={uDir}
                onChange={(e) => setUDir(e.target.value as 'lent' | 'borrowed')}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
              >
                <option value="lent">{t('youLent')}</option>
                <option value="borrowed">{t('youBorrowed')}</option>
              </select>
              <input
                type="number"
                min="1"
                required
                placeholder={t('amountPkr')}
                value={uAmt}
                onChange={(e) => setUAmt(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                dir="ltr"
              />
              <input
                type="date"
                value={uDue}
                onChange={(e) => setUDue(e.target.value)}
                className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                dir="ltr"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={t('noteOptional')}
                  value={uNote}
                  onChange={(e) => setUNote(e.target.value)}
                  className="flex-1 rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold">
                  {t('save')}
                </button>
              </div>
            </form>
          )}

          <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5">
            <h2 className="font-headline font-bold text-lg text-on-surface mb-3">{t('activeUdhaarTitle')}</h2>
            {state.udhaarEntries.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">{t('noUdhaarYet')}</p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {state.udhaarEntries.map((u) => {
                  const remaining = Math.max(0, u.principalPkr - u.settledPkr);
                  const msg =
                    u.direction === 'lent'
                      ? `Assalam-o-Alaikum ${u.personName}! Friendly reminder regarding ${formatPkr(remaining)} pending (${u.note || 'Udhaar'}) due ${formatShortDate(u.dueDate)}.`
                      : `Assalam-o-Alaikum ${u.personName}, I will settle my pending balance of ${formatPkr(remaining)} by ${formatShortDate(u.dueDate)}.`;
                  return (
                    <li key={u.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-on-surface">
                          {u.personName} ·{' '}
                          <span className={u.direction === 'lent' ? 'text-primary' : 'text-error'}>
                            {u.direction === 'lent' ? t('lent') : t('borrowed')}
                          </span>
                        </div>
                        <div className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                          {isUr ? 'باقی' : 'Remaining'} <span dir="ltr">{formatPkr(remaining)}</span> {t('of')}{' '}
                          <span dir="ltr">{formatPkr(u.principalPkr)}</span> · {t('dueDate')}{' '}
                          <span dir="ltr">{formatShortDate(u.dueDate)}</span>
                          {u.note ? ` · ${u.note}` : ''}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {remaining > 0 ? (
                          <button
                            type="button"
                            onClick={() => settleUdhaar(u.id, Math.min(remaining, 2500))}
                            className="px-3 py-1.5 rounded-full border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container tabular-nums"
                          >
                            {isUr ? 'وصول / ادا' : 'Settle'} <span dir="ltr">PKR {Math.min(remaining, 2500).toLocaleString()}</span>
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-primary px-2">{t('settled')}</span>
                        )}
                        {remaining > 0 && (
                          <a
                            href={buildWhatsAppLink(u.phone, msg)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteUdhaar(u.id)}
                          aria-label={`${t('delete')} ${u.personName}`}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-error-container hover:text-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
