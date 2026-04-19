import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

type Party = 'BJP' | 'Congress' | 'AAP';
type SentimentState = 'Positive' | 'Neutral' | 'Negative';
type TimeRange = 'Last 7 days' | 'Last month' | 'Last 3 months' | 'Election cycle';
type RegionScope = 'National' | 'State' | 'District';
type DataSource = 'News' | 'Social Media' | 'Survey Data' | 'Combined';

interface PartyIssueCell {
  sentiment: SentimentState;
  score: number;
}

interface BattlefieldIssue {
  issue: string;
  mentions: number;
  regions: string[];
  drivers: string[];
  trendDirection: string;
  parties: Record<Party, PartyIssueCell>;
}

const parties: Party[] = ['BJP', 'Congress', 'AAP'];
const timeRangeOptions: TimeRange[] = ['Last 7 days', 'Last month', 'Last 3 months', 'Election cycle'];
const regionOptions: RegionScope[] = ['National', 'State', 'District'];
const sourceOptions: DataSource[] = ['News', 'Social Media', 'Survey Data', 'Combined'];

const battlefieldData: BattlefieldIssue[] = [
  {
    issue: 'Unemployment',
    mentions: 18200,
    regions: ['Delhi', 'Uttar Pradesh', 'Bihar'],
    drivers: ['youth unemployment debate', 'government job exam delays', 'startup layoffs'],
    trendDirection: 'Sentiment worsening by 5% this month',
    parties: {
      BJP: { sentiment: 'Neutral', score: 2 },
      Congress: { sentiment: 'Negative', score: -5 },
      AAP: { sentiment: 'Neutral', score: 1 },
    },
  },
  {
    issue: 'Electricity Prices',
    mentions: 14600,
    regions: ['Delhi', 'Punjab', 'Haryana'],
    drivers: ['billing spikes', 'tariff revision debates', 'subsidy communication'],
    trendDirection: 'Negative tone intensified by 4% in urban zones',
    parties: {
      BJP: { sentiment: 'Positive', score: 6 },
      Congress: { sentiment: 'Negative', score: -4 },
      AAP: { sentiment: 'Positive', score: 5 },
    },
  },
  {
    issue: 'Transport Infrastructure',
    mentions: 11400,
    regions: ['Mumbai', 'Bengaluru', 'Delhi'],
    drivers: ['metro congestion concerns', 'commute delays', 'last-mile connectivity demand'],
    trendDirection: 'Discussion volume stable with slight negative tilt',
    parties: {
      BJP: { sentiment: 'Neutral', score: 1 },
      Congress: { sentiment: 'Neutral', score: 0 },
      AAP: { sentiment: 'Positive', score: 4 },
    },
  },
  {
    issue: 'Women Safety',
    mentions: 8600,
    regions: ['Delhi', 'Lucknow', 'Jaipur'],
    drivers: ['public space safety concerns', 'rapid response criticism', 'transport incident reports'],
    trendDirection: 'Negative sentiment increased by 8% after recent incidents',
    parties: {
      BJP: { sentiment: 'Negative', score: -6 },
      Congress: { sentiment: 'Negative', score: -7 },
      AAP: { sentiment: 'Neutral', score: 1 },
    },
  },
  {
    issue: 'Farmer Support',
    mentions: 9800,
    regions: ['Punjab', 'Haryana', 'Madhya Pradesh'],
    drivers: ['procurement rate concerns', 'subsidy timelines', 'rural debt discussion'],
    trendDirection: 'Sentiment mixed with improved confidence in support schemes',
    parties: {
      BJP: { sentiment: 'Positive', score: 5 },
      Congress: { sentiment: 'Neutral', score: 1 },
      AAP: { sentiment: 'Neutral', score: 0 },
    },
  },
];

const scoreAdjustByRange: Record<TimeRange, number> = {
  'Last 7 days': 0,
  'Last month': 1,
  'Last 3 months': 2,
  'Election cycle': 3,
};

const volumeAdjustByRegion: Record<RegionScope, number> = {
  National: 1,
  State: 0.88,
  District: 0.72,
};

const scoreAdjustBySource: Record<DataSource, number> = {
  News: 1,
  'Social Media': 2,
  'Survey Data': -1,
  Combined: 0,
};

const sentimentStyle: Record<SentimentState, string> = {
  Positive: 'bg-green-100 text-green-700 border-green-200',
  Neutral: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  Negative: 'bg-red-100 text-red-700 border-red-200',
};

const scoreClass = (score: number) => {
  if (score > 0) return 'text-green-700';
  if (score < 0) return 'text-red-700';
  return 'text-yellow-700';
};

const sentimentIcon = (sentiment: SentimentState) => {
  if (sentiment === 'Positive') return <ArrowUpRight className="h-4 w-4" />;
  if (sentiment === 'Negative') return <ArrowDownRight className="h-4 w-4" />;
  return <Minus className="h-4 w-4" />;
};

