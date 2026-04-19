import { AlertTriangle, CheckCircle, TrendingDown, Flame, AlertCircle, Shield } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface RiskAlert {
  type: string;
  severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
  message: string;
  recommendation: string;
}

interface RiskAlertsProps {
  alerts: RiskAlert[];
}

const ALERT_TYPE_LABEL: Record<string, string> = {
  declining_trend: 'Declining trend',
  negative_spike: 'Negative spike',
  crisis_zone: 'Crisis zone',
  predicted_decline: 'Predicted decline',
  stable: 'Stable',
};

function alertTypeDisplayKey(type: string) {
  return ALERT_TYPE_LABEL[type] ?? type.replace(/_/g, ' ');
}

export const RiskAlerts = ({ alerts }: RiskAlertsProps) => {
  const { t } = useLanguage();
  // Get severity styling
  const getSeverityConfig = (severity: string) => {
    switch (severity) {
      case 'critical':
        return {
          bg: 'bg-red-100 border-red-300',
          icon: <AlertTriangle className="h-5 w-5 text-red-600" />,
          badge: 'bg-red-600 text-white',
          text: 'text-red-800',
        };
      case 'high':
        return {
          bg: 'bg-red-50 border-red-200',
          icon: <AlertCircle className="h-5 w-5 text-red-500" />,
          badge: 'bg-red-500 text-white',
          text: 'text-red-700',
        };
      case 'medium':
        return {
          bg: 'bg-amber-50 border-amber-200',
          icon: <AlertTriangle className="h-5 w-5 text-amber-500" />,
          badge: 'bg-amber-500 text-white',
          text: 'text-amber-700',
        };
      case 'low':
        return {
          bg: 'bg-blue-50 border-blue-200',
          icon: <Shield className="h-5 w-5 text-blue-500" />,
          badge: 'bg-blue-500 text-white',
          text: 'text-blue-700',
        };
      default:
        return {
          bg: 'bg-emerald-50 border-emerald-200',
          icon: <CheckCircle className="h-5 w-5 text-emerald-500" />,
          badge: 'bg-emerald-500 text-white',
          text: 'text-emerald-700',
        };
    }
  };

  // Get alert type icon
  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'declining_trend':
        return <TrendingDown className="h-4 w-4" />;
      case 'negative_spike':
        return <Flame className="h-4 w-4" />;
      case 'crisis_zone':
        return <AlertTriangle className="h-4 w-4" />;
      case 'predicted_decline':
        return <AlertCircle className="h-4 w-4" />;
      case 'stable':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Shield className="h-4 w-4" />;
    }
  };

  // Check if all alerts are stable/none
  const isStable = alerts.every((a) => a.severity === 'none' || a.type === 'stable');

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">{t('Risk Alerts')}</h3>
        {isStable ? (
          <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
            <CheckCircle className="h-3.5 w-3.5" />
            {t('Stable')}
          </span>
        ) : (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            {(() => {
              const n = alerts.filter((a) => a.severity !== 'none').length;
              return `${n} ${n === 1 ? t('Alert') : t('Alerts')}`;
            })()}
          </span>
        )}
      </div>

      <div className="space-y-3">
        {alerts.map((alert, index) => {
          const config = getSeverityConfig(alert.severity);

          return (
            <div
              key={index}
              className={`rounded-lg border p-3 ${config.bg}`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">{config.icon}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium uppercase ${config.badge}`}
                    >
                      {getAlertIcon(alert.type)}
                      {t(alertTypeDisplayKey(alert.type))}
                    </span>
                    {alert.severity !== 'none' && (
                      <span className="text-xs font-medium uppercase text-gray-500">
                        {t(alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1))}
                      </span>
                    )}
                  </div>

                  <p className={`mt-1.5 text-sm font-medium ${config.text}`}>
                    {t(alert.message)}
                  </p>

                  <p className="mt-1 text-xs text-gray-600">
                    <span className="font-medium">{t('Recommended')}:</span> {t(alert.recommendation)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {!isStable && (
        <div className="mt-4 rounded-lg bg-gray-50 p-3">
          <p className="text-xs font-medium text-gray-600">
            {t('Risk alerts are generated based on trend analysis, emotion spikes, and predictive modeling. Act on high-severity alerts promptly.')}
          </p>
        </div>
      )}
    </div>
  );
};

export default RiskAlerts;
