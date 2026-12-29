import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, Building2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { CourseCreditProgram, SemesterConfig, SubjectCategory, SubjectStatus } from '../../types';
import { DEPARTMENTS } from '../../services/options';
import { calculateCreditSummary } from '../../services/creditService';
import { useApp } from '../../services/AppContext';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { InputField } from '../ui/InputField';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const SUBJECT_CATEGORIES: SubjectCategory[] = [
  'Core',
  'Elective',
  'Lab',
  'Project',
  'Humanities',
  'Audit',
];

export function AdminCreditManager({
  creditProgram,
  student,
}: {
  creditProgram: CourseCreditProgram;
  student: string;
}) {
  const { call, addToast } = useApp();

  const [draft, setDraft] = useState<CourseCreditProgram>(() => structuredClone(creditProgram));
  const [error, setError] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [activeSemesterNum, setActiveSemesterNum] = useState<number>(
    creditProgram.semesters[0]?.semesterNumber ?? 1,
  );

  const [newSubCode, setNewSubCode] = useState('');
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubCredits, setNewSubCredits] = useState('4');
  const [newSubCategory, setNewSubCategory] = useState<SubjectCategory>('Core');
  const [newSubStatus, setNewSubStatus] = useState<SubjectStatus>('pending');

  useEffect(() => {
    setDraft(structuredClone(creditProgram));
  }, [creditProgram.id, creditProgram.updatedAt]);

  const previewSummary = useMemo(() => calculateCreditSummary(draft), [draft]);
  const activeSemester =
    draft.semesters.find((s) => s.semesterNumber === activeSemesterNum) ?? draft.semesters[0];

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = await call('program', { student, program: draft }, 'Course plan saved');
    if (!result) setError('Check the fields and try again.');
  };

  const handleSyncTotalToSum = () => {
    setDraft((prev) => ({
      ...prev,
      totalRequiredCredits: previewSummary.semesterRequirementSum,
    }));
    setError('');
    addToast(
      'Total synced',
      `Set Total Required Credits to ${previewSummary.semesterRequirementSum}. Save to persist.`,
      'info',
    );
  };

  const handleSemesterFieldChange = (
    semesterNumber: number,
    field: keyof Pick<SemesterConfig, 'label' | 'academicTerm' | 'requiredCredits'>,
    value: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) => {
        if (sem.semesterNumber !== semesterNumber) return sem;
        if (field === 'requiredCredits') {
          return { ...sem, requiredCredits: Math.max(0, Number(value) || 0) };
        }
        return { ...sem, [field]: value };
      }),
    }));
  };

  const handleAddSemester = () => {
    const nextNum = draft.semesters.reduce((m, s) => Math.max(m, s.semesterNumber), 0) + 1;
    const newSem: SemesterConfig = {
      semesterNumber: nextNum,
      label: `Semester ${nextNum}`,
      academicTerm: `Term ${nextNum}`,
      requiredCredits: 20,
      subjects: [],
    };
    setDraft((prev) => ({ ...prev, semesters: [...prev.semesters, newSem] }));
    setActiveSemesterNum(nextNum);
  };

  const handleRemoveSemester = (semesterNumber: number) => {
    if (draft.semesters.length <= 1) {
      setError('At least one semester must remain configured.');
      return;
    }
    setDraft((prev) => {
      const next = prev.semesters.filter((s) => s.semesterNumber !== semesterNumber);
      if (activeSemesterNum === semesterNumber && next[0]) {
        setActiveSemesterNum(next[0].semesterNumber);
      }
      return { ...prev, semesters: next };
    });
  };

  const handleAddSubject = () => {
    if (!activeSemester) return;
    setError('');
    const code = newSubCode.trim().toUpperCase();
    const title = newSubTitle.trim();
    const credits = Math.max(0, Number(newSubCredits) || 0);

    if (!code || !title) {
      setError('Enter both a subject code and title.');
      return;
    }
    if (credits <= 0) {
      setError('Subject credits must be greater than zero.');
      return;
    }
    if (
      newSubStatus === 'completed' &&
      draft.totalRequiredCredits > 0 &&
      previewSummary.rawEarnedCredits + credits > draft.totalRequiredCredits
    ) {
      setError(
        `Adding ${credits} completed credits would exceed the required total (${draft.totalRequiredCredits}).`,
      );
      return;
    }

    setDraft((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) =>
        sem.semesterNumber === activeSemester.semesterNumber
          ? {
              ...sem,
              subjects: [
                ...sem.subjects,
                {
                  id: `sub-${Date.now()}`,
                  code,
                  title,
                  credits,
                  category: newSubCategory,
                  status: newSubStatus,
                  completedDate:
                    newSubStatus === 'completed' ? new Date().toISOString().split('T')[0] : undefined,
                },
              ],
            }
          : sem,
      ),
    }));
    setNewSubCode('');
    setNewSubTitle('');
    setNewSubCredits('4');
  };

  const handleRemoveSubject = (semesterNumber: number, subjectId: string) => {
    setDraft((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) =>
        sem.semesterNumber === semesterNumber
          ? { ...sem, subjects: sem.subjects.filter((s) => s.id !== subjectId) }
          : sem,
      ),
    }));
  };

  const handleQuickStatusToggle = (
    semesterNumber: number,
    subjectId: string,
    nextStatus: SubjectStatus,
  ) => {
    setError('');
    setDraft((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) =>
        sem.semesterNumber === semesterNumber
          ? {
              ...sem,
              subjects: sem.subjects.map((sub) =>
                sub.id === subjectId ? { ...sub, status: nextStatus } : sub,
              ),
            }
          : sem,
      ),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 card-shadow">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Total Required
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F1F3D] tabular-nums">
            {previewSummary.totalRequiredCredits} cr
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 card-shadow">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Semester Sum
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
            {previewSummary.semesterRequirementSum} cr
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 card-shadow">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Earned Credits
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0D9488] tabular-nums">
            {previewSummary.earnedCredits} cr
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 card-shadow">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Remaining / %
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A] tabular-nums">
            {previewSummary.remainingCredits} cr · {previewSummary.progressPercent}%
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {previewSummary.requirementMismatch !== 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Semester sum ({previewSummary.semesterRequirementSum}) differs from Total Required (
              {previewSummary.totalRequiredCredits}) by{' '}
              <strong>{Math.abs(previewSummary.requirementMismatch)}</strong> credits.
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={handleSyncTotalToSum}>
            Sync Total to {previewSummary.semesterRequirementSum}
          </Button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                Course Program Configuration
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">Save to update the selected credit plan.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmResetOpen(true)}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
              <Button type="submit" variant="primary" size="sm">
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <InputField
                label="Course Name"
                value={draft.courseName}
                onChange={(e) => setDraft((prev) => ({ ...prev, courseName: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-credit-dept" className="block text-sm font-medium text-[#0F172A]">
                Department<span className="text-red-500 ml-0.5">*</span>
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                <select
                  id="admin-credit-dept"
                  required
                  value={draft.department}
                  onChange={(e) => setDraft((prev) => ({ ...prev, department: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                >
                  <option value="">Select department</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <InputField
              label="Academic Year"
              value={draft.academicYear}
              onChange={(e) => setDraft((prev) => ({ ...prev, academicYear: e.target.value }))}
              required
            />

            <InputField
              label="Total Required Credits"
              type="number"
              min={0}
              max={400}
              value={draft.totalRequiredCredits}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  totalRequiredCredits: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              hint="Cannot be below earned credits."
              required
            />
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                Semester Credit Requirements
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Select a semester card to edit subjects below
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleAddSemester}>
              <Plus className="h-4 w-4" />
              Add Semester
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {draft.semesters.map((sem) => {
              const isSelected = activeSemester?.semesterNumber === sem.semesterNumber;
              return (
                <div
                  key={sem.semesterNumber}
                  onClick={() => setActiveSemesterNum(sem.semesterNumber)}
                  className={`rounded-2xl border p-4 space-y-3 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] shadow-xs'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#93C5FD]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                      S{sem.semesterNumber}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveSemester(sem.semesterNumber);
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      aria-label={`Remove ${sem.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={sem.label}
                      onChange={(e) =>
                        handleSemesterFieldChange(sem.semesterNumber, 'label', e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={sem.academicTerm}
                      onChange={(e) =>
                        handleSemesterFieldChange(sem.semesterNumber, 'academicTerm', e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-medium text-[#64748B]">Required cr</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={sem.requiredCredits}
                        onChange={(e) =>
                          handleSemesterFieldChange(
                            sem.semesterNumber,
                            'requiredCredits',
                            e.target.value,
                          )
                        }
                        className="w-18 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-right text-sm font-bold text-[#1D4ED8] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {activeSemester && (
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 card-shadow space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                  Subjects — {activeSemester.label} ({activeSemester.academicTerm})
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Update completion status to recalculate earned and remaining credits in the preview.
                  Save to apply changes.
                </p>
              </div>
              <Badge tone="navy">{activeSemester.subjects.length} Subjects</Badge>
            </div>

            {activeSemester.subjects.length > 0 && (
              <div className="space-y-2">
                {activeSemester.subjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#1D4ED8]">{sub.code}</span>
                        {sub.title}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {sub.category} · {sub.credits} credits
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={sub.status}
                        onChange={(e) =>
                          handleQuickStatusToggle(
                            activeSemester.semesterNumber,
                            sub.id,
                            e.target.value as SubjectStatus,
                          )
                        }
                        className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
                      >
                        <option value="completed">Completed</option>
                        <option value="in_progress">In Progress</option>
                        <option value="pending">Pending</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubject(activeSemester.semesterNumber, sub.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        aria-label={`Remove ${sub.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-2">
                <InputField
                  label="Code"
                  value={newSubCode}
                  onChange={(e) => setNewSubCode(e.target.value)}
                  placeholder="CS610"
                />
              </div>
              <div className="sm:col-span-4">
                <InputField
                  label="Subject Title"
                  value={newSubTitle}
                  onChange={(e) => setNewSubTitle(e.target.value)}
                  placeholder="e.g., Parallel Computing"
                />
              </div>
              <div className="sm:col-span-1">
                <InputField
                  label="Cr."
                  type="number"
                  min={1}
                  max={16}
                  value={newSubCredits}
                  onChange={(e) => setNewSubCredits(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-sm font-medium text-[#0F172A]">Category</label>
                <select
                  value={newSubCategory}
                  onChange={(e) => setNewSubCategory(e.target.value as SubjectCategory)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                >
                  {SUBJECT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-sm font-medium text-[#0F172A]">Status</label>
                <select
                  value={newSubStatus}
                  onChange={(e) => setNewSubStatus(e.target.value as SubjectStatus)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="sm:col-span-1">
                <Button
                  variant="secondary"
                  fullWidth
                  aria-label="Add subject"
                  onClick={handleAddSubject}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </section>
        )}
      </form>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          void call('program', { student, reset: true }, 'Course plan reset');
          setError('');
        }}
        title="Clear Course Credit Configuration?"
        description="This clears all configured course details, semester targets, subjects, and credit history."
        confirmLabel="Clear Configuration"
        tone="danger"
      />
    </div>
  );
}
