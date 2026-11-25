import React from 'react';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badgeText,
  badgeColor = 'emerald',
  className = '',
}) {
  return (
    <div
      className={`rounded-lg border border-slate-800 bg-[#111827] p-4 transition-all hover:border-slate-700 shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{title}</span>
        {Icon && (
          <div className="flex h-7 w-7 items-center justify-center rounded bg-slate-800 text-slate-400">
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline justify-between">
        <div className="text-2xl font-bold tracking-tight text-white">{value}</div>
        {badgeText && (
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
              badgeColor === 'emerald'
                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                : badgeColor === 'rose'
                ? 'bg-rose-950/60 text-rose-300 border-rose-800/60'
                : 'bg-amber-950/60 text-amber-300 border-amber-800/60'
            }`}
          >
            {badgeText}
          </span>
        )}
      </div>

      {subtitle && (
        <div className="mt-1.5 text-[11px] text-slate-400">
          {subtitle}
        </div>
      )}
    </div>
  );
}
