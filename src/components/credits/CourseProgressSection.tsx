import { AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import { CreditSummary } from '../../types';
import { Badge } from '../ui/Badge';

interface CourseProgressSectionProps {
  summary: CreditSummary;
}

const MILESTONES = [0, 25, 50, 75, 100];

export function CourseProgressSection({ summary }: CourseProgressSectionProps) {
  const {
    totalRequiredCredits,
    earnedCredits,
    remainingCredits,
    progressPercent,
    isUnconfigured,
    wasCapped,
    semesters,
  } = summary;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference - (Math.min(100, Math.max(0, progressPercent)) / 100) * circumference;

  const maxSemRequired = Math.max(
    1,
    ...semesters.map((s) => Math.max(s.requiredCredits, s.earnedCredits)),
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow flex flex-col justify-between gap-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">Course Completion</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Overall degree progress calculated dynamically
            </p>
          </div>
          <div className="h-9 w-9 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shrink-0">
            <TrendingUp className="h-4.5 w-4.5 text-[#1D4ED8]" />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6 py-1">
          <div className="relative h-32 w-32 sm:h-36 sm:w-36 shrink-0">
            <svg
              viewBox="0 0 140 140"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`Course progress ${progressPercent}%`}
            >
              <circle cx="70" cy="70" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="12" />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={progressPercent >= 100 && !isUnconfigured ? '#0D9488' : '#1D4ED8'}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold text-[#0F1F3D] tabular-nums">
                {progressPercent}%
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">Completed</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-3 text-center sm:text-left lg:text-center xl:text-left">
            {isUnconfigured ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Total course credits are not configured yet. Ask an Administrator to set degree credit
                  requirements.
                </span>
              </div>
            ) : (
              <>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  You have earned{' '}
                  <strong className="text-[#0F172A] tabular-nums">{earnedCredits}</strong> out of{' '}
                  <strong className="text-[#0F172A] tabular-nums">{totalRequiredCredits}</strong>{' '}
                  required credits, with{' '}
                  <strong className="text-[#1D4ED8] tabular-nums">{remainingCredits}</strong> remaining.
                </p>
                {progressPercent >= 100 ? (
                  <Badge tone="teal">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Degree Credit Target Achieved
                  </Badge>
                ) : (
                  <Badge tone="teal">On Track · Active Academic Progress</Badge>
                )}
              </>
            )}
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-[#F1F5F9]">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#0F172A]">Overall Progress</span>
            <span className="text-[#1D4ED8] tabular-nums">
              {earnedCredits} / {totalRequiredCredits} cr ({progressPercent}%)
            </span>
          </div>
          <div
            className="h-3 w-full rounded-full bg-[#E2E8F0] overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Course credit completion progress"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                progressPercent >= 100 && !isUnconfigured ? 'bg-[#0D9488]' : 'bg-[#1D4ED8]'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-medium text-[#64748B] tabular-nums">
            {MILESTONES.map((mark) => (
              <span
                key={mark}
                className={progressPercent >= mark && !isUnconfigured ? 'text-[#0F1F3D] font-bold' : ''}
              >
                {mark}%
              </span>
            ))}
          </div>
        </div>

        {wasCapped && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Raw completed credits ({summary.rawEarnedCredits}) exceed the total target (
              {totalRequiredCredits}). Earned credits are capped at the required total.
            </span>
          </div>
        )}
      </section>

      <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Semester Credit Progress Chart
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Earned vs. required credits across configured semesters
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0D9488]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#1D4ED8]" />
              Earned
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#93C5FD]" />
              Active
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F1F5F9] border border-[#CBD5E1]" />
              Required
            </span>
          </div>
        </div>

        {semesters.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-12 rounded-2xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] text-sm text-[#64748B]">
            No semester requirements configured yet.
          </div>
        ) : (
          <div className="table-scroll pb-2">
            <div className="min-w-[320px]">
              <div className="relative h-56 flex items-end justify-between gap-3 px-2 pt-6 border-b border-[#E2E8F0]">
                {[0.25, 0.5, 0.75, 1].map((fraction) => (
                  <div
                    key={fraction}
                    className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#E2E8F0]/80"
                    style={{ bottom: `${fraction * 100}%` }}
                  >
                    <span className="absolute -top-2.5 -left-0.5 bg-white pr-1 text-[10px] font-medium text-slate-400 tabular-nums">
                      {Math.round(maxSemRequired * fraction)}
                    </span>
                  </div>
                ))}

                {semesters.map((sem) => {
                  const reqHeight = Math.max(
                    sem.requiredCredits > 0 ? 6 : 0,
                    (sem.requiredCredits / maxSemRequired) * 100,
                  );
                  const earnedHeight =
                    sem.requiredCredits > 0
                      ? Math.min(100, (sem.earnedCredits / sem.requiredCredits) * 100)
                      : 0;
                  const inProgHeight =
                    sem.requiredCredits > 0
                      ? Math.min(100 - earnedHeight, (sem.inProgressCredits / sem.requiredCredits) * 100)
                      : 0;

                  return (
                    <div
                      key={sem.semesterNumber}
                      className="relative z-10 flex-1 h-full flex flex-col items-center justify-end group"
                    >
                      <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-1 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-lg bg-[#0F1F3D] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-lg">
                        {sem.label}: {sem.earnedCredits}/{sem.requiredCredits} cr
                      </div>

                      <div
                        className="w-full max-w-[42px] rounded-t-xl bg-[#F1F5F9] border border-b-0 border-[#CBD5E1] overflow-hidden flex flex-col justify-end transition-all duration-300"
                        style={{ height: `${Math.max(reqHeight, 4)}%` }}
                      >
                        {inProgHeight > 0 && (
                          <div
                            className="w-full bg-[#93C5FD] transition-all duration-500"
                            style={{ height: `${inProgHeight}%` }}
                          />
                        )}
                        <div
                          className={`w-full transition-all duration-500 ${
                            sem.status === 'completed' ? 'bg-[#0D9488]' : 'bg-[#1D4ED8]'
                          }`}
                          style={{ height: `${earnedHeight}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-start justify-between gap-3 px-2 pt-3">
                {semesters.map((sem) => (
                  <div key={sem.semesterNumber} className="flex-1 text-center">
                    <p className="text-xs font-bold text-[#0F172A]">S{sem.semesterNumber}</p>
                    <p className="text-[10px] font-medium text-[#64748B] tabular-nums">
                      {sem.earnedCredits}/{sem.requiredCredits}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
