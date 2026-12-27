import React, { useMemo, useState } from 'react';
import { Car, Bike, Fuel, Wrench, Plus, CheckCircle2, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { VehicleType } from '../types/kharcha';
import { OGRA_RATES } from '../data/provinces';
import { formatPkr, formatShortDate, todayIso } from '../utils/hijri';
import { MileageFuelLineChart } from '../components/Charts';

export const VehicleView: React.FC = () => {
  const { state, t, addVehicle, addFuelLog, addMaintenanceLog, toggleMaintenanceStatus } = useStore();
  const isUr = state.settings.language === 'ur';

  const [selectedVehId, setSelectedVehId] = useState(state.vehicles[0]?.id || '');
  const [logTab, setLogTab] = useState<'fuel' | 'maint'>('fuel');

  // Forms
  const [showAddVeh, setShowAddVeh] = useState(false);
  const [vType, setVType] = useState<VehicleType>('car');
  const [vMake, setVMake] = useState('');
  const [vModel, setVModel] = useState('');
  const [vYear, setVYear] = useState('2024');

  const [showAddFuel, setShowAddFuel] = useState(false);
  const [station, setStation] = useState('PSO Petrol Station');
  const [liters, setLiters] = useState('');
  const [rate, setRate] = useState(String(OGRA_RATES.petrolPkr));
  const [odo, setOdo] = useState('');

  const [showAddMaint, setShowAddMaint] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mCat, setMCat] = useState('Oil & Filter');
  const [mCost, setMCost] = useState('');
  const [mNextKm, setMNextKm] = useState('');

  const vehicle = state.vehicles.find((v) => v.id === selectedVehId) || state.vehicles[0];

  const vFuelLogs = useMemo(
    () => state.fuelLogs.filter((l) => l.vehicleId === vehicle?.id).sort((a, b) => b.odometerKm - a.odometerKm),
    [state.fuelLogs, vehicle?.id]
  );

  const vMaintLogs = useMemo(
    () => state.maintenanceLogs.filter((l) => l.vehicleId === vehicle?.id),
    [state.maintenanceLogs, vehicle?.id]
  );

  const stats = useMemo(() => {
    const valid = vFuelLogs.filter((l) => l.kmPerLiter && l.kmPerLiter > 0);
    const avgMileage =
      valid.length > 0
        ? Math.round((valid.reduce((s, l) => s + (l.kmPerLiter || 0), 0) / valid.length) * 10) / 10
        : 0;
    const totalSpend = vFuelLogs.reduce((s, l) => s + l.totalPkr, 0);
    const costPerKm = avgMileage > 0 ? OGRA_RATES.petrolPkr / avgMileage : 0;
    return { avgMileage, totalSpend, costPerKm };
  }, [vFuelLogs]);

  const chartPoints = useMemo(() => {
    const ordered = [...vFuelLogs].reverse();
    if (ordered.length >= 2) {
      return ordered.map((l) => ({
        label: formatShortDate(l.date).slice(0, 6),
        kmPerLiter: l.kmPerLiter || stats.avgMileage,
        fuelPricePkr: Math.round(l.pricePerLiterPkr),
      }));
    }
    return [
      { label: isUr ? 'اکتوبر' : 'Oct', kmPerLiter: 0, fuelPricePkr: Math.round(OGRA_RATES.petrolPkr) },
      { label: isUr ? 'نومبر' : 'Nov', kmPerLiter: 0, fuelPricePkr: Math.round(OGRA_RATES.petrolPkr) },
      { label: isUr ? 'دسمبر' : 'Dec', kmPerLiter: stats.avgMileage, fuelPricePkr: Math.round(OGRA_RATES.petrolPkr) },
    ];
  }, [isUr, vFuelLogs, stats.avgMileage]);

  const addVehicleForm = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!vMake.trim() || !vModel.trim()) return;
        addVehicle({
          type: vType,
          make: vMake.trim(),
          model: vModel.trim(),
          year: Number(vYear) || 2024,
          fuelType: 'Petrol',
          currentOdometerKm: 0,
        });
        setVMake('');
        setVModel('');
        setShowAddVeh(false);
      }}
      className="p-4 rounded-2xl bg-surface-lowest border border-outline-variant grid grid-cols-2 sm:grid-cols-5 gap-2 items-end"
    >
      <select
        value={vType}
        onChange={(e) => setVType(e.target.value as VehicleType)}
        className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-sm"
      >
        <option value="car">{isUr ? 'کار' : 'Car'}</option>
        <option value="bike">{isUr ? 'موٹر سائیکل' : 'Bike'}</option>
        <option value="rickshaw">{isUr ? 'رکشہ' : 'Rickshaw'}</option>
      </select>
      <input
        type="text"
        required
        placeholder={isUr ? 'کمپنی (سوزوکی)' : 'Make (Suzuki)'}
        value={vMake}
        onChange={(e) => setVMake(e.target.value)}
        className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
      />
      <input
        type="text"
        required
        placeholder={isUr ? 'ماڈل (آلٹو)' : 'Model (Alto)'}
        value={vModel}
        onChange={(e) => setVModel(e.target.value)}
        className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
      />
      <input
        type="number"
        value={vYear}
        onChange={(e) => setVYear(e.target.value)}
        className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
        dir="ltr"
      />
      <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold">
        {t('save')}
      </button>
    </form>
  );

  if (!vehicle) {
    return (
      <div className="flex flex-col gap-5">
        <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-8 flex flex-col items-center justify-center text-center gap-3">
          <span className="w-12 h-12 rounded-full bg-secondary-container text-primary flex items-center justify-center">
            <Car className="w-6 h-6" />
          </span>
          <h1 className="font-headline font-bold text-xl text-on-surface">{t('noVehiclesTitle')}</h1>
          <p className="text-sm text-on-surface-variant max-w-md">{t('noVehiclesSub')}</p>
          <button
            type="button"
            onClick={() => setShowAddVeh(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            {t('addVehicle')}
          </button>
        </div>
        {showAddVeh && addVehicleForm}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Multi-Vehicle Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={t('vehicleFuel')} className="inline-flex flex-wrap p-1 rounded-full bg-surface-container gap-1">
          {state.vehicles.map((v) => (
            <button
              key={v.id}
              role="tab"
              type="button"
              aria-selected={vehicle.id === v.id}
              onClick={() => setSelectedVehId(v.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                vehicle.id === v.id
                  ? 'bg-surface-lowest text-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {v.type === 'bike' ? <Bike className="w-4 h-4" /> : <Car className="w-4 h-4" />}
              {v.make} {v.model}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowAddVeh((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
        >
          <Plus className="w-3.5 h-3.5" /> {t('addVehicle')}
        </button>
      </div>

      {showAddVeh && addVehicleForm}

      {/* Hero + Mileage Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-on-surface-variant">{t('avgEconomy')}</span>
              <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
                {stats.avgMileage} km/L
              </h1>
              <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
                {t('odometer')}: <span dir="ltr">{vehicle.currentOdometerKm.toLocaleString()} km</span> ·{' '}
                <span dir="ltr">PKR {stats.costPerKm.toFixed(2)}/km</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOdo(vehicle.currentOdometerKm > 0 ? String(vehicle.currentOdometerKm + 150) : '');
                setShowAddFuel(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 shrink-0"
            >
              <Fuel className="w-3.5 h-3.5" /> {t('logFuel')}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-4 rounded-xl bg-surface-low">
            <div>
              <div className="text-xs text-on-surface-variant">{t('ograPetrol')}</div>
              <div className="font-headline font-bold text-sm text-primary tabular-nums" dir="ltr">
                PKR {OGRA_RATES.petrolPkr}
              </div>
            </div>
            <div>
              <div className="text-xs text-on-surface-variant">{t('hiOctane')}</div>
              <div className="font-headline font-bold text-sm text-on-surface tabular-nums" dir="ltr">
                PKR {OGRA_RATES.hiOctanePkr}
              </div>
            </div>
            <div>
              <div className="text-xs text-on-surface-variant">{t('fuelSpend')}</div>
              <div className="font-headline font-bold text-sm text-on-surface tabular-nums" dir="ltr">
                {stats.totalSpend.toLocaleString()}
              </div>
            </div>
          </div>
          <p className="text-xs text-on-surface-variant">
            {isUr
              ? `اوگرا حوالہ قیمت (${OGRA_RATES.effectiveDate}) · ڈیزل PKR ${OGRA_RATES.dieselPkr}/L`
              : `Fortnightly OGRA reference rate effective ${OGRA_RATES.effectiveDate} · Diesel PKR ${OGRA_RATES.dieselPkr}/L`}
          </p>
        </article>

        <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline font-bold text-lg text-on-surface">{t('mileageVsPetrol')}</h2>
            <span className="text-xs font-medium text-primary">
              {vehicle.make} {vehicle.model} ({vehicle.year})
            </span>
          </div>
          <MileageFuelLineChart points={chartPoints} />
        </section>
      </div>

      {/* Add Fuel Form */}
      {showAddFuel && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addFuelLog({
              vehicleId: vehicle.id,
              date: todayIso(),
              station: station.trim() || 'PSO Station',
              liters: Math.max(0.5, Number(liters) || 1),
              pricePerLiterPkr: Math.max(1, Number(rate) || OGRA_RATES.petrolPkr),
              odometerKm: Math.max(1, Number(odo) || vehicle.currentOdometerKm + 1),
              walletId: state.wallets[0]?.id || '',
            });
            setLiters('');
            setShowAddFuel(false);
          }}
          className="p-5 rounded-2xl bg-surface-lowest border border-outline-variant grid grid-cols-2 sm:grid-cols-5 gap-3 items-end"
        >
          <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
            <span className="text-xs font-semibold text-on-surface-variant">{t('station')}</span>
            <input
              type="text"
              value={station}
              onChange={(e) => setStation(e.target.value)}
              className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">{t('liters')}</span>
            <input
              type="number"
              step="0.5"
              required
              placeholder="0"
              value={liters}
              onChange={(e) => setLiters(e.target.value)}
              className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
              dir="ltr"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">{t('pkrPerLiter')}</span>
            <input
              type="number"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
              dir="ltr"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">{t('odometer')} (km)</span>
            <input
              type="number"
              required
              placeholder="0"
              value={odo}
              onChange={(e) => setOdo(e.target.value)}
              className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
              dir="ltr"
            />
          </label>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold">
              {t('save')}
            </button>
            <button
              type="button"
              onClick={() => setShowAddFuel(false)}
              className="px-3 py-2 rounded-xl border border-outline-variant text-sm"
            >
              {t('cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Fuel & Maintenance Timeline */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" className="inline-flex p-1 rounded-full bg-surface-container gap-1">
            <button
              role="tab"
              type="button"
              aria-selected={logTab === 'fuel'}
              onClick={() => setLogTab('fuel')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                logTab === 'fuel' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              {t('fuelLogs')} ({vFuelLogs.length})
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={logTab === 'maint'}
              onClick={() => setLogTab('maint')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                logTab === 'maint' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              {t('maintenance')} ({vMaintLogs.length})
            </button>
          </div>

          {logTab === 'maint' && (
            <button
              type="button"
              onClick={() => setShowAddMaint((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
            >
              <Wrench className="w-3.5 h-3.5" /> {t('addService')}
            </button>
          )}
        </div>

        {showAddMaint && logTab === 'maint' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!mTitle.trim()) return;
              addMaintenanceLog({
                vehicleId: vehicle.id,
                date: todayIso(),
                title: mTitle.trim(),
                category: mCat,
                odometerKm: vehicle.currentOdometerKm,
                nextDueKm: mNextKm ? Number(mNextKm) : undefined,
                costPkr: Math.max(0, Number(mCost) || 0),
                status: 'upcoming',
                walletId: state.wallets[0]?.id || '',
              });
              setMTitle('');
              setMCost('');
              setMNextKm('');
              setShowAddMaint(false);
            }}
            className="p-4 rounded-xl bg-surface-low grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end"
          >
            <input
              type="text"
              required
              placeholder={
                vehicle.type === 'bike'
                  ? (isUr ? 'مثلاً چین اسپروکٹ' : 'e.g. Chain-Sprocket')
                  : (isUr ? 'مثلاً AC گیس / بریک' : 'e.g. AC Gas / Brakes')
              }
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              className="sm:col-span-2 rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm"
            />
            <select
              value={mCat}
              onChange={(e) => setMCat(e.target.value)}
              className="rounded-lg bg-surface-lowest border border-outline-variant px-2 py-2 text-sm"
            >
              {(vehicle.type === 'bike'
                ? ['Chain-Sprocket', 'Battery', 'Tuning', 'Oil Change', 'Tyres']
                : ['Oil & Filter', 'AC Gas', 'Denting / Paint', 'Brakes', 'Battery', 'Alignment']
              ).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              placeholder={isUr ? 'خرچ PKR' : 'Cost PKR'}
              value={mCost}
              onChange={(e) => setMCost(e.target.value)}
              className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-2 text-sm tabular-nums"
              dir="ltr"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
              {t('save')}
            </button>
          </form>
        )}

        {logTab === 'fuel' ? (
          vFuelLogs.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-6 text-center">{t('noFuelLogs')}</p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {vFuelLogs.map((l) => (
                <li key={l.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm text-on-surface">
                      {l.station} ({l.liters} L)
                    </div>
                    <div className="text-xs text-on-surface-variant tabular-nums">
                      <span dir="ltr">{formatShortDate(l.date)}</span> · <span dir="ltr">{l.odometerKm.toLocaleString()} km</span> ·{' '}
                      <span dir="ltr">PKR {l.pricePerLiterPkr}/L</span>
                      {l.kmPerLiter ? ` · ${l.kmPerLiter} km/L` : ''}
                    </div>
                  </div>
                  <span className="font-headline font-semibold text-sm text-on-surface tabular-nums" dir="ltr">
                    -{formatPkr(l.totalPkr)}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : vMaintLogs.length === 0 ? (
          <p className="text-sm text-on-surface-variant py-6 text-center">{t('noMaintLogs')}</p>
        ) : (
          <ul className="divide-y divide-outline-variant">
            {vMaintLogs.map((m) => (
              <li key={m.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleMaintenanceStatus(m.id)}
                    aria-label={`${t('update')} ${m.title}`}
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      m.status === 'completed'
                        ? 'bg-secondary-container text-primary'
                        : 'bg-tertiary-container text-on-tertiary-container'
                    }`}
                  >
                    {m.status === 'completed' ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                  </button>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-on-surface truncate">{m.title}</div>
                    <div className="text-xs text-on-surface-variant tabular-nums">
                      {m.category} · <span dir="ltr">{m.odometerKm.toLocaleString()} km</span>
                      {m.nextDueKm ? ` · ${isUr ? 'اگلی سروس' : 'Next due'}: ${m.nextDueKm.toLocaleString()} km` : ''}
                    </div>
                  </div>
                </div>
                <div className="text-end shrink-0">
                  <div className="font-headline font-semibold text-sm text-on-surface tabular-nums" dir="ltr">
                    {formatPkr(m.costPkr)}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {m.status === 'completed' ? t('completed') : t('upcoming')}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
