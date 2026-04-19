import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  ImagePlus,
  MapPin,
  Upload,
  UserCircle2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

type IssueCategory =
  | 'Water Supply'
  | 'Electricity'
  | 'Unemployment'
  | 'Road Infrastructure'
  | 'Public Transport'
  | 'Healthcare'
  | 'Education'
  | 'Women Safety'
  | 'Garbage Collection'
  | 'Other';

type Severity = 'Low' | 'Medium' | 'High';
type Sentiment = 'Positive' | 'Neutral' | 'Negative';

type CivicReport = {
  id: string;
  reporterName?: string;
  reporterPhotoUrl?: string;
  state: string;
  constituency: string;
  location: string;
  issueCategory: IssueCategory;
  description: string;
  severity: Severity;
  sentiment: Sentiment;
  submittedAt: string;
};

type SubmissionForm = {
  name: string;
  state: string;
  constituency: string;
  area: string;
  issueCategory: IssueCategory;
  description: string;
  severity: Severity;
  photoName: string | null;
  photoPreview: string | null;
};

interface ReportFormPanelProps {
  onSubmit: (newReport: CivicReport) => void;
}

type FormStep = 0 | 1 | 2 | 3 | 4;

const ISSUE_OPTIONS: IssueCategory[] = [
  'Water Supply',
  'Electricity',
  'Unemployment',
  'Road Infrastructure',
  'Public Transport',
  'Healthcare',
  'Education',
  'Women Safety',
  'Garbage Collection',
  'Other',
];

const STATE_CONSTITUENCIES: Record<string, string[]> = {
  Delhi: [
    'Chandni Chowk',
    'New Delhi',
    'South Delhi',
    'East Delhi',
    'North East Delhi',
    'North West Delhi',
    'West Delhi',
    'South East Delhi',
    'Outer Delhi',
  ],
};

const STEP_META: Array<{
  id: FormStep;
  label: string;
  title: string;
  description: string;
  icon: ReactNode;
}> = [
  {
    id: 0,
    label: 'Reporter',
    title: 'Reporter Details',
    description: 'Start with your basic information so the team can validate the submission context.',
    icon: <UserCircle2 className="h-4 w-4" />,
  },
  {
    id: 1,
    label: 'Location',
    title: 'Issue Location',
    description: 'Pin the exact constituency and local area where this issue is active.',
    icon: <MapPin className="h-4 w-4" />,
  },
  {
    id: 2,
    label: 'Issue',
    title: 'Issue Intelligence Input',
    description: 'Capture category, severity, and a clear field description for analysis quality.',
    icon: <AlertCircle className="h-4 w-4" />,
  },
  {
    id: 3,
    label: 'Evidence',
    title: 'Supporting Evidence',
    description: 'Optional image evidence helps improve triage confidence and response speed.',
    icon: <ImagePlus className="h-4 w-4" />,
  },
  {
    id: 4,
    label: 'Review',
    title: 'Review and Submit',
    description: 'Confirm details before final submission to the command center pipeline.',
    icon: <FileText className="h-4 w-4" />,
  },
];

const defaultForm: SubmissionForm = {
  name: '',
  state: 'Delhi',
  constituency: 'Chandni Chowk',
  area: '',
  issueCategory: 'Water Supply',
  description: '',
  severity: 'Medium',
  photoName: null,
  photoPreview: null,
};

