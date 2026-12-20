import { useEffect, useState } from 'react';
import { Calendar, Clock, Hourglass, ShieldAlert } from 'lucide-react';

const UNIT_MINUTES = {
  minutes: 1,
  hours: 60,
  days: 1440,
};

const CLOSE_DURATION_PRESETS = [
  { id: 'never', label: 'No close limit', value: null, unit: 'minutes' },
  { id: '15m', label: '15 Min', value: 15, unit: 'minutes' },
  { id: '1h', label: '1 Hour', value: 1, unit: 'hours' },
  { id: '6h', label: '6 Hours', value: 6, unit: 'hours' },
  { id: '1d', label: '1 Day', value: 1, unit: 'days' },
  { id: '7d', label: '7 Days', value: 7, unit: 'days' },
  { id: '30d', label: '30 Days', value: 30, unit: 'days' },
];

const POST_OPEN_PRESETS = [
  { id: 'off', label: 'Off', minutes: null },
  { id: '5m', label: '5 Min', minutes: 5 },
  { id: '1h', label: '1 Hour', minutes: 60 },
  { id: '1d', label: '1 Day', minutes: 1440 },
  { id: '7d', label: '7 Days', minutes: 10080 },
  { id: 'custom', label: 'Custom', minutes: null },
];

export function computeTimingSummary(draft, now = new Date()) {
  const scheduledDate = draft?.scheduledAt ? new Date(draft.scheduledAt) : null;
  const hasValidSchedule = Boolean(scheduledDate && !Number.isNaN(scheduledDate.getTime()));
  const openAt = hasValidSchedule ? scheduledDate : now;

  let expiresAt = null;
  let durationMinutes = null;
  if (draft?.closeMode === 'duration') {
    const val = Math.max(1, Number(draft.closeDurationValue) || 1);
    const mult = UNIT_MINUTES[draft.closeDurationUnit || 'hours'] || 60;
    durationMinutes = val * mult;
    expiresAt = new Date(openAt.getTime() + durationMinutes * 60_000);
  } else if (draft?.closeMode === 'exact' && draft?.customCloseAt) {
    const parsedClose = new Date(draft.customCloseAt);
    if (!Number.isNaN(parsedClose.getTime())) {
      expiresAt = parsedClose;
    }
  }

  let expireAfterOpenMinutes = null;
  const presetMatch = POST_OPEN_PRESETS.find((p) => p.id === draft?.postOpenPreset);
  if (presetMatch && presetMatch.minutes) {
    expireAfterOpenMinutes = presetMatch.minutes;
  } else if (draft?.postOpenPreset === 'custom') {
    const val = Math.max(1, Number(draft.postOpenValue) || 1);
    const mult = UNIT_MINUTES[draft.postOpenUnit || 'hours'] || 60;
    expireAfterOpenMinutes = val * mult;
  }

  return {
    isScheduled: hasValidSchedule && scheduledDate.getTime() > now.getTime(),
    openAt,
    expiresAt,
    durationMinutes,
    expireAfterOpenMinutes,
    invalidCloseBeforeOpen: Boolean(expiresAt && expiresAt.getTime() <= openAt.getTime()),
  };
}

