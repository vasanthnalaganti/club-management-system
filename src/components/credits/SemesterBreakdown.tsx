import { useState } from 'react';
import { BookOpen, CheckCircle2, ChevronDown, ChevronUp, Clock, Loader2 } from 'lucide-react';
import { CourseSubject, CreditSummary, SemesterSummary } from '../../types';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';

interface SemesterBreakdownProps {
  summary: CreditSummary;
}

type StatusFilter = 'all' | 'completed' | 'in_progress' | 'pending';

function getSemesterBadge(status: SemesterSummary['status']) {
  switch (status) {
    case 'completed':
      return <Badge tone="teal">Completed</Badge>;
    case 'in_progress':
      return <Badge tone="primary">In Progress</Badge>;
    case 'unconfigured':
      return <Badge tone="warning">Unconfigured</Badge>;
    default:
      return <Badge tone="neutral">Pending</Badge>;
  }
}

function SubjectRow({ subject }: { subject: CourseSubject }) {
  const isCompleted = subject.status === 'completed';
  const isInProgress = subject.status === 'in_progress';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 rounded-xl bg-white border border-[#E2E8F0]">
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`mt-0.5 h-6 w-6 rounded-full flex items-center justify-center shrink-0 ${
            isCompleted
              ? 'bg-[#F0FDFA] text-[#0D9488]'
              : isInProgress
                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'bg-[#F1F5F9] text-[#64748B]'
          }`}
        >
          {isCompleted ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : isInProgress ? (
            <Loader2 className="h-3.5 w-3.5" />
          ) : (
            <Clock className="h-3.5 w-3.5" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#1D4ED8] font-mono">{subject.code}</span>
            <p className="text-sm font-semibold text-[#0F172A] truncate">{subject.title}</p>
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">
            {subject.category}
            {subject.grade ? ` · Grade ${subject.grade}` : ''}
            {subject.completedDate ? ` · Completed ${subject.completedDate}` : ''}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 pl-9 sm:pl-0 shrink-0">
        <span className="px-2.5 py-1 rounded-lg bg-[#F4F6FA] border border-[#E2E8F0] text-xs font-bold text-[#0F172A] tabular-nums">
          {subject.credits} cr
        </span>
        {isCompleted ? (
          <Badge tone="teal">Completed</Badge>
        ) : isInProgress ? (
          <Badge tone="primary">In Progress</Badge>
        ) : (
          <Badge tone="neutral">Pending</Badge>
        )}
      </div>
    </div>
  );
}

export function SemesterBreakdown({ summary }: SemesterBreakdownProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedSemesters, setExpandedSemesters] = useState<number[]>(() => {
    const active = summary.semesters.find((s) => s.status === 'in_progress');
    return active
      ? [active.semesterNumber]
      : summary.semesters[0]
        ? [summary.semesters[0].semesterNumber]
        : [];
  });

  const toggleSemester = (num: number) => {
    setExpandedSemesters((prev) =>
      prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num],
    );
  };

  const filteredSemesters = summary.semesters.filter((sem) => {
    if (statusFilter === 'all') return true;
    return sem.status === statusFilter;
  });

  const expandAll = () => setExpandedSemesters(filteredSemesters.map((s) => s.semesterNumber));
  const collapseAll = () => setExpandedSemesters([]);

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">
            Semester-Wise Credit Breakdown
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Select any semester to inspect completed and pending subjects
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'completed', 'in_progress', 'pending'] as StatusFilter[]).map((key) => {
              const label =
                key === 'all'
                  ? 'All'
                  : key === 'in_progress'
                    ? 'In Progress'
                    : key.charAt(0).toUpperCase() + key.slice(1);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    statusFilter === key
                      ? 'bg-[#0F1F3D] text-white border-[#0F1F3D]'
                      : 'bg-[#F4F6FA] text-[#64748B] border-transparent hover:text-[#0F1F3D]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {filteredSemesters.length > 0 && (
            <button
              type="button"
              onClick={expandedSemesters.length === filteredSemesters.length ? collapseAll : expandAll}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline px-2 py-1 cursor-pointer"
            >
              {expandedSemesters.length === filteredSemesters.length ? 'Collapse All' : 'Expand All'}
            </button>
          )}
        </div>
      </div>

      {filteredSemesters.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No semesters match this filter"
          description="Switch the status filter or ask an Administrator to configure semester credit targets."
        />
      ) : (
        <div className="space-y-3">
          {filteredSemesters.map((sem) => {
            const isOpen = expandedSemesters.includes(sem.semesterNumber);
            const allSubjects = [...sem.completedSubjects, ...sem.pendingSubjects];

            return (
              <div
                key={sem.semesterNumber}
                className="rounded-2xl border border-[#E2E8F0] overflow-hidden transition-colors hover:border-[#CBD5E1]"
              >
                <button
                  type="button"
                  onClick={() => toggleSemester(sem.semesterNumber)}
                  aria-expanded={isOpen}
                  className="w-full text-left px-5 py-4 bg-[#F8FAFC] hover:bg-[#F1F5F9]/80 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`h-10 w-10 rounded-xl font-display font-extrabold text-sm flex items-center justify-center shrink-0 ${
                        sem.status === 'completed'
                          ? 'bg-[#0D9488] text-white'
                          : sem.status === 'in_progress'
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-[#0F1F3D]/8 text-[#0F1F3D]'
                      }`}
                    >
                      S{sem.semesterNumber}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm sm:text-base font-bold text-[#0F172A]">{sem.label}</h4>
                        {getSemesterBadge(sem.status)}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {sem.academicTerm} · {sem.completedSubjects.length} completed ·{' '}
                        {sem.pendingSubjects.length} remaining
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                    <div className="grid grid-cols-3 gap-4 text-center sm:text-left">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Required
                        </p>
                        <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                          {sem.requiredCredits}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Earned
                        </p>
                        <p className="text-sm font-bold text-[#0D9488] tabular-nums">
                          {sem.earnedCredits}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Pending
                        </p>
                        <p className="text-sm font-bold text-[#1D4ED8] tabular-nums">
                          {sem.pendingCredits}
                        </p>
                      </div>
                    </div>

                    <div className="w-28 hidden sm:block">
                      <div className="flex justify-between text-[11px] font-semibold mb-1 tabular-nums">
                        <span className="text-[#64748B]">Progress</span>
                        <span className="text-[#0F1F3D]">{sem.progressPercent}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            sem.status === 'completed' ? 'bg-[#0D9488]' : 'bg-[#1D4ED8]'
                          }`}
                          style={{ width: `${sem.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <span className="p-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#64748B] shrink-0">
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 py-4 bg-[#F4F6FA] border-t border-[#E2E8F0] space-y-4">
                    {allSubjects.length === 0 ? (
                      <p className="text-sm text-[#64748B] py-3 text-center">
                        No subjects assigned to this semester yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#0F766E] px-1">
                            <span>Completed ({sem.completedSubjects.length})</span>
                            <span className="tabular-nums">{sem.earnedCredits} cr</span>
                          </div>
                          {sem.completedSubjects.length > 0 ? (
                            <div className="space-y-2">
                              {sem.completedSubjects.map((sub) => (
                                <SubjectRow key={sub.id} subject={sub} />
                              ))}
                            </div>
                          ) : (
                            <div className="p-4 rounded-xl bg-white/70 border border-dashed border-[#CBD5E1] text-xs text-[#64748B] text-center">
                              No completed subjects recorded yet.
                            </div>
                          )}
                        </div>

                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#64748B] px-1">
                            <span>Pending &amp; Active ({sem.pendingSubjects.length})</span>
                            <span className="tabular-nums">{sem.pendingCredits} cr remaining</span>
                          </div>
                          {sem.pendingSubjects.length > 0 ? (
                            <div className="space-y-2">
                              {sem.pendingSubjects.map((sub) => (
                                <SubjectRow key={sub.id} subject={sub} />
                              ))}
                            </div>
                          ) : (
                            <div className="p-4 rounded-xl bg-[#F0FDFA] border border-dashed border-[#99F6E4] text-xs text-[#0F766E] text-center">
                              All subjects in this semester are complete!
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
