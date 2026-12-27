/**
 * Centralized Pakistan authoritative data-source registry.
 *
 * Strictly avoids scraping or fabricated APIs: every source explicitly
 * documents API availability, terms/licensing status, staleness threshold,
 * and manual fallback readiness.
 */

import type { DataSourceRecord } from '../types/domainV2';

export function createDefaultDataSources(): DataSourceRecord[] {
  return [
    {
      id: 'ds-nepra',
      name: 'NEPRA Electricity Tariffs & Notifications',
      organization: 'National Electric Power Regulatory Authority',
      category: 'electricity',
      officialUrl: 'https://nepra.org.pk/tariff/',
      availability: 'manual_only',
      termsNote:
        'No public JSON tariff API guaranteed. Enter verified tariff slabs from your latest official DISCO/NEPRA notification or bill.',
      staleAfterDays: 45,
      manualFallbackActive: true,
    },
    {
      id: 'ds-ogra',
      name: 'OGRA Petroleum & Gas Price Notifications',
      organization: 'Oil & Gas Regulatory Authority',
      category: 'fuel_gas',
      officialUrl: 'https://www.ogra.org.pk/',
      availability: 'manual_only',
      termsNote:
        'Fortnightly notifications are published as official PDFs/press releases. Update manually or via verified server-side integration when enabled.',
      staleAfterDays: 16,
      manualFallbackActive: true,
    },
    {
      id: 'ds-pbs-cpi',
      name: 'PBS Consumer Price Index (CPI)',
      organization: 'Pakistan Bureau of Statistics',
      category: 'cpi_inflation',
      officialUrl: 'https://www.pbs.gov.pk/',
      availability: 'manual_only',
      termsNote:
        'Personal household inflation is computed directly from your recorded prices and kept strictly separate from official national CPI.',
      staleAfterDays: 40,
      manualFallbackActive: true,
    },
    {
      id: 'ds-sbp-raast',
      name: 'SBP / Raast Payment System Specifications',
      organization: 'State Bank of Pakistan',
      category: 'payments',
      officialUrl: 'https://www.sbp.org.pk/dfs/raast.html',
      availability: 'requires_official_api',
      termsNote:
        'Direct Raast initiation or account feeds require an authorized bank/EMI/PSO partner license. Use manual paste, CSV import, or reference tracking.',
      staleAfterDays: 90,
      manualFallbackActive: true,
    },
    {
      id: 'ds-ruet-calendar',
      name: 'Pakistan Hijri & Public Holiday Calendar',
      organization: 'Central Ruet-e-Hilal Committee / Cabinet Division',
      category: 'calendar',
      officialUrl: 'https://cabinet.gov.pk/',
      availability: 'manual_only',
      termsNote:
        'Astronomical Hijri dates are approximate until official moon-sighting confirmation. All Islamic event dates remain user-configurable.',
      staleAfterDays: 30,
      manualFallbackActive: true,
    },
    {
      id: 'ds-market-sync',
      name: 'Gold, Silver & PSX Live Market Sync',
      organization: 'KharchaPK Server Search Proxy (/api/market-rates)',
      category: 'markets',
      officialUrl: 'https://dps.psx.com.pk/',
      availability: 'available',
      termsNote:
        'Uses server-side search grounding with source citations when online and configured. Falls back cleanly to last saved/manual rates offline.',
      staleAfterDays: 3,
      manualFallbackActive: true,
    },
  ];
}

export interface SourceFreshness {
  isStale: boolean;
  daysSinceUpdate: number | null;
  statusLabel: 'fresh' | 'stale' | 'never_updated';
}

/** Evaluates whether a cached external data source should warn about staleness. */
export function evaluateSourceFreshness(
  source: DataSourceRecord,
  nowMs: number = Date.now()
): SourceFreshness {
  if (!source.lastSuccessfulUpdate) {
    return { isStale: true, daysSinceUpdate: null, statusLabel: 'never_updated' };
  }
  const updatedMs = Date.parse(source.lastSuccessfulUpdate);
  if (!Number.isFinite(updatedMs)) {
    return { isStale: true, daysSinceUpdate: null, statusLabel: 'never_updated' };
  }
  const days = Math.max(0, Math.floor((nowMs - updatedMs) / (1000 * 60 * 60 * 24)));
  const isStale = days > source.staleAfterDays;
  return {
    isStale,
    daysSinceUpdate: days,
    statusLabel: isStale ? 'stale' : 'fresh',
  };
}
