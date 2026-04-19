import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle } from 'lucide-react';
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


interface OverviewPanelProps {
  reports: CivicReport[];
  selectedConstituency?: string;
}


interface MetricCard {
  label: string;
  value: number;
  icon: React.ReactNode;
  trend: 'up' | 'down' | 'stable';
  trendValue: string;
  glowColor: string;
  accentColor: string;
}


const CountUpAnimation = ({ target }: { target: number }) => {
  const [count, setCount] = useState(0);


  useEffect(() => {
    const duration = 1000;
    const steps = 60;
    const stepValue = target / steps;
    let current = 0;


    const timer = setInterval(() => {
      current += stepValue;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);


    return () => clearInterval(timer);
  }, [target]);


  return <>{count}</>;
};


export const OverviewPanel = ({
  reports,
  selectedConstituency,
}: OverviewPanelProps) => {
  const { t } = useLanguage();
  const filteredReports = selectedConstituency
    ? reports.filter((r) => r.constituency === selectedConstituency)
    : reports;


  const totalReports = filteredReports.length;
  const negativeCount = filteredReports.filter(
    (r) => r.sentiment === 'Negative'
  ).length;
  const highSeverity = filteredReports.filter(
    (r) => r.severity === 'High'
  ).length;


  const metrics: MetricCard[] = [
    {
      label: 'Total Reports',
      value: totalReports,
      icon: <CheckCircle className="w-8 h-8" />,
      trend: 'up',
      trendValue: '+12%',
      glowColor: 'rgba(59, 130, 246, 0.3)',
      accentColor: '#3b82f6',
    },
    {
      label: 'Negative Sentiment',
      value: Math.round((negativeCount / Math.max(totalReports, 1)) * 100),
      icon: <TrendingUp className="w-8 h-8" />,
      trend: 'up',
      trendValue: '+8%',
      glowColor: 'rgba(239, 68, 68, 0.3)',
      accentColor: '#ef4444',
    },
    {
      label: 'High Severity Issues',
      value: highSeverity,
      icon: <AlertCircle className="w-8 h-8" />,
      trend: 'down',
      trendValue: '-2%',
      glowColor: 'rgba(249, 115, 22, 0.3)',
      accentColor: '#f97316',
    },
    {
      label: 'Active Constituencies',
      value: new Set(filteredReports.map((r) => r.constituency)).size,
      icon: <TrendingDown className="w-8 h-8" />,
      trend: 'stable',
      trendValue: 'Stable',
      glowColor: 'rgba(34, 197, 94, 0.3)',
      accentColor: '#22c55e',
    },
  ];


  const [activeFocus, setActiveFocus] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFocus((prev) => (prev + 1) % metrics.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [metrics.length]);

  const cardWidth = 288;
  const cardHeight = 280;
  const sideOffset = 260;


  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="relative flex h-full min-h-full w-full flex-col items-center"
      style={{
        background: `
          radial-gradient(circle at 20% 40%, #fb923c 0%, transparent 40%),
          radial-gradient(circle at 50% 60%, #86efac 0%, transparent 45%),
          radial-gradient(circle at 80% 40%, #67e8f9 0%, transparent 40%),
          #f8fafc
        `,
        backdropFilter: 'blur(80px)',
        minHeight: '100%',
        height: '100%',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Content Container */}
      <div className="relative z-10 flex h-full w-full flex-col items-center px-6 pt-6 pb-6 sm:px-8">
        {/* Title Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-4"
        >
          <h1 className="text-5xl sm:text-6xl font-bold text-gray-900 mb-4">
            {t('Ground Intelligence Dashboard')}
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
            {selectedConstituency
              ? `${t('Real-time insights from')} ${t(selectedConstituency)}`
              : t('Monitor civic concerns across all constituencies with AI-powered intelligence')}
          </p>
        </motion.div>


        {/* Carousel Section */}
        <div className="flex w-full flex-1 flex-col items-center justify-center pt-4">
        {/* Cards Container - 3D Carousel Layout */}
        <div
          className="relative flex items-center justify-center"
          style={{
            width: '100%',
            height: 'clamp(300px, 44vh, 400px)',
            maxHeight: '400px',
            perspective: '1200px',
          }}
        >
          <motion.div
            className="relative w-full h-full"
            style={{
              perspective: '1200px',
            }}
          >
            {/* Cards arranged in 3D carousel */}
            {metrics.map((metric, index) => {
              const isCenterCard = index === activeFocus;
              const isLeftCard = index === ((activeFocus - 1 + metrics.length) % metrics.length);
              const isRightCard = index === ((activeFocus + 1) % metrics.length);


              let scale = 0.8;
              let opacity = 0;
              let zIndex = 0;
              let rotateY = 0;
              let blurAmount = 4;
              let translateX = 0;


              if (isCenterCard) {
                scale = 1.1;
                opacity = 1;
                zIndex = 30;
                rotateY = 0;
                blurAmount = 0;
                translateX = 0;
              } else if (isLeftCard) {
                scale = 0.9;
                opacity = 0.6;
                zIndex = 20;
                rotateY = 20;
                blurAmount = 2;
                translateX = -sideOffset;
              } else if (isRightCard) {
                scale = 0.9;
                opacity = 0.6;
                zIndex = 20;
                rotateY = -20;
                blurAmount = 2;
                translateX = sideOffset;
              } else {
                return null;
              }


              return (
                <motion.div
                  key={metric.label}
                  onClick={() => setActiveFocus(index)}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{
                    opacity,
                    scale,
                    zIndex,
                    rotateY,
                    x: translateX - cardWidth / 2,
                    y: -cardHeight / 2,
                  }}
                  transition={{
                    duration: 0.5,
                    ease: 'easeOut',
                  }}
                  className={`absolute w-72 cursor-pointer transition-all duration-300`}
                  style={{
                    filter: `blur(${blurAmount}px)`,
                    transformStyle: 'preserve-3d',
                    top: '50%',
                    left: '50%',
                    height: `${cardHeight}px`,
                  }}
                  whileHover={{
                    scale: isCenterCard ? 1.12 : scale,
                  }}
                >
                  {/* Card Container */}
                  <motion.div
                    className="w-full h-full rounded-2xl border backdrop-blur-xl p-6 flex flex-col justify-between cursor-pointer shadow-2xl"
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      borderColor: isCenterCard
                        ? 'rgba(255, 255, 255, 0.3)'
                        : 'rgba(255, 255, 255, 0.1)',
                      boxShadow: `
                        0 20px 60px rgba(0, 0, 0, 0.15),
                        0 0 80px ${metric.glowColor}
                      `,
                    }}
                    whileHover={{
                      boxShadow: `
                        0 30px 80px rgba(0, 0, 0, 0.25),
                        0 0 100px ${metric.glowColor}
                      `,
                    }}
                  >
                    {/* Top: Icon */}
                    <motion.div
                      className="self-start"
                      animate={{
                        scale: isCenterCard ? 1.2 : 1,
                      }}
                    >
                      <div
                        className="p-3 rounded-lg"
                        style={{
                          background: `${metric.accentColor}20`,
                          color: metric.accentColor,
                        }}
                      >
                        {metric.icon}
                      </div>
                    </motion.div>


                    {/* Middle: Value */}
                    <div className="text-center">
                      <motion.p
                        className="text-4xl sm:text-5xl font-bold text-gray-900 mb-1"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                      >
                        <CountUpAnimation target={metric.value} />
                        {metric.label.includes('Sentiment') ? '%' : ''}
                      </motion.p>
                      <p className="text-xs sm:text-sm font-medium text-gray-600">
                        {t(metric.label)}
                      </p>
                    </div>


                    {/* Bottom: Trend */}
                    <div className="flex items-center justify-center gap-1">
                      {metric.trend === 'up' && (
                        <motion.div
                          className="flex items-center gap-1.5 text-red-500 text-sm font-semibold"
                          animate={{
                            y: isCenterCard ? 0 : 5,
                          }}
                        >
                          <TrendingUp className="w-4 h-4" />
                          {t(metric.trendValue)}
                        </motion.div>
                      )}
                      {metric.trend === 'down' && (
                        <motion.div
                          className="flex items-center gap-1.5 text-green-500 text-sm font-semibold"
                          animate={{
                            y: isCenterCard ? 0 : 5,
                          }}
                        >
                          <TrendingDown className="w-4 h-4" />
                          {t(metric.trendValue)}
                        </motion.div>
                      )}
                      {metric.trend === 'stable' && (
                        <motion.div
                          className="flex items-center gap-1.5 text-blue-500 text-sm font-semibold"
                          animate={{
                            y: isCenterCard ? 0 : 5,
                          }}
                        >
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                          {t(metric.trendValue)}
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>


        {/* Navigation Dots */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="flex gap-3 mt-4"
        >
          {metrics.map((_, index) => (
            <motion.button
              type="button"
              key={index}
              onClick={() => setActiveFocus(index)}
              className="rounded-full transition-all w-3 h-3"
              animate={{
                scale: index === activeFocus ? 1.5 : 1,
                backgroundColor:
                  index === activeFocus ? '#1f2937' : '#d1d5db',
              }}
              whileHover={{
                scale: 1.3,
              }}
            />
          ))}
        </motion.div>
        </div>
      </div>
    </motion.div>
  );
};