export const SentimentBattlefieldMap = () => {
  const { t } = useLanguage();
  const [timeRange, setTimeRange] = useState<TimeRange>('Last month');
  const [regionScope, setRegionScope] = useState<RegionScope>('National');
  const [dataSource, setDataSource] = useState<DataSource>('Combined');
  const [activeCell, setActiveCell] = useState<{ issue: string; party: Party }>({
    issue: battlefieldData[0].issue,
    party: 'BJP',
  });

  const adjustedData = useMemo(() => {
    const scoreAdjustment = scoreAdjustByRange[timeRange] + scoreAdjustBySource[dataSource];
    return battlefieldData.map((row) => ({
      ...row,
      mentions: Math.round(row.mentions * volumeAdjustByRegion[regionScope]),
      parties: {
        BJP: {
          ...row.parties.BJP,
          score: row.parties.BJP.score + scoreAdjustment,
        },
        Congress: {
          ...row.parties.Congress,
          score: row.parties.Congress.score + scoreAdjustment,
        },
        AAP: {
          ...row.parties.AAP,
          score: row.parties.AAP.score + scoreAdjustment,
        },
      },
    }));
  }, [timeRange, regionScope, dataSource]);

  const detail = useMemo(() => {
    const issue = adjustedData.find((row) => row.issue === activeCell.issue) ?? adjustedData[0];
    return {
      issue,
      party: activeCell.party,
      sentiment: issue.parties[activeCell.party].sentiment,
      score: issue.parties[activeCell.party].score,
    };
  }, [adjustedData, activeCell]);

  return (
    <div className="rounded-xl border border-[var(--gov-border)] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[var(--gov-navy)]">{t('Political Sentiment Battlefield')}</h2>
        <span className="rounded-full bg-[var(--gov-soft)] px-2.5 py-1 text-xs text-[var(--gov-text)]">{t('Strategic Issue-Party Intelligence')}</span>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-[var(--gov-muted)]">{t('Time Range')}</span>
          <select
            value={timeRange}
            onChange={(event) => setTimeRange(event.target.value as TimeRange)}
            className="w-full rounded-lg border border-[var(--gov-border)] bg-white px-3 py-2 text-[var(--gov-text)] outline-none focus:border-[var(--gov-saffron)]"
          >
            {timeRangeOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block font-medium text-[var(--gov-muted)]">{t('Region Scope')}</span>
          <select
            value={regionScope}
            onChange={(event) => setRegionScope(event.target.value as RegionScope)}
            className="w-full rounded-lg border border-[var(--gov-border)] bg-white px-3 py-2 text-[var(--gov-text)] outline-none focus:border-[var(--gov-saffron)]"
          >
            {regionOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block font-medium text-[var(--gov-muted)]">{t('Data Source')}</span>
          <select
            value={dataSource}
            onChange={(event) => setDataSource(event.target.value as DataSource)}
            className="w-full rounded-lg border border-[var(--gov-border)] bg-white px-3 py-2 text-[var(--gov-text)] outline-none focus:border-[var(--gov-saffron)]"
          >
            {sourceOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-separate border-spacing-y-2">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left text-sm font-semibold text-[var(--gov-muted)]">{t('Issue')}</th>
              {parties.map((party) => (
                <th key={party} className="px-3 py-2 text-left text-sm font-semibold text-[var(--gov-muted)]">
                  {party}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {adjustedData.map((row) => (
              <tr key={row.issue}>
                <td className="rounded-l-lg bg-[var(--gov-soft)] px-3 py-3 text-sm font-semibold text-[var(--gov-navy)]">{row.issue}</td>
                {parties.map((party) => {
                  const cell = row.parties[party];
                  const isActive = detail.issue.issue === row.issue && detail.party === party;

                  return (
                    <td key={`${row.issue}-${party}`} className="bg-[var(--gov-soft)] px-2 py-2 last:rounded-r-lg">
                      <button
                        type="button"
                        onClick={() => setActiveCell({ issue: row.issue, party })}
                        className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                          isActive
                            ? 'border-[var(--gov-saffron)] bg-orange-50 shadow-sm'
                            : 'border-transparent bg-white hover:border-[var(--gov-border)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${sentimentStyle[cell.sentiment]}`}>
                            {sentimentIcon(cell.sentiment)}
                            {cell.sentiment}
                          </span>
                          <span className={`text-xs font-semibold ${scoreClass(cell.score)}`}>
                            {cell.score > 0 ? `+${cell.score}%` : `${cell.score}%`}
                          </span>
                        </div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 rounded-lg border border-[var(--gov-border)] bg-[var(--gov-soft)] p-4">
        <p className="text-sm font-semibold text-[var(--gov-navy)]">{detail.party} / {detail.issue.issue}</p>
        <p className="mt-2 text-sm text-[var(--gov-text)]">
          {t('Current Sentiment')}: <span className="font-semibold">{t(detail.sentiment)}</span>
        </p>
        <p className="mt-1 text-sm text-[var(--gov-text)]">
          {t('Score')}: <span className={`font-semibold ${scoreClass(detail.score)}`}>{detail.score > 0 ? `+${detail.score}%` : `${detail.score}%`}</span>
        </p>

        <div className="mt-3">
          <p className="text-sm font-semibold text-[var(--gov-navy)]">{t('Discussion Drivers')}:</p>
          <ul className="mt-1 space-y-1 text-sm text-[var(--gov-text)]">
            {detail.issue.drivers.map((driver) => (
              <li key={driver}>- {driver}</li>
            ))}
          </ul>
        </div>

        <div className="mt-3">
          <p className="text-sm font-semibold text-[var(--gov-navy)]">{t('Top Regions')}:</p>
          <p className="mt-1 text-sm text-[var(--gov-text)]">{detail.issue.regions.join(', ')}</p>
        </div>

        <p className="mt-3 text-sm text-[var(--gov-text)]">
          {t('Discussion Volume')}: <span className="font-semibold">{t('Mentions')}: {detail.issue.mentions.toLocaleString()}</span>
        </p>
        <p className="mt-1 text-sm text-[var(--gov-text)]">
          {t('Trend Direction')}: <span className="font-semibold">{detail.issue.trendDirection}</span>
        </p>
      </div>
    </div>
  );
};
