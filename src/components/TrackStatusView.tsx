import React, { useEffect, useState } from 'react';
import { Check, MessageCircle, Phone, Search } from 'lucide-react';
import {
  STATUS_FLOW,
  addDaysIso,
  type Language,
} from '../shared/rtoLogic.ts';
import { SHOP_INFO, type Translations } from '../shared/i18n.ts';
import type { PublicTrackItem } from '../types/app.ts';

interface TrackStatusViewProps {
  lang: Language;
  t: Translations;
  initialQuery?: string;
}

export const TrackStatusView: React.FC<TrackStatusViewProps> = ({
  lang,
  t,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<PublicTrackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const runSearch = async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 4) {
      setError('Enter Tracking ID (e.g. VOS-2026-1001) or 10-digit Mobile.');
      return;
    }
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const resp = await fetch(`/api/track?q=${encodeURIComponent(trimmed)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not look up status.');
      setResults(data.results || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check status right now.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      runSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-wider text-[#C6A878]">
          MH-13 Solapur · Live Application Tracker
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC]">{t.trackerTitle}</h1>
        <p className="text-sm sm:text-base text-[#C7CBD1]">{t.trackerSub}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mac-card rounded-3xl p-5 flex flex-col sm:flex-row gap-3"
      >
        <label htmlFor="track-search-input" className="sr-only">
          {t.trackBoxPlaceholder}
        </label>
        <input
          id="track-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.trackBoxPlaceholder}
          className="flex-1 min-h-[52px] px-4 rounded-2xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-base font-medium text-[#F8FAFC] placeholder:text-[#8B93A1] focus:outline-none focus:border-[#648CFF] focus:ring-1 focus:ring-[#648CFF]"
        />
        <button
          type="submit"
          disabled={loading}
          className="mac-btn min-h-[52px] px-7 rounded-2xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] font-bold text-base inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="w-5 h-5" />
          <span>{t.trackBoxButton}</span>
        </button>
      </form>

      {/* Helpful sample button */}
      {!searched && (
        <div className="text-sm text-[#8B93A1] flex flex-wrap items-center gap-2">
          <span>Sample Tracking ID:</span>
          <button
            type="button"
            onClick={() => {
              setQuery('VOS-2026-1001');
              runSearch('VOS-2026-1001');
            }}
            className="font-mono-data font-semibold text-[#A9C7E8] hover:text-[#F8FAFC] underline cursor-pointer"
          >
            VOS-2026-1001
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              setQuery('VOS-2026-1002');
              runSearch('VOS-2026-1002');
            }}
            className="font-mono-data font-semibold text-[#A9C7E8] hover:text-[#F8FAFC] underline cursor-pointer"
          >
            VOS-2026-1002
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-red-950/60 border border-red-500/35 p-4 text-sm font-semibold text-red-200"
        >
          {error}
        </div>
      )}

      {loading && (
        <div className="mac-card rounded-3xl p-8 text-center text-[#C7CBD1] font-medium">
          Loading status...
        </div>
      )}

      {!loading && searched && results.length === 0 && !error && (
        <div className="mac-card rounded-3xl p-8 text-center space-y-4">
          <p className="text-base font-semibold text-[#F8FAFC]">{t.trackerNotFound}</p>
          <a
            href={`tel:+91${SHOP_INFO.phonePrimary}`}
            className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#648CFF] text-[#0B0D10] text-sm font-bold"
          >
            <Phone className="w-4 h-4" />
            <span>{SHOP_INFO.phonePrimary}</span>
          </a>
        </div>
      )}

      {!loading &&
        results.map((item) => {
          const activeIdx = STATUS_FLOW.indexOf(item.status);
          const serviceName =
            lang === 'mr'
              ? item.service.nameMr
              : lang === 'hi'
                ? item.service.nameHi
                : item.service.nameEn;
          const balance = Math.max(0, item.totalFee - item.paidAmount);
          const llStep2Date = item.llIssueDate
            ? addDaysIso(item.llIssueDate, item.llWaitingDays || 30)
            : null;

          return (
            <article key={item.trackingId} className="mac-card rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C7CBD1]/12 pb-5">
                <div>
                  <p className="text-xs font-semibold text-[#C6A878] font-mono-data">
                    {item.trackingId}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-0.5">
                    {item.customerName}
                  </h2>
                  <p className="text-sm text-[#C7CBD1] mt-1">
                    {serviceName} <span aria-hidden="true">·</span> {item.vehicleType}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium text-[#8B93A1]">{t.trackerStatusLabel}</p>
                  <p className="text-lg font-bold text-[#648CFF] mt-0.5">
                    {t.statuses[item.status]}
                  </p>
                </div>
              </div>

              {/* 6-Stage Progress Timeline */}
              <ol className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                {STATUS_FLOW.map((st, idx) => {
                  const done = idx <= activeIdx;
                  const current = idx === activeIdx;
                  return (
                    <li
                      key={st}
                      className={`rounded-2xl p-3 border text-left transition-colors ${
                        current
                          ? 'bg-[#648CFF] border-[#648CFF] text-[#0B0D10]'
                          : done
                            ? 'bg-[#242830] border-[#C6A878]/45 text-[#F8FAFC]'
                            : 'bg-[#0B0D10] border-[#C7CBD1]/10 text-[#8B93A1]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold font-mono-data">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {done && (
                          <Check
                            className={`w-4 h-4 ${current ? 'text-[#0B0D10]' : 'text-[#C6A878]'}`}
                          />
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold leading-snug">
                        {t.statuses[st]}
                      </p>
                    </li>
                  );
                })}
              </ol>

              {/* Privacy-Safe Details */}
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#C7CBD1]/12 text-sm">
                <div>
                  <dt className="text-xs font-medium text-[#8B93A1]">Mobile</dt>
                  <dd className="font-mono-data font-bold text-[#F8FAFC] mt-0.5">
                    {item.mobileMasked}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#8B93A1]">{t.trackerAadhaarLabel}</dt>
                  <dd className="font-mono-data font-bold text-[#F8FAFC] mt-0.5">
                    {item.aadhaarMasked}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#8B93A1]">{t.trackerFeeLabel}</dt>
                  <dd className="font-mono-data font-bold text-[#F8FAFC] mt-0.5">
                    ₹{item.paidAmount} / ₹{item.totalFee}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#8B93A1]">Balance</dt>
                  <dd
                    className={`font-mono-data font-bold mt-0.5 ${
                      balance > 0 ? 'text-[#C6A878]' : 'text-[#A9C7E8]'
                    }`}
                  >
                    ₹{balance}
                  </dd>
                </div>
              </dl>

              {(llStep2Date || item.drivingTestDate) && (
                <div className="rounded-2xl bg-[#0B0D10] border border-[#C6A878]/35 p-4 text-sm text-[#F8FAFC] space-y-1">
                  {llStep2Date && (
                    <p>
                      <strong className="text-[#C6A878]">
                        Learning Licence Step 2 Eligible Date:
                      </strong>{' '}
                      <span className="font-mono-data">{llStep2Date}</span>
                    </p>
                  )}
                  {item.drivingTestDate && (
                    <p>
                      <strong className="text-[#C6A878]">Driving Test Date:</strong>{' '}
                      <span className="font-mono-data">{item.drivingTestDate}</span>
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={`tel:+91${SHOP_INFO.phonePrimary}`}
                  className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#242830] hover:bg-[#2F3540] border border-[#C7CBD1]/16 text-[#F8FAFC] text-sm font-semibold"
                >
                  <Phone className="w-4 h-4 text-[#C6A878]" />
                  <span>
                    {t.callNow} ({SHOP_INFO.phonePrimary})
                  </span>
                </a>
                <a
                  href={`https://wa.me/91${SHOP_INFO.phonePrimary}?text=${encodeURIComponent(
                    `Hello Viraj Online Services, checking status for ${item.trackingId} (${item.customerName})`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-sm font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.whatsappNow}</span>
                </a>
              </div>
            </article>
          );
        })}
    </section>
  );
};
