export function getHeatmapColorClass(bucket: string): string {
  switch (bucket) {
    case 'deep_gain':
      return 'bg-emerald-500/90 text-white border-emerald-400 hover:bg-emerald-400 hover:shadow-emerald-500/30';
    case 'small_gain':
      return 'bg-emerald-700/60 text-emerald-100 border-emerald-600/50 hover:bg-emerald-600/70 hover:shadow-emerald-500/20';
    case 'flat':
      return 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700/80';
    case 'small_loss':
      return 'bg-rose-700/60 text-rose-100 border-rose-600/50 hover:bg-rose-600/70 hover:shadow-rose-500/20';
    case 'deep_loss':
      return 'bg-red-600/90 text-white border-red-500 hover:bg-red-500 hover:shadow-red-500/40 animate-pulse-subtle';
    case 'non_trading':
      return 'bg-slate-900/40 text-slate-600 border-slate-800/50 cursor-not-allowed opacity-50';
    case 'no_data':
    default:
      return 'bg-slate-900/60 text-slate-500 border-slate-800/60 cursor-default';
  }
}

export function getPnLTextColor(val: number): string {
  if (val > 0) return 'text-emerald-400';
  if (val < 0) return 'text-rose-400';
  return 'text-slate-400';
}
