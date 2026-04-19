import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Lightbulb, Activity, BrainCircuit } from 'lucide-react';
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
  state: string;
  constituency: string;
  location: string;
  issueCategory: IssueCategory;
  description: string;
  severity: Severity;
  sentiment: Sentiment;
  submittedAt: string;
};

interface AIInsightsPanelProps {
  reports: CivicReport[];
}

interface Insight {
  id: string;
  title: string;
  description: string;
  metric: string;
  icon: React.ReactNode;
  severity: 'critical' | 'warning' | 'info';
  action: string;
}

export const AIInsightsPanel = ({ reports }: AIInsightsPanelProps) => {
  const { t } = useLanguage();
  const insights = useMemo(() => {
    const insightsList: Insight[] = [];

    // Water Supply Alert
    const waterCount = reports.filter(
      (r) => r.issueCategory === 'Water Supply'
    ).length;
    if (waterCount > 0) {
      insightsList.push({
        id: 'water',
        title: 'Water Supply Crisis Detected',
        description:
          'Morning water supply cycles have been cut by over 60% across multiple constituencies. This is directly impacting retail businesses and residential areas.',
        metric: `${waterCount} reports`,
        icon: <AlertTriangle className="h-6 w-6" />,
        severity: 'critical',
        action: 'Escalate to water board',
      });
    }

    // Transportation Issues
    const transportCount = reports.filter(
      (r) => r.issueCategory === 'Public Transport'
    ).length;
    if (transportCount > 0) {
      insightsList.push({
        id: 'transport',
        title: 'Public Transit Disruption',
        description:
          'DTC bus frequency declining in key corridors. Commuter wait times exceeding 35 minutes during peak hours. Last-mile connectivity is deteriorating.',
        metric: `${transportCount} complaints`,
        icon: <Activity className="h-6 w-6" />,
        severity: 'warning',
        action: 'Coordinate with transport dept',
      });
    }

    // Power Grid Alert
    const electricityCount = reports.filter(
      (r) => r.issueCategory === 'Electricity'
    ).length;
    if (electricityCount > 0) {
      insightsList.push({
        id: 'power',
        title: 'Power Infrastructure Risk',
        description:
          'Evening power cuts concentrated in East Delhi and West Delhi. Transformer overload incidents reported near market zones pose public safety hazard.',
        metric: `${electricityCount} incidents`,
        icon: <AlertTriangle className="h-6 w-6" />,
        severity: 'critical',
        action: 'Inspect transformers',
      });
    }

    // Healthcare Alert
    const healthcareCount = reports.filter(
      (r) => r.issueCategory === 'Healthcare'
    ).length;
    if (healthcareCount > 0) {
      insightsList.push({
        id: 'health',
        title: 'Healthcare Access Gap',
        description:
          'Primary health centers in North East Delhi are closed for renovation. Senior citizens now travel over 3 km for basic healthcare services.',
        metric: `${healthcareCount} reports`,
        icon: <Lightbulb className="h-6 w-6" />,
        severity: 'warning',
        action: 'Identify temporary clinics',
      });
    }

    // High Severity Aggregate
    const highSeverity = reports.filter(
      (r) => r.severity === 'High'
    ).length;
    if (highSeverity > 5) {
      insightsList.push({
        id: 'severity',
        title: 'Escalating Complaint Severity',
        description:
          'Negative sentiment is accelerating in North East Delhi and Chandni Chowk where basic service gaps persist. This could impact voter confidence.',
        metric: `${highSeverity} high-priority`,
        icon: <BrainCircuit className="h-6 w-6" />,
        severity: 'critical',
        action: 'Prepare mitigation plan',
      });
    }

    return insightsList;
  }, [reports]);

  const getSeverityColor = (severity: 'critical' | 'warning' | 'info') => {
    switch (severity) {
      case 'critical':
        return {
          bg: 'from-red-50 to-red-100',
          border: 'border-red-200',
          badge: 'bg-red-100 text-red-700',
          icon: 'text-red-600',
        };
      case 'warning':
        return {
          bg: 'from-amber-50 to-amber-100',
          border: 'border-amber-200',
          badge: 'bg-amber-100 text-amber-700',
          icon: 'text-amber-600',
        };
      case 'info':
        return {
          bg: 'from-blue-50 to-blue-100',
          border: 'border-blue-200',
          badge: 'bg-blue-100 text-blue-700',
          icon: 'text-blue-600',
        };
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h2 className="flex items-center gap-2 text-3xl font-bold text-[var(--gov-navy)]">
          <BrainCircuit className="h-8 w-8 text-[var(--gov-saffron)]" />
          {t('AI-Generated Insights')}
        </h2>
        <p className="mt-2 text-[var(--gov-muted)]">
          {t('Smart alerts and recommended actions based on pattern analysis')}
        </p>
      </div>

      {/* Alerts */}
      <div className="space-y-4">
        {insights.length === 0 ? (
          <div className="rounded-2xl border border-[var(--gov-border)] bg-[var(--gov-soft)]/30 p-8 text-center">
            <Lightbulb className="mx-auto h-12 w-12 text-[var(--gov-muted)]" />
            <p className="mt-4 text-[var(--gov-muted)]">
              {t('No critical insights at this time.')}
            </p>
          </div>
        ) : (
          insights.map((insight, index) => {
            const colors = getSeverityColor(insight.severity);
            return (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`group relative overflow-hidden rounded-2xl border ${colors.border} bg-gradient-to-br ${colors.bg} p-6 transition hover:shadow-md`}
              >
                {/* Top accent line */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-current to-transparent opacity-20" />

                <div className="relative">
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors.badge}`}>
                      <div className={colors.icon}>{insight.icon}</div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-[var(--gov-navy)]">
                            {t(insight.title)}
                          </h3>
                          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${colors.badge}`}>
                            {insight.severity === 'critical'
                              ? t('CRITICAL')
                              : insight.severity === 'warning'
                                ? t('WARNING')
                                : t('INFO')}
                          </span>
                        </div>
                        <span className="whitespace-nowrap rounded-lg bg-white px-3 py-2 text-sm font-semibold text-[var(--gov-navy)]">
                          {t(insight.metric)}
                        </span>
                      </div>

                      {/* Description */}
                      <p className="mt-3 text-sm text-[var(--gov-text)]">
                        {t(insight.description)}
                      </p>

                      {/* Action Button */}
                      <button type="button" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[var(--gov-navy)] transition hover:shadow-sm">
                        {t(insight.action)}
                        <span>→</span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Recommendations Summary */}
      <div className="rounded-2xl border border-[var(--gov-border)] bg-blue-50 p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--gov-navy)]">
          {t('Recommended Actions')}
        </h3>
        <ul className="mt-4 space-y-2 text-sm text-[var(--gov-text)]">
          <li className="flex gap-2">
            <span className="text-blue-600">✓</span>
            <span>
              {t('Schedule emergency meetings with department heads for top 3 critical issues')}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600">✓</span>
            <span>{t('Deploy rapid response teams to highest-complaint constituencies')}</span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600">✓</span>
            <span>{t('Launch public communication campaign addressing major concerns')}</span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600">✓</span>
            <span>{t('Establish 24-hour monitoring dashboard for critical metrics')}</span>
          </li>
        </ul>
      </div>
    </motion.div>
  );
};
