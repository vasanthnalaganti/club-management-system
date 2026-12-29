import { Award, BookOpenCheck, Clock3, AlertCircle, CheckCircle2 } from 'lucide-react';
import { CreditSummary } from '../../types';
import { Badge } from '../ui/Badge';

interface CreditSummaryCardsProps {
  summary: CreditSummary;
}

export function CreditSummaryCards({ summary }: CreditSummaryCardsProps) {
  const {
    totalRequiredCredits,
    earnedCredits,
    remainingCredits,
    progressPercent,
    isUnconfigured,
    wasCapped,
    totalCompletedSubjects,
    totalPendingSubjects,
    totalInProgressSubjects,
  } = summary;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {/* Total Course Credits */}
      <article className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow hover:card-shadow-hover transition-all">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Total Course Credits
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#0F1F3D] tabular-nums">
                {totalRequiredCredits}
              </span>
              <span className="text-sm font-semibold text-[#64748B]">credits</span>
            </div>
          </div>
          <div className="h-11 w-11 rounded-xl bg-[#0F1F3D]/8 border border-[#0F1F3D]/12 flex items-center justify-center shrink-0">
            <BookOpenCheck className="h-5.5 w-5.5 text-[#0F1F3D]" />
          </div>
        </div>
        <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>Required for degree completion</span>
          {isUnconfigured ? (
            <Badge tone="warning">Not Set</Badge>
          ) : (
            <Badge tone="navy">{summary.semesters.length} Semesters</Badge>
          )}
        </div>
      </article>

      {/* Credits Earned */}
      <article className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow hover:card-shadow-hover transition-all">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Credits Earned
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#0D9488] tabular-nums">
                {earnedCredits}
              </span>
              <span className="text-sm font-semibold text-[#64748B]">credits</span>
            </div>
          </div>
          <div className="h-11 w-11 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center shrink-0">
            <Award className="h-5.5 w-5.5 text-[#0D9488]" />
          </div>
        </div>
        <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>{totalCompletedSubjects} subjects completed</span>
          {wasCapped ? (
            <Badge tone="warning">
              <AlertCircle className="h-3 w-3" />
              Capped
            </Badge>
          ) : (
            <Badge tone="teal">{progressPercent}% Done</Badge>
          )}
        </div>
      </article>

      {/* Remaining Credits */}
      <article className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow hover:card-shadow-hover transition-all">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Remaining Credits
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#1D4ED8] tabular-nums">
                {remainingCredits}
              </span>
              <span className="text-sm font-semibold text-[#64748B]">credits</span>
            </div>
          </div>
          <div className="h-11 w-11 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shrink-0">
            {remainingCredits === 0 && !isUnconfigured ? (
              <CheckCircle2 className="h-5.5 w-5.5 text-[#0D9488]" />
            ) : (
              <Clock3 className="h-5.5 w-5.5 text-[#1D4ED8]" />
            )}
          </div>
        </div>
        <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>
            {totalPendingSubjects} pending
            {totalInProgressSubjects > 0 ? ` · ${totalInProgressSubjects} active` : ''}
          </span>
          {remainingCredits === 0 && !isUnconfigured ? (
            <Badge tone="teal">Complete</Badge>
          ) : (
            <Badge tone="primary">Auto-calculated</Badge>
          )}
        </div>
      </article>
    </div>
  );
}
