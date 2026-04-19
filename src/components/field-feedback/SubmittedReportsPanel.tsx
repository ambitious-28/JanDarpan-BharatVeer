import { motion } from 'framer-motion';
import { ArrowUpDown, Camera, Clock3, MapPin, UserCircle2 } from 'lucide-react';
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

interface SubmittedReportsPanelProps {
  reports: CivicReport[];
}

const severityStyles: Record<Severity, string> = {
  High: 'bg-red-100 text-red-700 border-red-200',
  Medium: 'bg-amber-100 text-amber-700 border-amber-200',
  Low: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

const issueStyles: Record<IssueCategory, string> = {
  'Water Supply': 'bg-blue-100 text-blue-700',
  Electricity: 'bg-amber-100 text-amber-700',
  Unemployment: 'bg-indigo-100 text-indigo-700',
  'Road Infrastructure': 'bg-orange-100 text-orange-700',
  'Public Transport': 'bg-purple-100 text-purple-700',
  Healthcare: 'bg-rose-100 text-rose-700',
  Education: 'bg-emerald-100 text-emerald-700',
  'Women Safety': 'bg-pink-100 text-pink-700',
  'Garbage Collection': 'bg-slate-200 text-slate-700',
  Other: 'bg-gray-200 text-gray-700',
};

const sentimentStyles: Record<Sentiment, string> = {
  Negative: 'text-red-600',
  Neutral: 'text-amber-600',
  Positive: 'text-emerald-600',
};

const FEMALE_NAME_HINTS = [
  'aisha',
  'neha',
  'priya',
  'kavita',
  'meera',
  'anjali',
  'pooja',
  'ishita',
  'nazia',
  'ritu',
  'seema',
  'kiran',
  'nidhi',
  'komal',
  'firoza',
  'divya',
  'bhavna',
  'sakshi',
  'leena',
  'mansi',
  'saloni',
  'tasneem',
  'aditi',
];

const INDIAN_MALE_FACE_URLS = [
  'https://source.unsplash.com/160x160/?indian,man,portrait&sig=301',
  'https://source.unsplash.com/160x160/?indian,male,headshot&sig=302',
  'https://source.unsplash.com/160x160/?indian,professional,man&sig=303',
  'https://source.unsplash.com/160x160/?indian,young,man,face&sig=304',
  'https://source.unsplash.com/160x160/?indian,office,man,portrait&sig=305',
  'https://source.unsplash.com/160x160/?south-asian,man,portrait&sig=306',
  'https://source.unsplash.com/160x160/?delhi,man,portrait&sig=307',
  'https://source.unsplash.com/160x160/?indian,citizen,portrait,man&sig=308',
  'https://source.unsplash.com/160x160/?indian,smiling,man,headshot&sig=309',
  'https://source.unsplash.com/160x160/?india,man,face&sig=310',
];

const INDIAN_FEMALE_FACE_URLS = [
  'https://source.unsplash.com/160x160/?indian,woman,portrait&sig=401',
  'https://source.unsplash.com/160x160/?indian,female,headshot&sig=402',
  'https://source.unsplash.com/160x160/?indian,professional,woman&sig=403',
  'https://source.unsplash.com/160x160/?indian,young,woman,face&sig=404',
  'https://source.unsplash.com/160x160/?south-asian,woman,portrait&sig=405',
  'https://source.unsplash.com/160x160/?delhi,woman,portrait&sig=406',
  'https://source.unsplash.com/160x160/?indian,citizen,portrait,woman&sig=407',
  'https://source.unsplash.com/160x160/?indian,smiling,woman,headshot&sig=408',
  'https://source.unsplash.com/160x160/?india,woman,face&sig=409',
  'https://source.unsplash.com/160x160/?indian,woman,professional,portrait&sig=410',
];

function formatDateTime(isoDate: string) {
  const date = new Date(isoDate);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function urgencyScore(report: CivicReport) {
  const severityBase = report.severity === 'High' ? 72 : report.severity === 'Medium' ? 50 : 30;
  const sentimentBonus = report.sentiment === 'Negative' ? 18 : report.sentiment === 'Neutral' ? 8 : 0;
  const ageHours = (Date.now() - new Date(report.submittedAt).getTime()) / (1000 * 60 * 60);
  const recencyBonus = ageHours <= 6 ? 8 : ageHours <= 24 ? 4 : 0;
  return Math.min(100, severityBase + sentimentBonus + recencyBonus);
}

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function isLikelyFemaleName(name?: string) {
  if (!name) {
    return false;
  }
  const lowerName = name.toLowerCase();
  return FEMALE_NAME_HINTS.some((hint) => lowerName.includes(hint));
}

function fallbackAvatar(name?: string) {
  const safeName = encodeURIComponent(name || 'Citizen Reporter');
  return `https://ui-avatars.com/api/?name=${safeName}&background=E2E8F0&color=0F172A&bold=true&size=128`;
}

function reporterPhoto(name?: string, existingUrl?: string) {
  if (existingUrl && !existingUrl.includes('pravatar.cc')) {
    return existingUrl;
  }

  const displayName = name || 'Citizen Reporter';
  const seed = hashString(displayName);
  const pool = isLikelyFemaleName(displayName) ? INDIAN_FEMALE_FACE_URLS : INDIAN_MALE_FACE_URLS;
  return pool[seed % pool.length];
}

export const SubmittedReportsPanel = ({ reports }: SubmittedReportsPanelProps) => {
  const { t } = useLanguage();
  const sortedReports = [...reports].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="space-y-5"
    >
      <div>
        <h2 className="flex items-center gap-2 text-3xl font-bold text-[var(--gov-navy)]">
          <Camera className="h-8 w-8 text-[var(--gov-saffron)]" />
          {t('Submitted Reports')}
        </h2>
        <p className="mt-2 text-[var(--gov-muted)]">
          {t('Complete view of citizen submissions with reporter details and attached photo')}
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--gov-border)] bg-white/90 shadow-sm backdrop-blur">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] table-fixed">
            <colgroup>
              <col style={{ width: '25%' }} />
              <col style={{ width: '24%' }} />
              <col style={{ width: '26%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '14%' }} />
            </colgroup>

            <thead>
              <tr className="border-b border-[var(--gov-border)] bg-slate-50/80">
                <th className="px-6 py-4 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-600">
                  <span className="inline-flex items-center gap-2">
                    {t('Reporter')}
                    <ArrowUpDown className="h-4 w-4 text-[var(--gov-muted)]" />
                  </span>
                </th>
                <th className="px-6 py-4 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-600">
                  <span className="inline-flex items-center gap-2">
                    {t('Location & Time')}
                    <ArrowUpDown className="h-4 w-4 text-[var(--gov-muted)]" />
                  </span>
                </th>
                <th className="px-6 py-4 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-600">
                  {t('Issue Context')}
                </th>
                <th className="px-6 py-4 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-600">
                  {t('Severity')}
                </th>
                <th className="px-6 py-4 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-600">
                  {t('Urgency')}
                </th>
              </tr>
            </thead>

            <tbody>
              {sortedReports.map((report, index) => {
                const score = urgencyScore(report);
                const resolvedPhoto = reporterPhoto(report.reporterName, report.reporterPhotoUrl);

                return (
                  <motion.tr
                    key={report.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.01 }}
                    className="border-b border-[var(--gov-border)] align-top transition-colors last:border-b-0 hover:bg-[var(--gov-soft)]/35"
                  >
                    <td className="px-6 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-12 w-12 overflow-hidden rounded-full border border-slate-200 bg-[var(--gov-soft)]">
                          {resolvedPhoto ? (
                            <img
                              src={resolvedPhoto}
                              alt={
                                report.reporterName
                                  ? `${report.reporterName}, ${t('reporter photo')}`
                                  : t('Reporter photo')
                              }
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                event.currentTarget.src = fallbackAvatar(report.reporterName);
                              }}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <UserCircle2 className="h-7 w-7 text-[var(--gov-muted)]" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-[1.05rem] font-semibold text-[var(--gov-text)]">
                            {report.reporterName || t('Anonymous Reporter')}
                          </p>
                          <p className="truncate text-sm text-[var(--gov-muted)]">
                            @{(report.reporterName || 'anonymous').toLowerCase().replace(/\s+/g, '')}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1.5 text-sm text-[var(--gov-muted)]">
                        <p className="flex items-start gap-1.5 leading-snug">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gov-saffron)]" />
                          <span className="line-clamp-2">
                            {report.location}, {t(report.constituency)}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5 text-[15px]">
                          <Clock3 className="h-4 w-4 text-[var(--gov-saffron)]" />
                          {formatDateTime(report.submittedAt)}
                        </p>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-2 min-w-0">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${issueStyles[report.issueCategory]}`}>
                          {t(report.issueCategory)}
                        </span>
                        <p className="line-clamp-2 text-sm leading-relaxed text-[var(--gov-muted)]">
                          {t(report.description)}
                        </p>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1.5">
                        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${severityStyles[report.severity]}`}>
                          {t(report.severity)}
                        </span>
                        <p className={`text-xs font-semibold ${sentimentStyles[report.sentiment]}`}>
                          {t(report.sentiment)}
                        </p>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1.5">
                        <div className="h-2.5 rounded-full bg-slate-200/90">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${score}%` }}
                            transition={{ duration: 0.65, delay: index * 0.02 }}
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                          />
                        </div>
                        <p className="text-xs font-semibold text-[var(--gov-muted)]">
                          {score}% {t('priority')}
                        </p>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};