export const ReportFormPanel = ({ onSubmit }: ReportFormPanelProps) => {
  const { t } = useLanguage();
  const [form, setForm] = useState<SubmissionForm>(defaultForm);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [currentStep, setCurrentStep] = useState<FormStep>(0);

  const progress = useMemo(() => ((currentStep + 1) / STEP_META.length) * 100, [currentStep]);

  const validateStep = (step: FormStep) => {
    const nextErrors: Record<string, string> = { ...errors };

    if (step === 0) {
      if (!form.name.trim()) {
        nextErrors.name = 'Name is required';
      } else {
        delete nextErrors.name;
      }
    }

    if (step === 1) {
      if (!form.area.trim()) {
        nextErrors.area = 'Area or ward is required';
      } else {
        delete nextErrors.area;
      }
    }

    if (step === 2) {
      const description = form.description.trim();
      if (!description) {
        nextErrors.description = 'Description is required';
      } else if (description.length < 10) {
        nextErrors.description = 'Description must be at least 10 characters';
      } else {
        delete nextErrors.description;
      }
    }

    setErrors(nextErrors);

    if (step === 0) return !nextErrors.name;
    if (step === 1) return !nextErrors.area;
    if (step === 2) return !nextErrors.description;
    return true;
  };

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};

    if (!form.name.trim()) {
      nextErrors.name = 'Name is required';
    }
    if (!form.area.trim()) {
      nextErrors.area = 'Area or ward is required';
    }

    const description = form.description.trim();
    if (!description) {
      nextErrors.description = 'Description is required';
    } else if (description.length < 10) {
      nextErrors.description = 'Description must be at least 10 characters';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    if (currentStep <= 2 && !validateStep(currentStep)) {
      return;
    }

    setCurrentStep((prev) => (prev < 4 ? ((prev + 1) as FormStep) : prev));
  };

  const goBack = () => {
    setCurrentStep((prev) => (prev > 0 ? ((prev - 1) as FormStep) : prev));
  };

  const resetForm = () => {
    setForm(defaultForm);
    setErrors({});
    setCurrentStep(0);
  };

  const handleSubmit = () => {
    if (!validateForm()) {
      setCurrentStep(0);
      if (!form.name.trim()) {
        setCurrentStep(0);
      } else if (!form.area.trim()) {
        setCurrentStep(1);
      } else {
        setCurrentStep(2);
      }
      return;
    }

    const newReport: CivicReport = {
      id: `r-${Date.now()}`,
      reporterName: form.name.trim(),
      reporterPhotoUrl: form.photoPreview ?? undefined,
      state: form.state,
      constituency: form.constituency,
      location: form.area,
      issueCategory: form.issueCategory,
      description: form.description,
      severity: form.severity,
      sentiment: form.severity === 'High' ? 'Negative' : 'Neutral',
      submittedAt: new Date().toISOString(),
    };

    onSubmit(newReport);
    setSubmitted(true);

    setTimeout(() => {
      resetForm();
      setSubmitted(false);
    }, 3000);
  };

  const activeStepMeta = STEP_META[currentStep];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="relative min-h-full space-y-6 rounded-2xl p-6"
      style={{
        background: `
          radial-gradient(circle at 20% 40%, #fb923c 0%, transparent 40%),
          radial-gradient(circle at 50% 60%, #86efac 0%, transparent 45%),
          radial-gradient(circle at 80% 40%, #67e8f9 0%, transparent 40%),
          #f8fafc
        `,
        backdropFilter: 'blur(80px)',
      }}
    >
      <div>
        <h2 className="flex items-center gap-2 text-3xl font-bold text-[var(--gov-navy)]">
          <FileText className="h-8 w-8 text-[var(--gov-saffron)]" />
          {t('Report a Public Issue')}
        </h2>
        <p className="mt-2 text-[var(--gov-muted)]">
          {t('Structured multi-step intake for faster and cleaner civic signal capture.')}
        </p>
      </div>

      {submitted ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center"
        >
          <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
          <h3 className="mt-4 text-2xl font-bold text-emerald-800">{t('Report Submitted')}</h3>
          <p className="mt-2 text-emerald-700">
            {t('Your issue has been sent to the command center for review and action routing.')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              resetForm();
            }}
            className="mt-6 rounded-lg bg-emerald-600 px-6 py-2 font-semibold text-white transition hover:bg-emerald-700"
          >
            {t('Submit Another Report')}
          </button>
        </motion.div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--gov-border)] bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--gov-navy)]">
                {t('Step')} {currentStep + 1} {t('of')} {STEP_META.length}: {t(activeStepMeta.label)}
              </p>
              <p className="text-xs text-[var(--gov-muted)]">
                {t('Progress')} {Math.round(progress)}%
              </p>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--gov-navy)] to-[var(--gov-saffron)] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {STEP_META.map((step, index) => {
                const isActive = index === currentStep;
                const isComplete = index < currentStep;

                return (
                  <div
                    key={step.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      isActive
                        ? 'border-[var(--gov-navy)] bg-[var(--gov-navy)]/8 text-[var(--gov-navy)]'
                        : isComplete
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    {step.icon}
                    <span>{t(step.label)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <motion.section
            key={currentStep}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl border border-[var(--gov-border)] bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.06)]"
          >
            <h3 className="text-xl font-semibold text-[var(--gov-navy)]">{t(activeStepMeta.title)}</h3>
            <p className="mt-1 text-sm text-[var(--gov-muted)]">{t(activeStepMeta.description)}</p>

            {currentStep === 0 && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold text-[var(--gov-text)]">{t('Full Name *')}</span>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={t('Enter your full name')}
                    className={`w-full rounded-xl border px-4 py-3 text-sm transition ${
                      errors.name ? 'border-red-500 bg-red-50' : 'border-[var(--gov-border)] bg-white'
                    }`}
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{t(errors.name)}</p>}
                </label>

                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800 sm:col-span-2">
                  {t('Reporter identity helps your ground team verify issue ownership and avoid duplicate escalations.')}
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="mb-2 block text-sm font-semibold text-[var(--gov-text)]">{t('State')}</span>
                    <select
                      value={form.state}
                      onChange={(e) => {
                        const nextState = e.target.value;
                        const nextConstituency = STATE_CONSTITUENCIES[nextState]?.[0] ?? '';
                        setForm({ ...form, state: nextState, constituency: nextConstituency });
                      }}
                      className="w-full rounded-xl border border-[var(--gov-border)] bg-white px-4 py-3 text-sm"
                    >
                      {Object.keys(STATE_CONSTITUENCIES).map((state) => (
                        <option key={state} value={state}>
                          {t(state)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-semibold text-[var(--gov-text)]">{t('Constituency')}</span>
                    <select
                      value={form.constituency}
                      onChange={(e) => setForm({ ...form, constituency: e.target.value })}
                      className="w-full rounded-xl border border-[var(--gov-border)] bg-white px-4 py-3 text-sm"
                    >
                      {(STATE_CONSTITUENCIES[form.state] ?? []).map((constituency) => (
                        <option key={constituency} value={constituency}>
                          {t(constituency)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label>
                  <span className="mb-2 block text-sm font-semibold text-[var(--gov-text)]">{t('Local Area or Ward *')}</span>
                  <input
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    placeholder={t('Example: Market Ward 5, Aliganj Lane')}
                    className={`w-full rounded-xl border px-4 py-3 text-sm transition ${
                      errors.area ? 'border-red-500 bg-red-50' : 'border-[var(--gov-border)] bg-white'
                    }`}
                  />
                  {errors.area && <p className="mt-1 text-xs text-red-600">{t(errors.area)}</p>}
                </label>
              </div>
            )}

            {currentStep === 2 && (
              <div className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="mb-2 block text-sm font-semibold text-[var(--gov-text)]">{t('Issue Category *')}</span>
                    <select
                      value={form.issueCategory}
                      onChange={(e) => setForm({ ...form, issueCategory: e.target.value as IssueCategory })}
                      className="w-full rounded-xl border border-[var(--gov-border)] bg-white px-4 py-3 text-sm"
                    >
                      {ISSUE_OPTIONS.map((issue) => (
                        <option key={issue} value={issue}>
                          {t(issue)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-semibold text-[var(--gov-text)]">{t('Severity Level *')}</span>
                    <select
                      value={form.severity}
                      onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}
                      className="w-full rounded-xl border border-[var(--gov-border)] bg-white px-4 py-3 text-sm"
                    >
                      <option value="Low">{t('Low')}</option>
                      <option value="Medium">{t('Medium')}</option>
                      <option value="High">{t('High')}</option>
                    </select>
                  </label>
                </div>

                <label>
                  <span className="mb-2 block text-sm font-semibold text-[var(--gov-text)]">{t('Detailed Description *')}</span>
                  <textarea
                    rows={5}
                    maxLength={500}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder={t('Describe when the issue started, who is affected, and any immediate risks...')}
                    className={`w-full rounded-xl border px-4 py-3 text-sm transition ${
                      errors.description ? 'border-red-500 bg-red-50' : 'border-[var(--gov-border)] bg-white'
                    }`}
                  />
                  <div className="mt-1 flex items-center justify-between">
                    {errors.description && <p className="text-xs text-red-600">{t(errors.description)}</p>}
                    <p className="text-xs text-[var(--gov-muted)]">
                      {form.description.length} / 500 {t('characters')}
                    </p>
                  </div>
                </label>
              </div>
            )}

            {currentStep === 3 && (
              <div className="mt-5 space-y-4">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[var(--gov-border)] bg-[var(--gov-soft)]/35 px-4 py-6 transition hover:border-[var(--gov-navy)] hover:bg-[var(--gov-soft)]/55">
                  <Upload className="h-5 w-5 text-[var(--gov-muted)]" />
                  <div>
                    <p className="font-semibold text-[var(--gov-text)]">{t('Upload image evidence (optional)')}</p>
                    <p className="text-xs text-[var(--gov-muted)]">{t('PNG, JPG, GIF up to 10MB')}</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) {
                        setForm({ ...form, photoName: null, photoPreview: null });
                        return;
                      }

                      const reader = new FileReader();
                      reader.onload = () => {
                        setForm({
                          ...form,
                          photoName: file.name,
                          photoPreview: typeof reader.result === 'string' ? reader.result : null,
                        });
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>

                {form.photoName && (
                  <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2">
                    <span className="text-sm font-semibold text-emerald-700">
                      {t('Attached')}: {form.photoName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, photoName: null, photoPreview: null })}
                      className="text-emerald-700 transition hover:text-emerald-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {form.photoPreview && (
                  <div className="overflow-hidden rounded-xl border border-emerald-200">
                    <img src={form.photoPreview} alt={t('Reporter evidence')} className="h-48 w-full object-cover" />
                  </div>
                )}
              </div>
            )}

            {currentStep === 4 && (
              <div className="mt-5 space-y-3">
                <SummaryRow label={t('Reporter')} value={form.name || '-'} />
                <SummaryRow label={t('State')} value={t(form.state)} />
                <SummaryRow label={t('Constituency')} value={t(form.constituency)} />
                <SummaryRow label={t('Area or Ward')} value={form.area || '-'} />
                <SummaryRow label={t('Issue Category')} value={t(form.issueCategory)} />
                <SummaryRow label={t('Severity')} value={t(form.severity)} />
                <SummaryRow label={t('Description')} value={form.description ? t(form.description) : '-'} multiline />
                <SummaryRow label={t('Evidence')} value={form.photoName ?? t('No file attached')} />
              </div>
            )}
          </motion.section>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--gov-border)] bg-white p-4">
            <button
              type="button"
              onClick={goBack}
              disabled={currentStep === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--gov-border)] px-4 py-2 text-sm font-semibold text-[var(--gov-text)] transition enabled:hover:bg-[var(--gov-soft)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" />
              {t('Back')}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[var(--gov-border)] px-4 py-2 text-sm font-semibold text-[var(--gov-text)] transition hover:bg-[var(--gov-soft)]"
              >
                {t('Reset')}
              </button>

              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--gov-navy)] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#123d72]"
                >
                  {t('Continue')}
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="rounded-xl bg-gradient-to-r from-[var(--gov-navy)] to-[#0f2a4a] px-5 py-2 text-sm font-semibold text-white transition hover:shadow-lg"
                >
                  {t('Submit Issue Report')}
                </button>
              )}
            </div>
          </div>

        </div>
      )}
    </motion.div>
  );
};

const SummaryRow = ({ label, value, multiline = false }: { label: string; value: string; multiline?: boolean }) => (
  <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className={`mt-1 text-sm text-slate-800 ${multiline ? 'whitespace-pre-wrap leading-relaxed' : ''}`}>{value}</p>
  </div>
);
