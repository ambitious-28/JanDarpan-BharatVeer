import brandLogoUrl from '../assets/cropped_circle_image (2).png';
import { useLanguage } from '../i18n/LanguageContext';

/** Product name: Jan (orange) + Darpan (blue) */

export const BRAND_LOGO_SRC = brandLogoUrl;

export const BRAND_TAGLINE = 'The mirror of public opinion';

type BrandLogoProps = {
  className?: string;
  alt?: string;
};

/** Circular JanDarpan mark — use next to the wordmark in headers */
export function BrandLogo({ className = 'h-11 w-11', alt = 'JanDarpan' }: BrandLogoProps) {
  return (
    <img
      src={BRAND_LOGO_SRC}
      alt={alt}
      className={`object-contain ${className}`}
      loading="lazy"
      decoding="async"
    />
  );
}

const sizeClasses = {
  sm: 'text-lg font-extrabold tracking-tight sm:text-xl',
  md: 'text-xl font-extrabold tracking-tight sm:text-2xl',
  lg: 'text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl',
  hero: 'text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl',
} as const;

const glassShell = {
  dark: [
    'inline-flex items-center rounded-2xl border border-white/25',
    'bg-gradient-to-br from-white/15 via-white/8 to-white/5',
    'px-5 py-3 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.15)]',
    'backdrop-blur-xl backdrop-saturate-150',
    'ring-1 ring-white/10',
  ].join(' '),
  light: [
    'inline-flex items-center rounded-2xl border border-orange-200/40',
    'bg-gradient-to-br from-orange-50/90 via-white/70 to-sky-50/80',
    'px-4 py-2 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9)]',
    'backdrop-blur-xl backdrop-saturate-150',
    'ring-1 ring-orange-100/50',
  ].join(' '),
} as const;

/** Rich orange → amber gradient (readable on glass) */
const janGradient =
  'bg-gradient-to-br from-orange-200 via-amber-400 to-orange-600 bg-clip-text text-transparent drop-shadow-[0_1px_12px_rgba(251,146,60,0.35)]';

/** Sky → indigo gradient for Darpan */
const darpanGradient =
  'bg-gradient-to-br from-sky-200 via-blue-400 to-indigo-600 bg-clip-text text-transparent drop-shadow-[0_1px_12px_rgba(56,189,248,0.35)]';

/** Hero: gold → orange and sky → royal blue (vertical), with legibility shadow on photo backgrounds */
export const BRAND_HERO_JAN =
  'inline-block bg-gradient-to-b from-amber-100 via-amber-400 to-orange-600 bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]';

export const BRAND_HERO_DARPAN =
  'inline-block bg-gradient-to-b from-sky-100 via-sky-400 to-blue-900 bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]';

type BrandSize = keyof typeof sizeClasses;

type BrandNameProps = {
  className?: string;
  janClassName?: string;
  darpanClassName?: string;
  size?: BrandSize;
  /** Frosted glass pill (React Bits–style) */
  glass?: boolean;
  /** Surface behind the mark */
  glassTone?: 'dark' | 'light';
};

export function BrandName({
  className,
  janClassName,
  darpanClassName,
  size = 'md',
  glass = false,
  glassTone = 'dark',
}: BrandNameProps) {
  const jan = janClassName ?? janGradient;
  const darpan = darpanClassName ?? darpanGradient;

  const wordmark = (
    <span className={[sizeClasses[size], className].filter(Boolean).join(' ')}>
      <span className={jan}>Jan</span>
      <span className={darpan}>Darpan</span>
    </span>
  );

  if (!glass) {
    return wordmark;
  }

  return <span className={glassShell[glassTone]}>{wordmark}</span>;
}
