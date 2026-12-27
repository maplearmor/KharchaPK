import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  CommitteeMember,
  CommitteePool,
  MarketSnapshot,
  PsxHolding,
  SavingsAsset,
} from '../types/kharcha';
import { buildWhatsAppLink, formatPkr, formatShortDate, safeHttpUrl, todayIso } from '../utils/hijri';
import {
  GrowthSeries,
  ReturnComparisonBarChart,
  SavingsComparisonLineChart,
  SpendingDonutChart,
} from '../components/Charts';

type HubMode = 'bc' | 'stocks' | 'savings' | 'compare';

export const SavingsHubView: React.FC = () => {
  const {
    state,
    t,
    updateSettings,
    toggleCommitteeMemberPaid,
    addCommitteePool,
    updateCommitteePool,
    deleteCommitteePool,
    addPsxHolding,
    updatePsxHolding,
    deletePsxHolding,
    addSavingsAsset,
    updateSavingsAsset,
    deleteSavingsAsset,
    applyMarketSnapshot,
    notify,
  } = useStore();

  const isUr = state.settings.language === 'ur';
  const [mode, setMode] = useState<HubMode>('bc');
  const [activePoolId, setActivePoolId] = useState<string>(state.committees[0]?.id || '');
  const [memberFilter, setMemberFilter] = useState<'all' | 'pending' | 'paid'>('all');

  // Live market sync state
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Committee add / edit state
  const [showNewBc, setShowNewBc] = useState(false);
  const [newBcName, setNewBcName] = useState('');
  const [newBcInst, setNewBcInst] = useState('');
  const [newBcTurns, setNewBcTurns] = useState('10');
  const [newBcMyTurn, setNewBcMyTurn] = useState('1');
  const [newBcDue, setNewBcDue] = useState(todayIso());
  const [newBcRecipient, setNewBcRecipient] = useState('');

  const [editingBc, setEditingBc] = useState<CommitteePool | null>(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberTurn, setNewMemberTurn] = useState('2');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [editingMember, setEditingMember] = useState<CommitteeMember | null>(null);

  // PSX add / edit state
  const [showPsxForm, setShowPsxForm] = useState(false);
  const [editingPsxId, setEditingPsxId] = useState<string | null>(null);
  const [psxSymbol, setPsxSymbol] = useState('');
  const [psxName, setPsxName] = useState('');
  const [psxShares, setPsxShares] = useState('');
  const [psxAvgPrice, setPsxAvgPrice] = useState('');
  const [psxCurPrice, setPsxCurPrice] = useState('');
  const [psxShariah, setPsxShariah] = useState(true);

  // Gold & Savings add / edit state
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [assetType, setAssetType] = useState<SavingsAsset['type']>('gold');
  const [assetTitle, setAssetTitle] = useState('');
  const [assetSub, setAssetSub] = useState('');
  const [assetTola, setAssetTola] = useState('');
  const [assetCost, setAssetCost] = useState('');
  const [assetValue, setAssetValue] = useState('');
  const [assetReturnPct, setAssetReturnPct] = useState('');

  // Manual gold rate editor
  const [editingGoldRate, setEditingGoldRate] = useState(false);
  const [goldRateDraft, setGoldRateDraft] = useState(String(state.settings.goldRatePerTolaPkr));

  // Comparison view controls
  const [compareHorizon, setCompareHorizon] = useState<'6m' | '12m'>('6m');
  const [compareScope, setCompareScope] = useState<'portfolio' | 'benchmark'>('portfolio');

  const activePool = state.committees.find((c) => c.id === activePoolId) || state.committees[0];
  const snapshot = state.marketSnapshot;

  // Fetch real live market prices via server-side Google Search grounding
  const handleSyncMarketRates = async () => {
    setSyncing(true);
    setSyncError(null);
    try {
      const symbols = state.psxHoldings.map((h) => h.symbol);
      const res = await fetch('/api/market-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbols }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncError(data?.error || (isUr ? 'مارکیٹ ریٹ نہیں مل سکے۔' : 'Unable to fetch live market rates.'));
        return;
      }
      applyMarketSnapshot(data as MarketSnapshot);
    } catch {
      setSyncError(isUr ? 'نیٹ ورک خرابی — دوبارہ کوشش کریں۔' : 'Network error while fetching live market rates.');
    } finally {
      setSyncing(false);
    }
  };

  // Portfolio metrics
  const bcTotalSaved = useMemo(
    () =>
      state.committees.reduce((sum, c) => {
        const selfPaid = c.members.some((m) => m.isSelf && m.paid);
        const turnsPaid = selfPaid ? c.currentTurn : Math.max(0, c.currentTurn - 1);
        return sum + turnsPaid * c.installmentPkr;
      }, 0),
    [state.committees]
  );

  const psxStats = useMemo(() => {
    const invested = state.psxHoldings.reduce((s, h) => s + h.shares * h.avgPricePkr, 0);
    const current = state.psxHoldings.reduce((s, h) => s + h.shares * h.currentPricePkr, 0);
    const gain = current - invested;
    const pct = invested > 0 ? (gain / invested) * 100 : 0;
    const shariahVal = state.psxHoldings
      .filter((h) => h.shariahCompliant)
      .reduce((s, h) => s + h.shares * h.currentPricePkr, 0);
    const shariahPct = current > 0 ? Math.round((shariahVal / current) * 100) : 0;
    return { invested, current, gain, pct, shariahPct };
  }, [state.psxHoldings]);

  const goldAndOtherStats = useMemo(() => {
    const goldAssets = state.savingsAssets.filter((a) => a.type === 'gold');
    const otherAssets = state.savingsAssets.filter((a) => a.type !== 'gold');
    const goldCurrent = goldAssets.reduce((s, a) => s + a.currentValuePkr, 0);
    const goldCost = goldAssets.reduce((s, a) => {
      if (a.costBasisPkr && a.costBasisPkr > 0) return s + a.costBasisPkr;
      if (a.changePct !== undefined && a.changePct > -99) return s + a.currentValuePkr / (1 + a.changePct / 100);
      return s + a.currentValuePkr;
    }, 0);
    const otherCurrent = otherAssets.reduce((s, a) => s + a.currentValuePkr, 0);
    const otherCost = otherAssets.reduce((s, a) => {
      if (a.costBasisPkr && a.costBasisPkr > 0) return s + a.costBasisPkr;
      if (a.changePct !== undefined && a.changePct > -99) return s + a.currentValuePkr / (1 + a.changePct / 100);
      return s + a.currentValuePkr;
    }, 0);
    const goldPct = goldCost > 0 ? ((goldCurrent - goldCost) / goldCost) * 100 : 0;
    const otherPct = otherCost > 0 ? ((otherCurrent - otherCost) / otherCost) * 100 : 0;
    return {
      goldCurrent,
      goldCost,
      goldPct,
      otherCurrent,
      otherCost,
      otherPct,
      total: goldCurrent + otherCurrent,
    };
  }, [state.savingsAssets]);

  const combinedTotal = bcTotalSaved + psxStats.current + goldAndOtherStats.total;

  // Comparison chart data (uses real synced gold/KSE-100 market history when available)
  const compareChartData = useMemo(() => {
    const useBenchmark = compareScope === 'benchmark' || combinedTotal === 0;
    const baseGold = useBenchmark ? 100000 : goldAndOtherStats.goldCost || goldAndOtherStats.goldCurrent;
    const basePsx = useBenchmark ? 100000 : psxStats.invested || psxStats.current;
    const baseOther = useBenchmark ? 100000 : goldAndOtherStats.otherCost || goldAndOtherStats.otherCurrent;
    const baseBc = useBenchmark ? 100000 : bcTotalSaved;

    // Derive real growth rates from market snapshot when synced, else from user's own entries
    const goldHist = snapshot?.goldHistory6m && snapshot.goldHistory6m.length >= 2 ? snapshot.goldHistory6m : null;
    const kseHist = snapshot?.kse100History6m && snapshot.kse100History6m.length >= 2 ? snapshot.kse100History6m : null;

    const gold6mGrowth = goldHist
      ? (goldHist[goldHist.length - 1].ratePerTolaPkr - goldHist[0].ratePerTolaPkr) / Math.max(1, goldHist[0].ratePerTolaPkr)
      : goldAndOtherStats.goldCost > 0
        ? (goldAndOtherStats.goldCurrent - goldAndOtherStats.goldCost) / goldAndOtherStats.goldCost
        : 0;

    const psx6mGrowth = kseHist
      ? (kseHist[kseHist.length - 1].indexValue - kseHist[0].indexValue) / Math.max(1, kseHist[0].indexValue)
      : psxStats.invested > 0
        ? (psxStats.current - psxStats.invested) / psxStats.invested
        : 0;

    const other6mGrowth =
      goldAndOtherStats.otherCost > 0
        ? (goldAndOtherStats.otherCurrent - goldAndOtherStats.otherCost) / goldAndOtherStats.otherCost
        : 0.06; // approx half-year halal income fund yield benchmark when comparing 100k

    if (compareHorizon === '6m') {
      const labels = goldHist
        ? goldHist.map((p) => p.month)
        : kseHist
          ? kseHist.map((p) => p.month)
          : isUr
            ? ['جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر']
            : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      const count = labels.length;

      const goldVals = labels.map((_, i) => {
        if (goldHist && goldHist[i]) {
          const factor = goldHist[i].ratePerTolaPkr / Math.max(1, goldHist[0].ratePerTolaPkr);
          return Math.round(baseGold * factor);
        }
        const frac = i / Math.max(1, count - 1);
        return Math.round(baseGold * (1 + gold6mGrowth * frac));
      });

      const psxVals = labels.map((_, i) => {
        if (kseHist && kseHist[i]) {
          const factor = kseHist[i].indexValue / Math.max(1, kseHist[0].indexValue);
          return Math.round(basePsx * factor);
        }
        const frac = i / Math.max(1, count - 1);
        return Math.round(basePsx * (1 + psx6mGrowth * frac));
      });

      const otherVals = labels.map((_, i) => {
        const frac = i / Math.max(1, count - 1);
        return Math.round(baseOther * (1 + other6mGrowth * frac));
      });

      const bcVals = labels.map(() => Math.round(baseBc));

      const series: GrowthSeries[] = [
        { id: 'psx', label: t('psxStocks'), color: '#006A4E', values: psxVals },
        { id: 'gold', label: t('goldAssetLabel'), color: '#B4820A', values: goldVals },
        { id: 'other', label: t('halalSavingsLabel'), color: '#0F766E', values: otherVals },
        { id: 'bc', label: t('committeeCashLabel'), color: '#64748B', dashed: true, values: bcVals },
      ];

      const returnBars = [
        {
          label: t('psxStocks'),
          returnPct: basePsx > 0 ? ((psxVals[psxVals.length - 1] - basePsx) / basePsx) * 100 : 0,
          currentValuePkr: psxVals[psxVals.length - 1] || 0,
          color: '#006A4E',
        },
        {
          label: t('goldAssetLabel'),
          returnPct: baseGold > 0 ? ((goldVals[goldVals.length - 1] - baseGold) / baseGold) * 100 : 0,
          currentValuePkr: goldVals[goldVals.length - 1] || 0,
          color: '#B4820A',
        },
        {
          label: t('halalSavingsLabel'),
          returnPct: baseOther > 0 ? ((otherVals[otherVals.length - 1] - baseOther) / baseOther) * 100 : 0,
          currentValuePkr: otherVals[otherVals.length - 1] || 0,
          color: '#0F766E',
        },
        {
          label: t('committeeCashLabel'),
          returnPct: 0,
          currentValuePkr: bcVals[bcVals.length - 1] || 0,
          color: '#64748B',
        },
      ];

      return { labels, series, returnBars, usingBenchmark: useBenchmark };
    }

    // 12-Month projection compounding implied annualized rates from real 6m trend or user entries
    const startGold = useBenchmark ? 100000 : goldAndOtherStats.goldCurrent;
    const startPsx = useBenchmark ? 100000 : psxStats.current;
    const startOther = useBenchmark ? 100000 : goldAndOtherStats.otherCurrent;
    const startBc = useBenchmark ? 100000 : bcTotalSaved;
    const monthlyBcContrib = useBenchmark
      ? 0
      : state.committees.reduce((s, c) => s + c.installmentPkr, 0);

    const goldAnnual = Math.max(-0.25, Math.min(0.6, Math.pow(1 + gold6mGrowth, 2) - 1));
    const psxAnnual = Math.max(-0.25, Math.min(0.8, Math.pow(1 + psx6mGrowth, 2) - 1));
    const otherAnnual = Math.max(0, Math.min(0.35, Math.pow(1 + other6mGrowth, 2) - 1));

    const labels = Array.from({ length: 13 }, (_, i) => (i === 0 ? (isUr ? 'آج' : 'Now') : `${isUr ? 'ماہ' : 'M'}${i}`));
    const goldVals = labels.map((_, i) => Math.round(startGold * Math.pow(1 + goldAnnual, i / 12)));
    const psxVals = labels.map((_, i) => Math.round(startPsx * Math.pow(1 + psxAnnual, i / 12)));
    const otherVals = labels.map((_, i) => Math.round(startOther * Math.pow(1 + otherAnnual, i / 12)));
    const bcVals = labels.map((_, i) => Math.round(startBc + monthlyBcContrib * i));

    const series: GrowthSeries[] = [
      { id: 'psx', label: t('psxStocks'), color: '#006A4E', values: psxVals },
      { id: 'gold', label: t('goldAssetLabel'), color: '#B4820A', values: goldVals },
      { id: 'other', label: t('halalSavingsLabel'), color: '#0F766E', values: otherVals },
      { id: 'bc', label: t('committeeCashLabel'), color: '#64748B', dashed: true, values: bcVals },
    ];

    const returnBars = [
      {
        label: t('psxStocks'),
        returnPct: psxAnnual * 100,
        currentValuePkr: psxVals[12],
        color: '#006A4E',
      },
      {
        label: t('goldAssetLabel'),
        returnPct: goldAnnual * 100,
        currentValuePkr: goldVals[12],
        color: '#B4820A',
      },
      {
        label: t('halalSavingsLabel'),
        returnPct: otherAnnual * 100,
        currentValuePkr: otherVals[12],
        color: '#0F766E',
      },
      {
        label: t('committeeCashLabel'),
        returnPct: 0,
        currentValuePkr: bcVals[12],
        color: '#64748B',
      },
    ];

    return { labels, series, returnBars, usingBenchmark: useBenchmark };
  }, [
    compareScope,
    compareHorizon,
    combinedTotal,
    goldAndOtherStats,
    psxStats,
    bcTotalSaved,
    snapshot,
    state.committees,
    isUr,
    t,
  ]);

  const allocationSlices = useMemo(
    () =>
      [
        { label: t('goldAssetLabel'), value: goldAndOtherStats.goldCurrent, color: '#B4820A' },
        { label: t('psxStocks'), value: psxStats.current, color: '#006A4E' },
        { label: t('halalSavingsLabel'), value: goldAndOtherStats.otherCurrent, color: '#0F766E' },
        { label: t('committeeCashLabel'), value: bcTotalSaved, color: '#64748B' },
      ].filter((s) => s.value > 0),
    [goldAndOtherStats, psxStats.current, bcTotalSaved, t]
  );

  // Committee handlers
  const handleCreateCommittee = (e: React.FormEvent) => {
    e.preventDefault();
    const inst = Math.max(0, Number(newBcInst) || 0);
    const turns = Math.max(2, Number(newBcTurns) || 10);
    if (inst <= 0) return;
    const selfName = state.familyMembers[0]?.name || (isUr ? 'آپ' : 'Self');
    addCommitteePool({
      name: newBcName.trim() || (isUr ? 'نئی فیملی کمیٹی' : 'New Family BC'),
      totalPoolPkr: inst * turns,
      installmentPkr: inst,
      currentTurn: 1,
      totalTurns: turns,
      myTurnNumber: Math.min(turns, Math.max(1, Number(newBcMyTurn) || 1)),
      dueDate: newBcDue || todayIso(),
      payoutRecipient: newBcRecipient.trim() || selfName,
      members: [
        {
          id: `nm-self-${Date.now()}`,
          name: selfName,
          turnNumber: Math.min(turns, Math.max(1, Number(newBcMyTurn) || 1)),
          paid: false,
          isSelf: true,
        },
      ],
    });
    setNewBcName('');
    setNewBcInst('');
    setNewBcRecipient('');
    setShowNewBc(false);
  };

  const handleSaveCommitteeEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBc) return;
    const totalTurns = Math.max(2, Number(editingBc.totalTurns) || 10);
    const installmentPkr = Math.max(1, Number(editingBc.installmentPkr) || 1000);
    updateCommitteePool({
      ...editingBc,
      installmentPkr,
      totalTurns,
      totalPoolPkr: Number(editingBc.totalPoolPkr) || installmentPkr * totalTurns,
      currentTurn: Math.min(totalTurns, Math.max(1, Number(editingBc.currentTurn) || 1)),
      myTurnNumber: Math.min(totalTurns, Math.max(1, Number(editingBc.myTurnNumber) || 1)),
    });
    setEditingBc(null);
  };

  const handleAddMemberToPool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePool || !newMemberName.trim()) return;
    const nextMember: CommitteeMember = {
      id: `cm-${Date.now()}`,
      name: newMemberName.trim(),
      turnNumber: Math.max(1, Number(newMemberTurn) || activePool.members.length + 1),
      paid: false,
      phone: newMemberPhone.trim() || undefined,
    };
    updateCommitteePool({
      ...activePool,
      members: [...activePool.members, nextMember],
    });
    setNewMemberName('');
    setNewMemberPhone('');
    setShowAddMember(false);
  };

  const handleSaveMemberEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePool || !editingMember) return;
    updateCommitteePool({
      ...activePool,
      members: activePool.members.map((m) => (m.id === editingMember.id ? editingMember : m)),
    });
    setEditingMember(null);
  };

  const handleRemoveMember = (memberId: string) => {
    if (!activePool) return;
    updateCommitteePool({
      ...activePool,
      members: activePool.members.filter((m) => m.id !== memberId),
    });
  };

  // PSX handlers
  const openAddPsx = () => {
    setEditingPsxId(null);
    setPsxSymbol('');
    setPsxName('');
    setPsxShares('');
    setPsxAvgPrice('');
    setPsxCurPrice('');
    setPsxShariah(true);
    setShowPsxForm(true);
  };

  const openEditPsx = (h: PsxHolding) => {
    setEditingPsxId(h.id);
    setPsxSymbol(h.symbol);
    setPsxName(h.name);
    setPsxShares(String(h.shares));
    setPsxAvgPrice(String(h.avgPricePkr));
    setPsxCurPrice(String(h.currentPricePkr));
    setPsxShariah(h.shariahCompliant);
    setShowPsxForm(true);
  };

  const handleSavePsx = (e: React.FormEvent) => {
    e.preventDefault();
    const symbol = psxSymbol.trim().toUpperCase();
    const shares = Math.max(1, Number(psxShares) || 0);
    const avgPrice = Math.max(0.01, Number(psxAvgPrice) || 0);
    const curPrice = Math.max(0.01, Number(psxCurPrice) || avgPrice);
    if (!symbol || shares <= 0 || avgPrice <= 0) return;

    if (editingPsxId) {
      updatePsxHolding({
        id: editingPsxId,
        symbol,
        name: psxName.trim() || symbol,
        shares,
        avgPricePkr: avgPrice,
        currentPricePkr: curPrice,
        shariahCompliant: psxShariah,
      });
    } else {
      addPsxHolding({
        symbol,
        name: psxName.trim() || symbol,
        shares,
        avgPricePkr: avgPrice,
        currentPricePkr: curPrice,
        shariahCompliant: psxShariah,
      });
    }
    setShowPsxForm(false);
    setEditingPsxId(null);
  };

  // Savings Asset handlers
  const openAddAsset = () => {
    setEditingAssetId(null);
    setAssetType('gold');
    setAssetTitle('');
    setAssetSub('');
    setAssetTola('');
    setAssetCost('');
    setAssetValue('');
    setAssetReturnPct('');
    setShowAssetForm(true);
  };

  const openEditAsset = (a: SavingsAsset) => {
    setEditingAssetId(a.id);
    setAssetType(a.type);
    setAssetTitle(a.title);
    setAssetSub(a.subtitle);
    setAssetTola(a.weightTola ? String(a.weightTola) : '');
    setAssetCost(a.costBasisPkr ? String(a.costBasisPkr) : '');
    setAssetValue(String(a.currentValuePkr));
    setAssetReturnPct(a.changePct !== undefined ? String(a.changePct) : '');
    setShowAssetForm(true);
  };

  const handleSaveAsset = (e: React.FormEvent) => {
    e.preventDefault();
    const tola = assetType === 'gold' && Number(assetTola) > 0 ? Number(assetTola) : undefined;
    const autoGoldVal = tola ? Math.round(tola * state.settings.goldRatePerTolaPkr) : 0;
    const val = Math.max(0, Number(assetValue) || autoGoldVal);
    if (val <= 0) return;
    const cost = Number(assetCost) > 0 ? Number(assetCost) : undefined;
    const computedPct =
      assetReturnPct.trim() !== ''
        ? Number(assetReturnPct)
        : cost && cost > 0
          ? Math.round(((val - cost) / cost) * 1000) / 10
          : undefined;

    const payload = {
      type: assetType,
      title: assetTitle.trim() || (assetType === 'gold' ? (isUr ? '24 قیراط سونا' : '24K Gold') : 'Savings Asset'),
      subtitle: assetSub.trim() || (tola ? `${tola} Tola` : isUr ? 'محفوظ بچت' : 'Savings'),
      currentValuePkr: val,
      weightTola: tola,
      costBasisPkr: cost,
      changePct: computedPct !== undefined && Number.isFinite(computedPct) ? computedPct : undefined,
    };

    if (editingAssetId) {
      updateSavingsAsset({ id: editingAssetId, ...payload });
    } else {
      addSavingsAsset(payload);
    }
    setShowAssetForm(false);
    setEditingAssetId(null);
  };

  const assetTypeLabel = (tp: SavingsAsset['type']) => {
    if (tp === 'gold') return t('assetTypeGold');
    if (tp === 'mutual_fund') return t('assetTypeMutual');
    if (tp === 'national_savings') return t('assetTypeNational');
    return t('assetTypeBond');
  };

  const handlePrimaryAddClick = () => {
    if (mode === 'bc') {
      setEditingBc(null);
      setShowNewBc((s) => !s);
    } else if (mode === 'stocks') {
      if (showPsxForm && !editingPsxId) setShowPsxForm(false);
      else openAddPsx();
    } else if (mode === 'savings') {
      if (showAssetForm && !editingAssetId) setShowAssetForm(false);
      else openAddAsset();
    } else {
      handleSyncMarketRates();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Live Market Rates Strip */}
      <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 min-w-0">
            <div>
              <div className="text-[11px] font-medium text-on-surface-variant">{t('goldRateLabel')}</div>
              <div className="font-headline font-bold text-sm sm:text-base text-on-surface tabular-nums" dir="ltr">
                {formatPkr(state.settings.goldRatePerTolaPkr)} <span className="text-xs font-normal text-on-surface-variant">/ Tola</span>
              </div>
            </div>
            {snapshot?.kse100Current && (
              <div className="border-s border-outline-variant ps-4">
                <div className="text-[11px] font-medium text-on-surface-variant">{t('kse100Label')}</div>
                <div className="font-headline font-bold text-sm sm:text-base text-primary tabular-nums" dir="ltr">
                  {snapshot.kse100Current.toLocaleString('en-US')}
                </div>
              </div>
            )}
            {snapshot?.silverPerTolaPkr && (
              <div className="border-s border-outline-variant ps-4 hidden sm:block">
                <div className="text-[11px] font-medium text-on-surface-variant">{t('silverRateLabel')}</div>
                <div className="font-headline font-bold text-sm sm:text-base text-on-surface tabular-nums" dir="ltr">
                  {formatPkr(snapshot.silverPerTolaPkr)}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncMarketRates}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? t('fetchingRates') : t('fetchLiveRates')}
          </button>
        </div>

        {syncError && (
          <div className="text-xs px-3 py-2 rounded-xl bg-error-container text-on-error-container">
            {syncError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-on-surface-variant">
          <span className="truncate">
            {snapshot
              ? `${t('syncedAt')}: ${snapshot.asOfDate}${snapshot.summaryNote ? ` · ${snapshot.summaryNote}` : ''}`
              : t('notSyncedYet')}
          </span>
          {snapshot && snapshot.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{t('marketSources')}:</span>
              {snapshot.sources.slice(0, 3).map((src) => {
                const safeHref = safeHttpUrl(src.url);
                if (!safeHref) return null;
                const hostLabel = new URL(safeHref).hostname.replace('www.', '');
                return (
                  <a
                    key={safeHref}
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-primary hover:underline"
                  >
                    {src.title ? src.title.slice(0, 22) : hostLabel}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={t('navSavingsFull')} className="inline-flex flex-wrap p-1 rounded-full bg-surface-container gap-1">
          {([
            { key: 'bc', label: t('committeeBc') },
            { key: 'stocks', label: t('psxStocks') },
            { key: 'savings', label: t('goldAndSave') },
            { key: 'compare', label: t('compareGrowth') },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              role="tab"
              type="button"
              aria-selected={mode === tab.key}
              onClick={() => setMode(tab.key)}
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === tab.key ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {mode !== 'compare' && (
          <button
            type="button"
            onClick={handlePrimaryAddClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {mode === 'bc' ? t('newCommittee') : mode === 'stocks' ? t('addPsxStock') : t('addGoldSaving')}
          </button>
        )}
      </div>

      {/* ═══════════════ COMMITTEE (BC) TAB ═══════════════ */}
      {mode === 'bc' && (
        <div className="flex flex-col gap-4">
          {showNewBc && (
            <form onSubmit={handleCreateCommittee} className="p-5 rounded-2xl bg-surface-lowest border border-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-on-surface-variant">{t('committeeName')}</span>
                <input
                  type="text"
                  required
                  value={newBcName}
                  onChange={(e) => setNewBcName(e.target.value)}
                  placeholder={isUr ? 'فیملی کمیٹی' : 'Family BC'}
                  className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-on-surface-variant">{t('installmentPkr')}</span>
                <input
                  type="number"
                  min="1"
                  required
                  value={newBcInst}
                  onChange={(e) => setNewBcInst(e.target.value)}
                  placeholder="10000"
                  className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-on-surface-variant">{t('totalTurnsLabel')}</span>
                <input
                  type="number"
                  min="2"
                  value={newBcTurns}
                  onChange={(e) => setNewBcTurns(e.target.value)}
                  className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-on-surface-variant">{t('myTurnLabel')}</span>
                <input
                  type="number"
                  min="1"
                  value={newBcMyTurn}
                  onChange={(e) => setNewBcMyTurn(e.target.value)}
                  className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-on-surface-variant">{t('dueDate')}</span>
                <input
                  type="date"
                  value={newBcDue}
                  onChange={(e) => setNewBcDue(e.target.value)}
                  className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  dir="ltr"
                />
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBcRecipient}
                  onChange={(e) => setNewBcRecipient(e.target.value)}
                  placeholder={t('payoutRecipientLabel')}
                  className="flex-1 min-w-0 rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold shrink-0">
                  {t('save')}
                </button>
              </div>
            </form>
          )}

          {editingBc && (
            <form onSubmit={handleSaveCommitteeEdit} className="p-5 rounded-2xl bg-surface-lowest border border-primary/40 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline font-bold text-sm text-on-surface">{t('editCommittee')}</h3>
                <button
                  type="button"
                  onClick={() => setEditingBc(null)}
                  aria-label={t('cancel')}
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-surface-container"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('committeeName')}</span>
                  <input
                    type="text"
                    required
                    value={editingBc.name}
                    onChange={(e) => setEditingBc({ ...editingBc, name: e.target.value })}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('installmentPkr')}</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingBc.installmentPkr}
                    onChange={(e) => {
                      const inst = Number(e.target.value) || 0;
                      setEditingBc({ ...editingBc, installmentPkr: inst, totalPoolPkr: inst * editingBc.totalTurns });
                    }}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('totalPoolAmount')}</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingBc.totalPoolPkr}
                    onChange={(e) => setEditingBc({ ...editingBc, totalPoolPkr: Number(e.target.value) || 0 })}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('currentTurnLabel')}</span>
                  <input
                    type="number"
                    min="1"
                    value={editingBc.currentTurn}
                    onChange={(e) => setEditingBc({ ...editingBc, currentTurn: Number(e.target.value) || 1 })}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('totalTurnsLabel')}</span>
                  <input
                    type="number"
                    min="2"
                    value={editingBc.totalTurns}
                    onChange={(e) => {
                      const turns = Number(e.target.value) || 2;
                      setEditingBc({ ...editingBc, totalTurns: turns, totalPoolPkr: editingBc.installmentPkr * turns });
                    }}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('myTurnLabel')}</span>
                  <input
                    type="number"
                    min="1"
                    value={editingBc.myTurnNumber}
                    onChange={(e) => setEditingBc({ ...editingBc, myTurnNumber: Number(e.target.value) || 1 })}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('dueDate')}</span>
                  <input
                    type="date"
                    value={editingBc.dueDate}
                    onChange={(e) => setEditingBc({ ...editingBc, dueDate: e.target.value })}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('payoutRecipientLabel')}</span>
                  <input
                    type="text"
                    value={editingBc.payoutRecipient}
                    onChange={(e) => setEditingBc({ ...editingBc, payoutRecipient: e.target.value })}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => {
                    deleteCommitteePool(editingBc.id);
                    setEditingBc(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-error hover:bg-error-container/60"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {t('deleteCommittee')}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingBc(null)}
                    className="px-4 py-2 rounded-full border border-outline-variant text-xs font-semibold"
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold">
                    {t('saveChanges')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activePool ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {state.committees.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setActivePoolId(c.id);
                        setEditingBc(null);
                        setEditingMember(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        activePool.id === c.id
                          ? 'bg-secondary-container border-primary text-on-secondary-container'
                          : 'bg-surface-lowest border-outline-variant text-on-surface hover:bg-surface-low'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>

                <article className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium text-on-surface-variant">{t('totalPoolAmount')}</span>
                      <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
                        {formatPkr(activePool.totalPoolPkr)}
                      </h1>
                      <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
                        {t('turn')} {activePool.currentTurn} {t('of')} {activePool.totalTurns} ·{' '}
                        <span dir="ltr">{formatPkr(activePool.installmentPkr)}</span> / {isUr ? 'رکن' : 'member'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingBc({ ...activePool })}
                        aria-label={t('editCommittee')}
                        className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-low text-on-surface-variant hover:text-primary hover:bg-secondary-container/70"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container tabular-nums">
                        {activePool.members.filter((m) => m.paid).length}/{activePool.members.length} {t('paid')}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-secondary-container/60 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-on-secondary-container/80">{t('yourContribution')}</div>
                      <div className="font-headline font-bold text-sm text-primary tabular-nums" dir="ltr">
                        {formatPkr(
                          activePool.members.some((m) => m.isSelf && m.paid)
                            ? activePool.currentTurn * activePool.installmentPkr
                            : Math.max(0, activePool.currentTurn - 1) * activePool.installmentPkr
                        )}{' '}
                        ({activePool.currentTurn}/{activePool.totalTurns})
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-primary whitespace-nowrap">
                      {t('yourTurn')} #{activePool.myTurnNumber}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="w-full h-2.5 rounded-full bg-surface-high overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{
                          width: `${Math.round(
                            (activePool.members.filter((m) => m.paid).length / Math.max(1, activePool.members.length)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-on-surface-variant">
                      <span className="tabular-nums">
                        {t('collected')}:{' '}
                        <span dir="ltr">
                          {formatPkr(activePool.members.filter((m) => m.paid).length * activePool.installmentPkr)}
                        </span>
                      </span>
                      <span className="text-primary font-medium">
                        {t('payout')}: {activePool.payoutRecipient}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-on-surface-variant">{t('dueDate')}</div>
                      <div className="font-semibold text-sm text-on-surface tabular-nums" dir="ltr">
                        {formatShortDate(activePool.dueDate)}
                      </div>
                    </div>
                    <a
                      href={buildWhatsAppLink(
                        '',
                        `Assalam-o-Alaikum! Reminder for ${activePool.name} (Turn ${activePool.currentTurn} · ${formatPkr(activePool.installmentPkr)}) due ${formatShortDate(activePool.dueDate)} for ${activePool.payoutRecipient}.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {t('remindPending')}
                    </a>
                  </div>
                </article>
              </div>

              <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-headline font-bold text-lg text-on-surface">{t('membersAndTurns')}</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddMember((v) => !v)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                    >
                      <Plus className="w-3 h-3" /> {t('addMember')}
                    </button>
                    <div className="inline-flex p-1 rounded-full bg-surface-container gap-1">
                      {([
                        { key: 'all', label: t('all') },
                        { key: 'pending', label: t('pending') },
                        { key: 'paid', label: t('paid') },
                      ] as const).map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setMemberFilter(st.key)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            memberFilter === st.key ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {showAddMember && (
                  <form onSubmit={handleAddMemberToPool} className="p-3.5 rounded-xl bg-surface-low grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                    <input
                      type="text"
                      required
                      placeholder={isUr ? 'رکن کا نام' : 'Member Name'}
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm"
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder={t('turn')}
                      value={newMemberTurn}
                      onChange={(e) => setNewMemberTurn(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm tabular-nums"
                      dir="ltr"
                    />
                    <input
                      type="tel"
                      placeholder="0300..."
                      value={newMemberPhone}
                      onChange={(e) => setNewMemberPhone(e.target.value)}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm"
                      dir="ltr"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold">
                      {t('add')}
                    </button>
                  </form>
                )}

                {editingMember && (
                  <form onSubmit={handleSaveMemberEdit} className="p-3.5 rounded-xl bg-surface-low grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                    <input
                      type="text"
                      required
                      value={editingMember.name}
                      onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm"
                    />
                    <input
                      type="number"
                      min="1"
                      value={editingMember.turnNumber}
                      onChange={(e) => setEditingMember({ ...editingMember, turnNumber: Number(e.target.value) || 1 })}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm tabular-nums"
                      dir="ltr"
                    />
                    <input
                      type="tel"
                      placeholder="0300..."
                      value={editingMember.phone || ''}
                      onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                      className="rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm"
                      dir="ltr"
                    />
                    <div className="flex gap-1.5">
                      <button type="submit" className="flex-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold">
                        {t('save')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMember(null)}
                        className="px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                )}

                <ul className="divide-y divide-outline-variant">
                  {activePool.members
                    .filter((m) => memberFilter === 'all' || (memberFilter === 'paid' ? m.paid : !m.paid))
                    .map((m) => (
                      <li key={m.id} className="py-3.5 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleCommitteeMemberPaid(activePool.id, m.id)}
                            aria-label={`${t('markPaid')} ${m.name}`}
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              m.paid
                                ? 'bg-secondary-container text-primary'
                                : 'bg-tertiary-container text-on-tertiary-container'
                            }`}
                          >
                            {m.paid ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                          </button>
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-on-surface truncate">{m.name}</div>
                            <div className="text-xs text-on-surface-variant">
                              {t('turn')} #{m.turnNumber} ·{' '}
                              {m.paid
                                ? `${t('paid')}${m.method ? ` (${m.method})` : ''}`
                                : `${t('pending')} ${formatPkr(activePool.installmentPkr)}`}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleCommitteeMemberPaid(activePool.id, m.id)}
                            className="px-2.5 py-1 rounded-full border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
                          >
                            {m.paid ? t('markPending') : t('markPaid')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMember({ ...m })}
                            aria-label={`${t('edit')} ${m.name}`}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {!m.isSelf && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id)}
                              aria-label={`${t('delete')} ${m.name}`}
                              className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-error-container hover:text-error"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!m.paid && (
                            <a
                              href={buildWhatsAppLink(
                                m.phone || '',
                                `Assalam-o-Alaikum ${m.name}! Reminder for your ${activePool.name} installment (${formatPkr(activePool.installmentPkr)}) due ${formatShortDate(activePool.dueDate)}.`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold"
                            >
                              <MessageCircle className="w-3 h-3" /> {t('remind')}
                            </a>
                          )}
                        </div>
                      </li>
                    ))}
                </ul>
              </section>
            </div>
          ) : (
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-8 flex flex-col items-center justify-center text-center gap-3">
              <p className="text-sm text-on-surface-variant max-w-md">{t('noCommittees')}</p>
              <button
                type="button"
                onClick={() => setShowNewBc(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95"
              >
                <Plus className="w-4 h-4" />
                {t('newCommittee')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ PSX STOCKS TAB ═══════════════ */}
      {mode === 'stocks' && (
        <div className="flex flex-col gap-4">
          {showPsxForm && (
            <form onSubmit={handleSavePsx} className="p-5 rounded-2xl bg-surface-lowest border border-primary/40 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline font-bold text-sm text-on-surface">
                  {editingPsxId ? t('editStock') : t('addPsxStock')}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowPsxForm(false);
                    setEditingPsxId(null);
                  }}
                  aria-label={t('cancel')}
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-surface-container"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{isUr ? 'ٹکر' : 'Symbol'}</span>
                  <input
                    type="text"
                    required
                    value={psxSymbol}
                    onChange={(e) => setPsxSymbol(e.target.value)}
                    placeholder="MEBL"
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm uppercase"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{isUr ? 'کمپنی کا نام' : 'Company Name'}</span>
                  <input
                    type="text"
                    value={psxName}
                    onChange={(e) => setPsxName(e.target.value)}
                    placeholder="Meezan Bank"
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('shares')}</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={psxShares}
                    onChange={(e) => setPsxShares(e.target.value)}
                    placeholder="100"
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('avgBuyPricePkr')}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={psxAvgPrice}
                    onChange={(e) => setPsxAvgPrice(e.target.value)}
                    placeholder="195"
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('currentPricePkr')}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={psxCurPrice}
                    onChange={(e) => setPsxCurPrice(e.target.value)}
                    placeholder={psxAvgPrice || '240'}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={psxShariah}
                    onChange={(e) => setPsxShariah(e.target.checked)}
                    className="accent-primary w-4 h-4"
                  />
                  {t('shariahCompliant')}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPsxForm(false);
                      setEditingPsxId(null);
                    }}
                    className="px-4 py-2 rounded-full border border-outline-variant text-xs font-semibold"
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold">
                    {editingPsxId ? t('saveChanges') : t('save')}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <article className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-medium text-on-surface-variant">{t('psxPortfolioValue')}</span>
                  <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
                    {formatPkr(psxStats.current)}
                  </h1>
                  <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
                    {t('invested')}: <span dir="ltr">{formatPkr(psxStats.invested)}</span> · CDC
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                    psxStats.pct >= 0 ? 'bg-secondary-container text-primary' : 'bg-error-container text-error'
                  }`}
                  dir="ltr"
                >
                  {psxStats.pct >= 0 ? '+' : ''}
                  {psxStats.pct.toFixed(1)}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-surface-low">
                <div>
                  <div className="text-xs text-on-surface-variant">{t('unrealizedGain')}</div>
                  <div
                    className={`font-headline font-bold text-base tabular-nums ${
                      psxStats.gain >= 0 ? 'text-primary' : 'text-error'
                    }`}
                    dir="ltr"
                  >
                    {psxStats.gain >= 0 ? '+' : ''}
                    {formatPkr(psxStats.gain)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-on-surface-variant">{t('shariahCompliant')}</div>
                  <div className="font-headline font-bold text-base text-on-surface tabular-nums">{psxStats.shariahPct}%</div>
                </div>
              </div>
            </article>

            <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5">
              <h2 className="font-headline font-bold text-lg text-on-surface mb-3">{t('psxHoldings')}</h2>
              {state.psxHoldings.length === 0 ? (
                <p className="text-sm text-on-surface-variant py-6 text-center">{t('noPsxHoldings')}</p>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {state.psxHoldings.map((h) => {
                    const value = h.shares * h.currentPricePkr;
                    const gainPct = ((h.currentPricePkr - h.avgPricePkr) / Math.max(0.01, h.avgPricePkr)) * 100;
                    return (
                      <li key={h.id} className="py-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-on-surface truncate">
                            {h.symbol} · {h.name}
                          </div>
                          <div className="text-xs text-on-surface-variant tabular-nums">
                            {h.shares} {t('shares')} · {isUr ? 'اوسط' : 'Avg'} PKR {h.avgPricePkr} → PKR {h.currentPricePkr}
                            {h.shariahCompliant ? ` · ${t('shariahCompliant')}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-end tabular-nums" dir="ltr">
                            <div className="font-mono font-semibold text-sm text-on-surface">{formatPkr(value)}</div>
                            <div className={`text-xs font-semibold ${gainPct >= 0 ? 'text-primary' : 'text-error'}`}>
                              {gainPct >= 0 ? '+' : ''}
                              {gainPct.toFixed(1)}%
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditPsx(h)}
                            aria-label={`${t('edit')} ${h.symbol}`}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePsxHolding(h.id)}
                            aria-label={`${t('delete')} ${h.symbol}`}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-error-container hover:text-error"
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
        </div>
      )}

      {/* ═══════════════ GOLD & SAVINGS TAB ═══════════════ */}
      {mode === 'savings' && (
        <div className="flex flex-col gap-4">
          {showAssetForm && (
            <form onSubmit={handleSaveAsset} className="p-5 rounded-2xl bg-surface-lowest border border-primary/40 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline font-bold text-sm text-on-surface">
                  {editingAssetId ? t('editAsset') : t('addGoldSaving')}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAssetForm(false);
                    setEditingAssetId(null);
                  }}
                  aria-label={t('cancel')}
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-surface-container"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('categoryLabel')}</span>
                  <select
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value as SavingsAsset['type'])}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                  >
                    <option value="gold">{t('assetTypeGold')}</option>
                    <option value="mutual_fund">{t('assetTypeMutual')}</option>
                    <option value="national_savings">{t('assetTypeNational')}</option>
                    <option value="prize_bond">{t('assetTypeBond')}</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{isUr ? 'عنوان' : 'Asset Title'}</span>
                  <input
                    type="text"
                    required
                    value={assetTitle}
                    onChange={(e) => setAssetTitle(e.target.value)}
                    placeholder={assetType === 'gold' ? '24K Gold (1.5 Tola)' : 'Meezan Islamic Income Fund'}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{isUr ? 'تفصیل / نوٹ' : 'Subtitle / Note'}</span>
                  <input
                    type="text"
                    value={assetSub}
                    onChange={(e) => setAssetSub(e.target.value)}
                    placeholder={isUr ? 'بینک لاکر / ماہانہ SIP' : 'Bank Locker / Monthly SIP'}
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>
                {assetType === 'gold' && (
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">{t('goldWeightTola')}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={assetTola}
                      onChange={(e) => {
                        setAssetTola(e.target.value);
                        const w = Number(e.target.value);
                        if (w > 0) setAssetValue(String(Math.round(w * state.settings.goldRatePerTolaPkr)));
                      }}
                      placeholder="1.5"
                      className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                      dir="ltr"
                    />
                  </label>
                )}
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('costBasisPkr')}</span>
                  <input
                    type="number"
                    min="0"
                    value={assetCost}
                    onChange={(e) => setAssetCost(e.target.value)}
                    placeholder="0"
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('currentPricePkr')}</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={assetValue}
                    onChange={(e) => setAssetValue(e.target.value)}
                    placeholder="0"
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-on-surface-variant">{t('returnPctLabel')}</span>
                  <input
                    type="number"
                    step="0.1"
                    value={assetReturnPct}
                    onChange={(e) => setAssetReturnPct(e.target.value)}
                    placeholder="8.5"
                    className="rounded-xl bg-surface-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                    dir="ltr"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => {
                    setShowAssetForm(false);
                    setEditingAssetId(null);
                  }}
                  className="px-4 py-2 rounded-full border border-outline-variant text-xs font-semibold"
                >
                  {t('cancel')}
                </button>
                <button type="submit" className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold">
                  {editingAssetId ? t('saveChanges') : t('save')}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <article className="lg:col-span-5 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
              <div>
                <span className="text-xs font-medium text-on-surface-variant">{t('goldSavingsBalance')}</span>
                <h1 className="font-headline font-bold text-3xl text-on-surface tabular-nums mt-0.5" dir="ltr">
                  {formatPkr(goldAndOtherStats.total)}
                </h1>
                <div className="flex items-center justify-between gap-2 mt-2">
                  <p className="text-sm text-on-surface-variant tabular-nums">
                    {t('goldRateLabel')}:{' '}
                    <span dir="ltr" className="font-semibold text-on-surface">
                      {formatPkr(state.settings.goldRatePerTolaPkr)} / {isUr ? 'تولہ' : 'Tola'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGoldRateDraft(String(state.settings.goldRatePerTolaPkr));
                      setEditingGoldRate((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <Pencil className="w-3 h-3" /> {t('edit')}
                  </button>
                </div>
              </div>

              {editingGoldRate && (
                <div className="p-3 rounded-xl bg-surface-low flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    value={goldRateDraft}
                    onChange={(e) => setGoldRateDraft(e.target.value)}
                    className="flex-1 rounded-lg bg-surface-lowest border border-outline-variant px-3 py-1.5 text-sm font-mono tabular-nums"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextRate = Math.max(1, Number(goldRateDraft) || state.settings.goldRatePerTolaPkr);
                      updateSettings({
                        goldRatePerTolaPkr: nextRate,
                        goldNisabPkr: Math.round(nextRate * 7.5),
                      });
                      setEditingGoldRate(false);
                      notify(`${t('goldRateLabel')}: ${formatPkr(nextRate)}`);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold"
                  >
                    {t('save')}
                  </button>
                </div>
              )}

              <div className="p-4 rounded-xl bg-surface-low text-xs text-on-surface-variant leading-relaxed">
                {isUr
                  ? 'اس میں 24 قیراط سونا، میزان اسلامک انکم فنڈ، نیشنل سیونگز سرٹیفکیٹس اور پرائز بانڈز شامل ہیں۔'
                  : 'Includes 24K physical gold, Meezan Islamic Income Fund SIPs, National Savings Certificates (DSC), and Prize Bonds.'}
              </div>
            </article>

            <section className="lg:col-span-7 rounded-2xl bg-surface-lowest border border-outline-variant p-5">
              <h2 className="font-headline font-bold text-lg text-on-surface mb-3">{t('assetsSavingPlans')}</h2>
              {state.savingsAssets.length === 0 ? (
                <p className="text-sm text-on-surface-variant py-6 text-center">{t('noSavingsAssets')}</p>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {state.savingsAssets.map((a) => (
                    <li key={a.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-on-surface truncate">{a.title}</div>
                        <div className="text-xs text-on-surface-variant">
                          {assetTypeLabel(a.type)} · {a.subtitle}
                          {a.weightTola ? ` · ${a.weightTola} Tola` : ''}
                          {a.changePct !== undefined
                            ? ` · ${a.changePct >= 0 ? '+' : ''}${a.changePct}%`
                            : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono font-semibold text-sm text-on-surface tabular-nums" dir="ltr">
                          {formatPkr(a.currentValuePkr)}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditAsset(a)}
                          aria-label={`${t('edit')} ${a.title}`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavingsAsset(a.id)}
                          aria-label={`${t('delete')} ${a.title}`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-error-container hover:text-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ═══════════════ COMPARE GROWTH TAB ═══════════════ */}
      {mode === 'compare' && (
        <div className="flex flex-col gap-5">
          {/* Top KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-4">
              <div className="text-xs text-on-surface-variant">{t('totalSavingsCombined')}</div>
              <div className="font-headline font-bold text-xl text-on-surface tabular-nums mt-1" dir="ltr">
                {formatPkr(combinedTotal)}
              </div>
            </div>
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-4">
              <div className="text-xs text-on-surface-variant">{t('committeeCashLabel')}</div>
              <div className="font-headline font-bold text-xl text-on-surface tabular-nums mt-1" dir="ltr">
                {formatPkr(bcTotalSaved)}
              </div>
            </div>
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-4">
              <div className="text-xs text-on-surface-variant">{t('psxStocks')}</div>
              <div className="font-headline font-bold text-xl text-primary tabular-nums mt-1" dir="ltr">
                {formatPkr(psxStats.current)}
              </div>
            </div>
            <div className="rounded-2xl bg-surface-lowest border border-outline-variant p-4">
              <div className="text-xs text-on-surface-variant">{t('goldAndSave')}</div>
              <div className="font-headline font-bold text-xl text-accent tabular-nums mt-1" dir="ltr">
                {formatPkr(goldAndOtherStats.total)}
              </div>
            </div>
          </div>

          {/* Multi-Line Growth Comparison Chart */}
          <section className="rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary shrink-0" />
                <div>
                  <h2 className="font-headline font-bold text-lg text-on-surface">{t('savingsGrowthTitle')}</h2>
                  <p className="text-xs text-on-surface-variant">
                    {compareChartData.usingBenchmark
                      ? (isUr ? 'PKR 100,000 کے مساوی سرمائے پر مارکیٹ موازنہ' : 'Comparing PKR 100,000 invested across each asset class.')
                      : snapshot
                        ? (isUr ? 'لائیو سونے اور KSE-100 مارکیٹ ریٹس پر مبنی' : 'Indexed to live synced Pakistan gold & KSE-100 market history.')
                        : (isUr ? 'آپ کے اندراجات کی بنیاد پر — لائیو ریٹس کے لیے اوپر بٹن دبائیں' : 'Based on your entries — click Sync Live Rates above for real online gold & PSX history.')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-1 rounded-full bg-surface-container gap-1">
                  <button
                    type="button"
                    onClick={() => setCompareScope('portfolio')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      compareScope === 'portfolio' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
                    }`}
                  >
                    {t('myPortfolio')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareScope('benchmark')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      compareScope === 'benchmark' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
                    }`}
                  >
                    {t('benchmark100k')}
                  </button>
                </div>
                <div className="inline-flex p-1 rounded-full bg-surface-container gap-1">
                  <button
                    type="button"
                    onClick={() => setCompareHorizon('6m')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      compareHorizon === '6m' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
                    }`}
                  >
                    {t('sixMonthTrend')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareHorizon('12m')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      compareHorizon === '12m' ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'
                    }`}
                  >
                    {t('twelveMonthProjection')}
                  </button>
                </div>
              </div>
            </div>

            <SavingsComparisonLineChart
              labels={compareChartData.labels}
              series={compareChartData.series}
            />
          </section>

          {/* Bottom Row: Return % Bars + Allocation Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <section className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
              <h2 className="font-headline font-bold text-lg text-on-surface">{t('returnComparisonTitle')}</h2>
              <ReturnComparisonBarChart items={compareChartData.returnBars} />
            </section>

            <section className="lg:col-span-6 rounded-2xl bg-surface-lowest border border-outline-variant p-5 flex flex-col gap-4">
              <h2 className="font-headline font-bold text-lg text-on-surface">{t('wealthAllocationTitle')}</h2>
              {allocationSlices.length > 0 ? (
                <SpendingDonutChart
                  slices={allocationSlices}
                  centerSub={t('totalSavingsCombined')}
                />
              ) : (
                <p className="text-sm text-on-surface-variant py-8 text-center">{t('noDataYet')}</p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
