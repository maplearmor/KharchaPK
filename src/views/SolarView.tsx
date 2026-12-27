import React, { useMemo, useState } from 'react';
import { Sun, Plus, Upload, BatteryCharging, Wrench, Info } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { computeSolarSummary } from '../services/phase3Analytics';
import { formatPaisaAsPkr, pkrToPaisa } from '../utils/money';
import { formatShortDate, todayIso } from '../utils/hijri';
import type { SolarReading, SolarSystem } from '../types/domainV2';

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const SolarView: React.FC = () => {
  const { state, updateDomainV2, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const domain = state.domainV2!;
  const today = todayIso();

  const systems = useMemo(
    () => domain.solarSystems.filter((s) => !s.archivedAt),
    [domain.solarSystems]
  );
  const [selectedSysId, setSelectedSysId] = useState(systems[0]?.id || '');
  const currentSys = systems.find((s) => s.id === selectedSysId) || systems[0] || null;

  // System setup form
  const [showAddSys, setShowAddSys] = useState(false);
  const [sName, setSName] = useState('');
  const [sKw, setSKw] = useState('10');
  const [sBrand, setSBrand] = useState('Inverex / Growatt');
  const [sModel, setSModel] = useState('');
  const [sDate, setSDate] = useState(today);
  const [sCost, setSCost] = useState('');
  const [sBatt, setSBatt] = useState('0');
  const [sNetMeter, setSNetMeter] = useState(true);
  const [sImportRate, setSImportRate] = useState('');
  const [sExportRate, setSExportRate] = useState('');

  // Reading form
  const [rDate, setRDate] = useState(today);
  const [rGen, setRGen] = useState('');
  const [rImp, setRImp] = useState('');
  const [rExp, setRExp] = useState('');
  const [rBattChg, setRBattChg] = useState('');
  const [rBattDis, setRBattDis] = useState('');
  const [rMaint, setRMaint] = useState('');

  const summary = useMemo(
    () => (currentSys ? computeSolarSummary(currentSys, domain.solarReadings) : null),
    [currentSys, domain.solarReadings]
  );

  const sysReadings = useMemo(
    () =>
      currentSys
        ? domain.solarReadings
            .filter((r) => !r.archivedAt && r.systemId === currentSys.id)
            .sort((a, b) => b.readingDate.localeCompare(a.readingDate))
        : [],
    [domain.solarReadings, currentSys]
  );

  const maxKwh = useMemo(
    () =>
      Math.max(
        10,
        ...sysReadings.flatMap((r) => [r.generatedKwh, r.gridImportKwh, r.gridExportKwh])
      ),
    [sysReadings]
  );

  const handleAddSystem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim() || !Number(sCost)) return;
    const now = new Date().toISOString();
    const sys: SolarSystem = {
      id: makeId('sol'),
      name: sName.trim(),
      capacityKw: Math.max(0.5, Number(sKw) || 5),
      inverterBrand: sBrand.trim() || 'Solar Inverter',
      inverterModel: sModel.trim() || 'Standard',
      installationDate: sDate,
      installationCostPaisa: pkrToPaisa(Number(sCost)),
      batteryCapacityKwh: Number(sBatt) > 0 ? Number(sBatt) : undefined,
      netMeteringEnabled: sNetMeter,
      importRatePaisaPerUnit: sImportRate ? pkrToPaisa(Number(sImportRate)) : undefined,
      exportRatePaisaPerUnit: sExportRate ? pkrToPaisa(Number(sExportRate)) : undefined,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, solarSystems: [sys, ...prev.solarSystems] }),
      { entityTable: 'solar_systems', entityId: sys.id, action: 'create', summary: `Added solar system ${sys.name} (${sys.capacityKw} kW)` }
    );
    setSelectedSysId(sys.id);
    setShowAddSys(false);
    setSName('');
    setSCost('');
    notify(isUr ? 'سولر سسٹم شامل کر دیا گیا۔' : `Solar system "${sys.name}" saved.`);
  };

  const handleAddReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSys) return;
    const now = new Date().toISOString();
    const gen = Math.max(0, Number(rGen) || 0);
    const imp = Math.max(0, Number(rImp) || 0);
    const exp = Math.max(0, Number(rExp) || 0);
    const rec: SolarReading = {
      id: makeId('srd'),
      systemId: currentSys.id,
      readingDate: rDate,
      generatedKwh: gen,
      gridImportKwh: imp,
      gridExportKwh: exp,
      batteryChargeKwh: rBattChg ? Number(rBattChg) : undefined,
      batteryDischargeKwh: rBattDis ? Number(rBattDis) : undefined,
      maintenanceNote: rMaint.trim() || undefined,
      source: 'manual',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local_only',
    };
    updateDomainV2(
      (prev) => ({ ...prev, solarReadings: [rec, ...prev.solarReadings] }),
      { entityTable: 'solar_readings', entityId: rec.id, action: 'create', summary: `Solar log ${rDate}: ${gen} kWh gen` }
    );
    setRGen('');
    setRImp('');
    setRExp('');
    setRBattChg('');
    setRBattDis('');
    setRMaint('');
    notify(isUr ? 'سولر ریڈنگ محفوظ ہو گئی۔' : 'Solar reading saved.');
  };

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentSys) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const now = new Date().toISOString();
      const added: SolarReading[] = [];
      for (let i = 1; i < lines.length; i++) {
        const [date, gen, imp, exp] = lines[i].split(',').map((c) => c.trim());
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
        added.push({
          id: makeId('srd'),
          systemId: currentSys.id,
          readingDate: date,
          generatedKwh: Math.max(0, Number(gen) || 0),
          gridImportKwh: Math.max(0, Number(imp) || 0),
          gridExportKwh: Math.max(0, Number(exp) || 0),
          source: 'csv',
          createdAt: now,
          updatedAt: now,
          syncStatus: 'local_only',
        });
      }
      if (added.length > 0) {
        updateDomainV2((prev) => ({ ...prev, solarReadings: [...added, ...prev.solarReadings] }));
      }
      notify(isUr ? `${added.length} سولر ریڈنگز درآمد ہو گئیں۔` : `Imported ${added.length} solar reading(s).`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-headline font-bold text-xl text-on-surface">
              {isUr ? 'سولر اور نیٹ میٹرنگ مینیجر' : 'Solar & Net Metering Manager'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {isUr
                ? 'جنریشن، گرڈ امپورٹ/ایکسپورٹ (الگ ریٹس)، بیٹری لاگ، بچت اور پے بیک پیریڈ۔'
                : 'Track kWh generation, grid import/export (separate agreement rates), battery backup & payback period.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAddSys((s) => !s)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> {isUr ? 'سولر سسٹم شامل کریں' : 'Add System'}
        </button>
      </section>

      {showAddSys && (
        <form onSubmit={handleAddSystem} className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input required placeholder={isUr ? 'سسٹم کا نام (مثلاً ہوم 10kW)' : 'System name (e.g. Home 10kW)'} value={sName} onChange={(e) => setSName(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
          <input type="number" step="0.5" min="0.5" dir="ltr" placeholder="Capacity kW" value={sKw} onChange={(e) => setSKw(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
          <input placeholder="Inverter Brand" value={sBrand} onChange={(e) => setSBrand(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
          <input placeholder="Inverter Model" value={sModel} onChange={(e) => setSModel(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
          <input type="date" dir="ltr" value={sDate} onChange={(e) => setSDate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
          <input type="number" required min="1" dir="ltr" placeholder="Install Cost PKR" value={sCost} onChange={(e) => setSCost(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
          <input type="number" step="0.1" min="0" dir="ltr" placeholder="Battery kWh (0 if none)" value={sBatt} onChange={(e) => setSBatt(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
          <label className="inline-flex items-center gap-2 text-xs text-on-surface px-1">
            <input type="checkbox" checked={sNetMeter} onChange={(e) => setSNetMeter(e.target.checked)} />
            {isUr ? 'نیٹ میٹرنگ فعال' : 'Net Metering Enabled'}
          </label>
          <input type="number" step="0.01" min="0" dir="ltr" placeholder="Grid Import Rate PKR/kWh" value={sImportRate} onChange={(e) => setSImportRate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
          <input type="number" step="0.01" min="0" dir="ltr" placeholder="Grid Export Rate PKR/kWh" value={sExportRate} onChange={(e) => setSExportRate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddSys(false)} className="px-4 py-2 rounded-xl bg-surface-low text-xs font-semibold">{isUr ? 'منسوخ' : 'Cancel'}</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">{isUr ? 'محفوظ کریں' : 'Save System'}</button>
          </div>
        </form>
      )}

      {!currentSys ? (
        <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-8 text-center text-sm text-on-surface-variant">
          {isUr
            ? 'کوئی سولر سسٹم شامل نہیں۔ اوپر سے اپنا سسٹم اور امپورٹ/ایکسپورٹ ریٹس شامل کریں۔'
            : 'No solar system configured yet. Add your system capacity, install cost, and agreement import/export rates to begin.'}
        </div>
      ) : (
        <>
          {systems.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {systems.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSysId(s.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                    currentSys.id === s.id ? 'bg-secondary-container border-primary text-on-secondary-container' : 'bg-surface-lowest border-outline-variant'
                  }`}
                >
                  {s.name} ({s.capacityKw} kW)
                </button>
              ))}
            </div>
          )}

          {summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-surface-lowest border border-outline-variant">
                <div className="text-xs text-on-surface-variant">{isUr ? 'کل پیداوار' : 'Generated'}</div>
                <div className="font-headline font-bold text-lg text-primary tabular-nums mt-0.5" dir="ltr">
                  {summary.totalGeneratedKwh} kWh
                </div>
                <div className="text-[11px] text-on-surface-variant mt-0.5" dir="ltr">
                  Self: {summary.selfConsumedKwh} · Load: {summary.householdConsumedKwh}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-surface-lowest border border-outline-variant">
                <div className="text-xs text-on-surface-variant">{isUr ? 'امپورٹ / ایکسپورٹ' : 'Import / Export'}</div>
                <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">
                  {summary.totalGridImportKwh} / {summary.totalGridExportKwh} kWh
                </div>
                <div className="text-[11px] text-on-surface-variant mt-0.5" dir="ltr">
                  Credit: {formatPaisaAsPkr(summary.exportCreditPaisa)}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-surface-lowest border border-outline-variant">
                <div className="text-xs text-on-surface-variant">{isUr ? 'تخمینی بچت' : 'Estimated Savings'}</div>
                <div className="font-headline font-bold text-lg text-primary tabular-nums mt-0.5" dir="ltr">
                  {formatPaisaAsPkr(summary.estimatedSavingsPaisa)}
                </div>
                <div className="text-[11px] text-on-surface-variant mt-0.5" dir="ltr">
                  ROI: {summary.roiPct}%
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-surface-lowest border border-outline-variant">
                <div className="text-xs text-on-surface-variant">{isUr ? 'سرمایہ کاری و پے بیک' : 'Investment & Payback'}</div>
                <div className="font-headline font-bold text-base text-on-surface tabular-nums mt-0.5" dir="ltr">
                  {formatPaisaAsPkr(currentSys.installationCostPaisa)}
                </div>
                <div className="text-[11px] text-on-surface-variant mt-0.5" dir="ltr">
                  {summary.paybackMonths ? `~${summary.paybackMonths} months` : 'Add readings'}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form onSubmit={handleAddReading} className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline font-bold text-base text-on-surface">{isUr ? 'سولر ریڈنگ درج کریں' : 'Log Reading'}</h3>
                <label className="inline-flex items-center gap-1 text-xs font-semibold text-primary cursor-pointer hover:underline">
                  <Upload className="w-3.5 h-3.5" /> CSV
                  <input type="file" accept=".csv,text/csv" onChange={handleCsvImport} className="hidden" />
                </label>
              </div>
              <input type="date" dir="ltr" value={rDate} onChange={(e) => setRDate(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" step="0.1" min="0" required dir="ltr" placeholder="Gen kWh" value={rGen} onChange={(e) => setRGen(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
                <input type="number" step="0.1" min="0" dir="ltr" placeholder="Import kWh" value={rImp} onChange={(e) => setRImp(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
                <input type="number" step="0.1" min="0" dir="ltr" placeholder="Export kWh" value={rExp} onChange={(e) => setRExp(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
              </div>
              {currentSys.batteryCapacityKwh ? (
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.1" min="0" dir="ltr" placeholder="Battery Charge kWh" value={rBattChg} onChange={(e) => setRBattChg(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
                  <input type="number" step="0.1" min="0" dir="ltr" placeholder="Battery Discharge kWh" value={rBattDis} onChange={(e) => setRBattDis(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-2.5 py-2 text-xs tabular-nums" />
                </div>
              ) : null}
              <input placeholder={isUr ? 'مینٹیننس یا انورٹر ایرر نوٹ' : 'Maintenance / inverter error note'} value={rMaint} onChange={(e) => setRMaint(e.target.value)} className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-xs" />
              <button type="submit" className="py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">{isUr ? 'ریڈنگ محفوظ کریں' : 'Save Reading'}</button>
            </form>

            <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-on-surface-variant">
                <h3 className="font-headline font-bold text-base text-on-surface">{isUr ? 'جنریشن بمقابلہ گرڈ' : 'Generation vs Grid'}</h3>
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Gen</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#c59b27' }} /> Exp</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-error/80" /> Imp</span>
                </span>
              </div>

              {sysReadings.length > 0 && (
                <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2 border-b border-outline-variant pb-2" dir="ltr">
                  {[...sysReadings].slice(0, 6).reverse().map((r) => (
                    <div key={r.id} className="flex flex-col items-center justify-end h-full gap-1">
                      <div className="flex items-end justify-center gap-0.5 h-20 w-full">
                        <div className="w-2 rounded-t-sm bg-primary" style={{ height: `${Math.max(6, Math.round((r.generatedKwh / maxKwh) * 100))}%` }} />
                        <div className="w-2 rounded-t-sm" style={{ backgroundColor: '#c59b27', height: `${Math.max(4, Math.round((r.gridExportKwh / maxKwh) * 100))}%` }} />
                        <div className="w-2 rounded-t-sm bg-error/80" style={{ height: `${Math.max(4, Math.round((r.gridImportKwh / maxKwh) * 100))}%` }} />
                      </div>
                      <span className="text-[10px] text-on-surface-variant">{r.readingDate.slice(5)}</span>
                    </div>
                  ))}
                </div>
              )}

              <ul className="divide-y divide-outline-variant">
                {sysReadings.slice(0, 8).map((r) => (
                  <li key={r.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-on-surface" dir="ltr">{formatShortDate(r.readingDate)}</span>
                      {r.maintenanceNote && (
                        <span className="ms-2 inline-flex items-center gap-1 text-on-surface-variant">
                          <Wrench className="w-3 h-3" /> {r.maintenanceNote}
                        </span>
                      )}
                      {r.batteryChargeKwh !== undefined && (
                        <span className="ms-2 inline-flex items-center gap-1 text-primary">
                          <BatteryCharging className="w-3 h-3" /> {r.batteryChargeKwh}/{r.batteryDischargeKwh ?? 0} kWh
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-on-surface" dir="ltr">
                      G:{r.generatedKwh} · E:{r.gridExportKwh} · I:{r.gridImportKwh}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="text-[11px] text-on-surface-variant bg-surface-low rounded-xl p-2.5 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-primary" />
                <span>
                  {isUr
                    ? 'انورٹر لائیو API صرف vendor credentials کے بعد دستیاب ہوگا۔ فی الحال دستی اور CSV درآمد (date,gen_kwh,import_kwh,export_kwh) فعال ہیں۔'
                    : 'Direct inverter cloud APIs require vendor credentials. Manual entry and CSV import (date,gen_kwh,import_kwh,export_kwh) work offline.'}
                </span>
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