function toLocalInputValue(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function formatReadableDuration(minutes) {
  const m = Math.max(1, Math.round(Number(minutes) || 0));
  if (m % 1440 === 0) {
    const d = m / 1440;
    return `${d} ${d === 1 ? 'day' : 'days'}`;
  }
  if (m % 60 === 0) {
    const h = m / 60;
    return `${h} ${h === 1 ? 'hour' : 'hours'}`;
  }
  return `${m} ${m === 1 ? 'minute' : 'minutes'}`;
}

export default function LinkTimingPanel({ draft, updateDraft, stepNumber = 2 }) {
  const [liveNow, setLiveNow] = useState(() => new Date());

  // Tick real-time clock when link opens immediately or close window is relative to now
  useEffect(() => {
    const timer = setInterval(() => setLiveNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const summary = computeTimingSummary(draft, liveNow);

  const activeClosePresetId = (() => {
    if (draft.closeMode === 'never' || !draft.closeMode) return 'never';
    if (draft.closeMode === 'exact') return 'exact';
    const match = CLOSE_DURATION_PRESETS.find(
      (p) =>
        p.value === Number(draft.closeDurationValue) &&
        p.unit === (draft.closeDurationUnit || 'hours')
    );
    return match ? match.id : 'custom';
  })();

  const applyOpenPreset = (kind) => {
    const now = new Date();
    const target = new Date(now);
    if (kind === 'now') {
      updateDraft({ scheduledAt: '' }, { step: stepNumber });
      return;
    }
    if (kind === 'tonight') {
      target.setHours(23, 59, 0, 0);
    } else if (kind === 'tomorrow9') {
      target.setDate(now.getDate() + 1);
      target.setHours(9, 0, 0, 0);
    } else if (kind === 'month') {
      target.setMonth(now.getMonth() + 1);
    }
    updateDraft({ scheduledAt: toLocalInputValue(target) }, { step: stepNumber });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-indigo-400/25 bg-indigo-500/[0.04] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
          <Clock className="h-3.5 w-3.5" /> Real-Time Link Open, Close &amp; Expiry Schedule
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-500 dark:text-emerald-300">
          Live: {liveNow.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>

      {/* 1. Open Date & Time */}
      <div className="space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Calendar className="h-3.5 w-3.5 text-amber-400" /> 1. Link Opening Date &amp; Time
        </label>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => applyOpenPreset('now')}
            className={`rounded-xl px-3 py-1.5 font-semibold transition ${
              !draft.scheduledAt
                ? 'bg-amber-400 text-slate-950'
                : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
            }`}
          >
            Open Immediately
          </button>
          <button
            type="button"
            onClick={() => applyOpenPreset('tonight')}
            className="rounded-xl border border-slate-200 dark:border-white/15 px-2.5 py-1.5 font-semibold hover:bg-white/10"
          >
            Tonight 11:59 PM
          </button>
          <button
            type="button"
            onClick={() => applyOpenPreset('tomorrow9')}
            className="rounded-xl border border-slate-200 dark:border-white/15 px-2.5 py-1.5 font-semibold hover:bg-white/10"
          >
            Tomorrow 9:00 AM
          </button>
        </div>
        <input
          type="datetime-local"
          value={draft.scheduledAt || ''}
          onChange={(e) => updateDraft({ scheduledAt: e.target.value }, { step: stepNumber })}
          className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
        />
      </div>

      {/* 2. Close Duration / Exact Close Date-Time */}
      <div className="space-y-2 border-t border-slate-200/70 dark:border-white/10 pt-3">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Hourglass className="h-3.5 w-3.5 text-amber-400" /> 2. Active Window / Close Duration from Opening
        </label>
        <div className="flex flex-wrap gap-1.5">
          {CLOSE_DURATION_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                updateDraft(
                  p.id === 'never'
                    ? { closeMode: 'never' }
                    : {
                        closeMode: 'duration',
                        closeDurationValue: p.value,
                        closeDurationUnit: p.unit,
                      },
                  { step: stepNumber }
                )
              }
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
                activeClosePresetId === p.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              updateDraft(
                {
                  closeMode: 'duration',
                  closeDurationValue: draft.closeDurationValue || 2,
                  closeDurationUnit: draft.closeDurationUnit || 'hours',
                },
                { step: stepNumber }
              )
            }
            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
              activeClosePresetId === 'custom'
                ? 'bg-amber-400 text-slate-950'
                : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
            }`}
          >
            Custom Duration
          </button>
          <button
            type="button"
            onClick={() => {
              const base = new Date(summary.openAt.getTime() + 2 * 3_600_000);
              updateDraft(
                {
                  closeMode: 'exact',
                  customCloseAt: draft.customCloseAt || toLocalInputValue(base),
                },
                { step: stepNumber }
              );
            }}
            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
              activeClosePresetId === 'exact'
                ? 'bg-amber-400 text-slate-950'
                : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
            }`}
          >
            Exact Close Date/Time
          </button>
        </div>

        {draft.closeMode === 'duration' && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="number"
              min="1"
              max="3650"
              value={draft.closeDurationValue ?? 1}
              onChange={(e) =>
                updateDraft({ closeDurationValue: Math.max(1, Number(e.target.value) || 1) }, { step: stepNumber })
              }
              className="w-24 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-1.5 text-xs"
            />
            <select
              value={draft.closeDurationUnit || 'hours'}
              onChange={(e) => updateDraft({ closeDurationUnit: e.target.value }, { step: stepNumber })}
              className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
            >
              <option value="minutes">Minutes after open</option>
              <option value="hours">Hours after open</option>
              <option value="days">Days after open</option>
            </select>
          </div>
        )}

        {draft.closeMode === 'exact' && (
          <input
            type="datetime-local"
            value={draft.customCloseAt || ''}
            onChange={(e) => updateDraft({ customCloseAt: e.target.value }, { step: stepNumber })}
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
          />
        )}
      </div>

      {/* 3. Expiring Duration Triggered After First Recipient Opens */}
      <div className="space-y-2 border-t border-slate-200/70 dark:border-white/10 pt-3">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <ShieldAlert className="h-3.5 w-3.5 text-rose-400" /> 3. Auto-Expire After Recipient Opens Link
        </label>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Countdown starts when the recipient enters their name and opens the greeting for the first time.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {POST_OPEN_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => updateDraft({ postOpenPreset: p.id }, { step: stepNumber })}
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
                (draft.postOpenPreset || 'off') === p.id
                  ? 'bg-rose-500 text-white'
                  : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {draft.postOpenPreset === 'custom' && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="number"
              min="1"
              max="3650"
              value={draft.postOpenValue ?? 24}
              onChange={(e) =>
                updateDraft({ postOpenValue: Math.max(1, Number(e.target.value) || 1) }, { step: stepNumber })
              }
              className="w-24 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-1.5 text-xs"
            />
            <select
              value={draft.postOpenUnit || 'hours'}
              onChange={(e) => updateDraft({ postOpenUnit: e.target.value }, { step: stepNumber })}
              className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
            >
              <option value="minutes">Minutes after opened</option>
              <option value="hours">Hours after opened</option>
              <option value="days">Days after opened</option>
            </select>
          </div>
        )}
      </div>

      {/* Live Timeline Readout */}
      <div
        className={`rounded-xl border px-3 py-2.5 text-[11px] leading-relaxed ${
          summary.invalidCloseBeforeOpen
            ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
            : 'border-amber-400/30 bg-amber-400/10 text-slate-700 dark:text-slate-200'
        }`}
      >
        {summary.invalidCloseBeforeOpen ? (
          <span>Close Date &amp; Time must be after Opening Date &amp; Time.</span>
        ) : (
          <div className="space-y-0.5">
            <p>
              <strong>Opens:</strong>{' '}
              {draft.scheduledAt
                ? summary.openAt.toLocaleString()
                : `Immediately upon publish (~${summary.openAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })})`}
            </p>
            <p>
              <strong>Closes:</strong>{' '}
              {summary.expiresAt
                ? `${summary.expiresAt.toLocaleString()}${
                    summary.durationMinutes ? ` (${formatReadableDuration(summary.durationMinutes)} from open)` : ''
                  }`
                : 'Remains open indefinitely'}
            </p>
            {summary.expireAfterOpenMinutes && (
              <p className="text-rose-500 dark:text-rose-300 font-medium">
                After First Open: Auto-expires &amp; deletes data {formatReadableDuration(summary.expireAfterOpenMinutes)} after the recipient opens it.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
