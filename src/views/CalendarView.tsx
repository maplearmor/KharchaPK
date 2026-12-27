import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Moon, Flag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PAK_CALENDAR_EVENTS } from '../data/provinces';
import { formatPkr, getHijriDate } from '../utils/hijri';

export const CalendarView: React.FC = () => {
  const { state, t, addEventBudget, contributeEventBudget } = useStore();
  const [calMode, setCalMode] = useState<'both' | 'greg' | 'hijri'>('both');
  const [eventFilter, setEventFilter] = useState<'all' | 'islamic' | 'national'>('islamic');
  const [viewDate, setViewDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Add event budget state
  const [showAddBudget, setShowAddBudget] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState('40000');
  const [newDate, setNewDate] = useState('2027-05-17');

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const hijriStart = getHijriDate(new Date(year, month, 1));
  const hijriEnd = getHijriDate(new Date(year, month, daysInMonth));
  const hijriHeader =
    hijriStart.monthName === hijriEnd.monthName
      ? `${hijriStart.monthName} ${hijriStart.year} AH`
      : `${hijriStart.monthName} – ${hijriEnd.monthName} ${hijriEnd.year} AH`;

  const cells = useMemo(() => {
    const list: { date: Date | null; iso?: string }[] = [];
    for (let i = 0; i < firstDayWeekday; i++) list.push({ date: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      list.push({ date: dt, iso });
    }
    return list;
  }, [year, month, firstDayWeekday, daysInMonth]);

  const billDays = useMemo(() => new Set(state.recurringBills.map((b) => b.dueDayOfMonth)), [state.recurringBills]);
  const eventDateSet = useMemo(() => new Set(PAK_CALENDAR_EVENTS.map((e) => e.gregorianDate)), []);

  const filteredEvents = useMemo(
    () => PAK_CALENDAR_EVENTS.filter((e) => eventFilter === 'all' || e.type === eventFilter),
    [eventFilter]
  );

  const shiftMonth = (delta: number) => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Dual Gregorian + Hijri Calendar Grid */}
        <article className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="w-9 h-9 rounded-full bg-surface-low flex items-center justify-center text-on-surface hover:bg-surface-container"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-[140px]">
                <h1 className="font-headline font-bold text-lg text-on-surface leading-tight">
                  {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h1>
                <p className="text-xs font-medium text-primary">{hijriHeader}</p>
              </div>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="w-9 h-9 rounded-full bg-surface-low flex items-center justify-center text-on-surface hover:bg-surface-container"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div role="tablist" aria-label="Calendar display mode" className="inline-flex p-1 rounded-full bg-surface-container gap-1">
              {(['both', 'greg', 'hijri'] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={calMode === m}
                  onClick={() => setCalMode(m)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    calMode === m ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {t(m)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-on-surface-variant border-b border-outline-variant pb-2">
            <span>Su</span>
            <span>Mo</span>
            <span>Tu</span>
            <span>We</span>
            <span>Th</span>
            <span className="text-primary">Fr</span>
            <span>Sa</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {cells.map((cell, idx) => {
              if (!cell.date || !cell.iso) return <div key={`empty-${idx}`} />;
              const hijri = getHijriDate(cell.date);
              const isToday = cell.iso === todayStr;
              const isEvent = eventDateSet.has(cell.iso);
              const isBillDue = billDays.has(cell.date.getDate());
              const isFriday = cell.date.getDay() === 5;
              return (
                <div
                  key={cell.iso}
                  className={`min-h-[52px] sm:min-h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                    isToday
                      ? 'bg-primary text-on-primary'
                      : isEvent
                        ? 'bg-tertiary-container text-on-tertiary-container'
                        : isBillDue
                          ? 'bg-secondary-container text-on-secondary-container'
                          : isFriday
                            ? 'bg-surface-low text-on-surface'
                            : 'hover:bg-surface-low text-on-surface'
                  }`}
                >
                  {calMode !== 'hijri' && (
                    <span className="text-sm font-semibold tabular-nums leading-none">{cell.date.getDate()}</span>
                  )}
                  {calMode !== 'greg' && (
                    <span
                      className={`text-[11px] font-mono tabular-nums leading-none ${
                        isToday ? 'text-on-primary-container' : 'opacity-75'
                      }`}
                    >
                      {hijri.day}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-outline-variant text-xs text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" /> {t('today')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" /> {t('islamicNationalEvent')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary-container border border-primary inline-block" /> {t('billDueDay')}
            </span>
          </div>
        </article>

        {/* Right: Vacation & Event Budgets */}
        <section className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline font-bold text-lg text-on-surface">{t('eventBudgetsTitle')}</h2>
            <button
              type="button"
              onClick={() => setShowAddBudget((s) => !s)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> {t('planEvent')}
            </button>
          </div>

          {showAddBudget && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTitle.trim()) return;
                addEventBudget({
                  title: newTitle.trim(),
                  targetPkr: Math.max(1000, Number(newTarget) || 25000),
                  savedPkr: 0,
                  targetDate: newDate,
                  category: 'family',
                });
                setNewTitle('');
                setShowAddBudget(false);
              }}
              className="p-4 rounded-xl bg-surface-low flex flex-col gap-2.5"
            >
              <input
                type="text"
                required
                placeholder="e.g. Eid-ul-Adha Qurbani"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Target PKR"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddBudget(false)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold text-on-surface-variant"
                >
                  {t('cancel')}
                </button>
                <button type="submit" className="px-4 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold">
                  {t('createBudget')}
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-col gap-3">
            {state.eventBudgets.length === 0 && (
              <div className="p-6 rounded-xl bg-surface-low text-center text-xs text-on-surface-variant">
                {t('noEventBudgets')}
              </div>
            )}
            {state.eventBudgets.map((eb) => {
              const pct = Math.min(100, Math.round((eb.savedPkr / Math.max(1, eb.targetPkr)) * 100));
              return (
                <div key={eb.id} className="p-4 rounded-xl bg-surface-low flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-on-surface">{eb.title}</div>
                      <div className="text-xs text-on-surface-variant tabular-nums" dir="ltr">
                        {formatPkr(eb.savedPkr)} / {formatPkr(eb.targetPkr)}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-primary tabular-nums">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-highest overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: eb.category === 'trip' ? 'var(--color-accent)' : 'var(--md-primary)',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-on-surface-variant">Target: {eb.targetDate}</span>
                    <button
                      type="button"
                      onClick={() => contributeEventBudget(eb.id, 5000)}
                      className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold hover:opacity-90 tabular-nums"
                    >
                      + PKR 5,000
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom: Dual-dated Islamic & Pakistani National Events */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-bold text-lg text-on-surface">{t('eventsTitle')}</h2>
            <p className="text-xs text-on-surface-variant">{t('eventsSubtitle')}</p>
          </div>
          <div role="tablist" aria-label="Filter events" className="inline-flex p-1 rounded-full bg-surface-container gap-1">
            {([
              { key: 'islamic', label: `${t('islamic')} (6)` },
              { key: 'national', label: `${t('national')} (4)` },
              { key: 'all', label: t('allEvents') },
            ] as const).map((tab) => (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={eventFilter === tab.key}
                onClick={() => setEventFilter(tab.key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  eventFilter === tab.key
                    ? 'bg-surface-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredEvents.map((ev) => (
            <div key={ev.id} className="p-4 rounded-xl bg-surface-low flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    ev.type === 'islamic'
                      ? 'bg-tertiary-container text-on-tertiary-container'
                      : 'bg-secondary-container text-on-secondary-container'
                  }`}
                >
                  {ev.type === 'islamic' ? <Moon className="w-4 h-4" /> : <Flag className="w-4 h-4" />}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-on-surface">
                    {state.settings.language === 'ur' ? ev.urduTitle : ev.title}
                  </div>
                  <div className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">{ev.description}</div>
                </div>
              </div>
              <div className="text-end shrink-0 tabular-nums">
                <div className="text-xs font-semibold text-primary whitespace-nowrap">{ev.hijriLabel}</div>
                <div className="text-xs font-mono text-on-surface-variant whitespace-nowrap" dir="ltr">
                  {ev.gregorianLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
