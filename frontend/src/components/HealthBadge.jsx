import React from 'react';
import { CheckCircle2, AlertTriangle, AlertOctagon, Info } from 'lucide-react';

export default function HealthBadge({ status, size = 'md' }) {
  const norm = (status || '').toUpperCase();

  let bg = 'bg-slate-800 text-slate-300 border-slate-700';
  let icon = <Info className="w-3 h-3 mr-1" />;

  if (norm === 'HEALTHY' || norm === 'NORMAL' || norm === 'RESOLVED') {
    bg = 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60';
    icon = <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-400" />;
  } else if (norm === 'WARNING' || norm === 'LOW' || norm === 'INVESTIGATING') {
    bg = 'bg-amber-950/70 text-amber-300 border-amber-800/60';
    icon = <AlertTriangle className="w-3 h-3 mr-1 text-amber-400" />;
  } else if (norm === 'MEDIUM') {
    bg = 'bg-orange-950/70 text-orange-300 border-orange-800/60';
    icon = <AlertTriangle className="w-3 h-3 mr-1 text-orange-400" />;
  } else if (norm === 'ANOMALOUS' || norm === 'HIGH' || norm === 'ACTIVE') {
    bg = 'bg-rose-950/70 text-rose-300 border-rose-800/70';
    icon = <AlertOctagon className="w-3 h-3 mr-1 text-rose-400" />;
  } else if (norm === 'CRITICAL') {
    bg = 'bg-red-950/80 text-red-200 border-red-700';
    icon = <AlertOctagon className="w-3 h-3 mr-1 text-red-400" />;
  }

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs font-medium';

  return (
    <span className={`inline-flex items-center rounded border ${sizeClasses} ${bg}`}>
      {icon}
      <span>{status}</span>
    </span>
  );
}
