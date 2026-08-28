import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ExternalLink } from 'lucide-react';
import { HeatmapMonthResponse, HeatmapDay } from '../../types';
import { formatRupees, formatPercent, formatDate } from '../../utils/formatters';
import { getHeatmapColorClass } from '../../utils/colorScale';
import { MonthSummary } from './MonthSummary';
import { HeatmapLegend } from './HeatmapLegend';

interface CalendarHeatmapProps {
  data: HeatmapMonthResponse;
  currentYear: number;
  currentMonth: number;
  onMonthChange: (year: number, month: number) => void;
  onSelectDay: (dateStr: string) => void;
}

export const CalendarHeatmap: React.FC<CalendarHeatmapProps> = ({
  data,
  currentYear,
  currentMonth,
  onMonthChange,
  onSelectDay,
}) => {
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      onMonthChange(currentYear - 1, 12);
    } else {
      onMonthChange(currentYear, currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      onMonthChange(currentYear + 1, 1);
    } else {
      onMonthChange(currentYear, currentMonth + 1);
    }
  };

  // Filter weekdays only (Mon=0, Tue=1, Wed=2, Thu=3, Fri=4)
  const tradingDays = data.days.filter((d) => d.weekday < 5);

  // Group days into calendar weeks
  const weeks: (HeatmapDay | null)[][] = [];
  let currentWeek: (HeatmapDay | null)[] = [];

  // Determine starting weekday offset for the 1st of the month
  const firstDay = data.days[0];
  const firstDayWeekday = firstDay ? Math.min(firstDay.weekday, 4) : 0;

  for (let i = 0; i < firstDayWeekday; i++) {
    currentWeek.push(null);
  }

  for (const day of tradingDays) {
    currentWeek.push(day);
    if (currentWeek.length === 5) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  if (currentWeek.length > 0) {
    while (currentWeek.length < 5) {
      currentWeek.push(null);
    }
    weeks.push(currentWeek);
  }

  return (
    <div className="space-y-4">
      {/* Month Navigation & Title */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-mono text-white">
              {data.month_name} {data.year}
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              Intraday Daily P&L Calendar Matrix ({data.strategy})
            </p>
          </div>
        </div>

        {/* Month Selector Controls */}
        <div className="flex items-center space-x-2 font-mono text-xs">
          <select
            value={currentYear}
            onChange={(e) => onMonthChange(parseInt(e.target.value), currentMonth)}
            className="bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
          >
            <option value={2024}>2024</option>
            <option value={2025}>2025</option>
            <option value={2026}>2026</option>
          </select>

          <div className="flex items-center space-x-1 bg-slate-900 border border-slate-700 rounded-lg p-0.5">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-semibold text-slate-200">{data.month_name.substring(0, 3)}</span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Month Summary Bar */}
      <MonthSummary summary={data.summary} monthName={data.month_name} year={data.year} />

      {/* Calendar Grid Matrix */}
      <div className="glass-panel rounded-xl p-4 sm:p-6 border border-slate-800 relative">
        {/* Day of Week Headers */}
        <div className="grid grid-cols-5 gap-2 sm:gap-3 mb-3">
          {weekdays.map((wd) => (
            <div key={wd} className="text-center py-1.5 text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider bg-slate-900/40 rounded border border-slate-800/40">
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Week Rows */}
        <div className="space-y-2 sm:space-y-3">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-cols-5 gap-2 sm:gap-3">
              {week.map((cell, cIdx) => {
                if (!cell) {
                  return (
                    <div
                      key={cIdx}
                      className="h-20 sm:h-24 rounded-lg bg-slate-950/20 border border-dashed border-slate-900/40 opacity-30"
                    />
                  );
                }

                const colorClass = getHeatmapColorClass(cell.color_bucket);
                const isLive = cell.data_provenance === 'LIVE_PAPER';
                const isBacktest = cell.data_provenance === 'BACKTESTED';

                return (
                  <div
                    key={cell.date}
                    onClick={() => cell.has_trade && onSelectDay(cell.date)}
                    onMouseEnter={() => setHoveredDay(cell)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className={`h-20 sm:h-24 rounded-xl border p-2 sm:p-2.5 flex flex-col justify-between transition-all duration-200 cursor-pointer relative group overflow-hidden ${colorClass} ${
                      isBacktest ? 'backtested-hatch' : ''
                    } ${isLive ? 'ring-1 ring-emerald-400/40' : ''}`}
                  >
                    {/* Top Row: Day Number & Provenance Badge */}
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold opacity-90">{cell.day}</span>
                      {isLive && (
                        <span className="flex items-center space-x-1 text-[9px] bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 px-1 py-0.2 rounded font-bold uppercase tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                          <span>LIVE</span>
                        </span>
                      )}
                      {!cell.is_trading_day && (
                        <span className="text-[9px] text-slate-500 font-mono">CLOSED</span>
                      )}
                    </div>

                    {/* Middle / Bottom Content: P&L or Holiday Reason */}
                    <div className="mt-1">
                      {cell.has_trade ? (
                        <div>
                          <div className="text-xs sm:text-sm font-mono font-extrabold tracking-tight">
                            {formatRupees(cell.net_pnl, true)}
                          </div>
                          <div className="text-[11px] font-mono opacity-85 font-medium">
                            {formatPercent(cell.net_pnl_pct)}
                          </div>
                        </div>
                      ) : cell.holiday_reason ? (
                        <div className="text-[10px] text-slate-400 line-clamp-2 leading-tight">
                          {cell.holiday_reason}
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-500 italic">No Trade</div>
                      )}
                    </div>

                    {/* Hover Inspect Indicator */}
                    {cell.has_trade && (
                      <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ExternalLink className="w-3.5 h-3.5 text-white/80" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="mt-6 pt-4 border-t border-slate-800">
          <HeatmapLegend />
        </div>
      </div>
    </div>
  );
};
