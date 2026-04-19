import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Database } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

interface CardData {
  label: string;
  value: number;
  change: number;
  color: string;
  bgColor: string;
  icon: React.ElementType;
  gradient: string;
}

const useCountUp = (end: number, duration: number = 2000) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);

      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeOutQuart * end));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration]);

  return count;
};

const SentimentCard = ({ data, index }: { data: CardData; index: number }) => {
  const { t } = useLanguage();
  const count = useCountUp(data.value);
  const Icon = data.icon;
  const isPositive = data.change > 0;
  const isNeutral = data.change === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      whileHover={{ scale: 1.02, y: -5 }}
      className={`relative overflow-hidden rounded-xl p-6 shadow-xl border-2 ${data.bgColor} ${data.color} border-opacity-30 hover:border-opacity-50 transition-all`}
    >
      <motion.div
        className={`absolute inset-0 ${data.gradient} opacity-5`}
        animate={{
          opacity: [0.05, 0.1, 0.05],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className={`p-3 rounded-lg ${data.gradient} bg-opacity-10`}>
            <Icon className="w-6 h-6" />
          </div>
          <div className="flex items-center gap-1 text-sm font-medium">
            {isNeutral ? (
              <Minus className="w-4 h-4" />
            ) : isPositive ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span>{Math.abs(data.change)}%</span>
          </div>
        </div>

        <div className="space-y-1">
          <motion.div
            className="text-4xl font-bold"
            key={count}
          >
            {count.toLocaleString()}
            <span className="text-2xl">%</span>
          </motion.div>
          <div className="text-sm opacity-80 font-medium">{t(data.label)}</div>
        </div>

        <motion.div
          className={`mt-4 h-1 rounded-full ${data.gradient}`}
          initial={{ width: 0 }}
          animate={{ width: `${data.value}%` }}
          transition={{ delay: 0.5 + index * 0.1, duration: 1 }}
        />
      </div>
    </motion.div>
  );
};

export const SentimentCards = () => {
  const cards: CardData[] = [
    {
      label: 'Positive Sentiment',
      value: 67,
      change: 12,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      icon: TrendingUp,
      gradient: 'bg-gradient-to-br from-green-400 to-green-600',
    },
    {
      label: 'Negative Sentiment',
      value: 18,
      change: -5,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      icon: TrendingDown,
      gradient: 'bg-gradient-to-br from-red-400 to-red-600',
    },
    {
      label: 'Neutral Sentiment',
      value: 15,
      change: -7,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      icon: Minus,
      gradient: 'bg-gradient-to-br from-yellow-400 to-yellow-600',
    },
    {
      label: 'Total Data Sources',
      value: 94,
      change: 8,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      icon: Database,
      gradient: 'bg-gradient-to-br from-blue-400 to-blue-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => (
        <SentimentCard key={card.label} data={card} index={index} />
      ))}
    </div>
  );
};
