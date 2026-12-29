import { useState } from 'react';
import { Award, History, Settings2, SlidersHorizontal } from 'lucide-react';
import { CreditHistoryEntry } from '../../types';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';

interface CreditHistorySectionProps {
  history: CreditHistoryEntry[];
}

export function CreditHistorySection({ history }: CreditHistorySectionProps) {
  const [filterType, setFilterType] = useState<'all' | 'credit_earned' | 'config'>('all');

  const visibleHistory = history.filter((item) => {
    if (filterType === 'all') return true;
    if (filterType === 'credit_earned') return item.type === 'credit_earned';
    return item.type !== 'credit_earned';
  });

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shrink-0">
            <History className="h-5 w-5 text-[#1D4ED8]" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">Credit History</h3>
            <p className="text-xs text-[#64748B]">
              Chronological record of completed credits and configuration updates
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All Activity' },
            { id: 'credit_earned', label: 'Credits Earned' },
            { id: 'config', label: 'Updates' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterType(opt.id as 'all' | 'credit_earned' | 'config')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                filterType === opt.id
                  ? 'bg-[#0F1F3D] text-white border-[#0F1F3D]'
                  : 'bg-[#F4F6FA] text-[#64748B] border-transparent hover:text-[#0F1F3D]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {visibleHistory.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" />}
          title="No matching credit history"
          description="Try switching the filter to view all credit and requirement activity."
        />
      ) : (
        <div className="table-scroll">
          <table className="w-full min-w-[540px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <th className="py-3 pr-4">Activity</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 pl-4 text-right">Credits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-sm">
              {visibleHistory.slice(0, 12).map((entry) => {
                const isEarned = entry.type === 'credit_earned';
                const isConfig = entry.type === 'config_updated';

                return (
                  <tr key={entry.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isEarned
                              ? 'bg-[#F0FDFA] text-[#0D9488]'
                              : isConfig
                                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {isEarned ? (
                            <Award className="h-4 w-4" />
                          ) : isConfig ? (
                            <Settings2 className="h-4 w-4" />
                          ) : (
                            <SlidersHorizontal className="h-4 w-4" />
                          )}
                        </span>
                        <div>
                          <p className="font-semibold text-[#0F172A] flex flex-wrap items-center gap-1.5">
                            {entry.subjectCode && (
                              <span className="text-xs font-mono font-bold text-[#1D4ED8]">
                                {entry.subjectCode}
                              </span>
                            )}
                            {entry.title}
                          </p>
                          <p className="text-xs text-[#64748B] mt-0.5">{entry.subtitle}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#64748B] whitespace-nowrap tabular-nums">
                      {entry.date}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isEarned ? (
                        <Badge tone="teal">Earned</Badge>
                      ) : isConfig ? (
                        <Badge tone="primary">Config</Badge>
                      ) : (
                        <Badge tone="warning">Adjusted</Badge>
                      )}
                    </td>
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap font-bold tabular-nums">
                      {typeof entry.creditsDelta === 'number' && entry.creditsDelta !== 0 ? (
                        <span className={entry.creditsDelta > 0 ? 'text-[#0D9488]' : 'text-amber-700'}>
                          {entry.creditsDelta > 0 ? `+${entry.creditsDelta}` : entry.creditsDelta} cr
                        </span>
                      ) : (
                        <span className="text-[#64748B] font-medium">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
