import { useLanguage } from '../../i18n/LanguageContext';

interface TabItem<T extends string> {
  key: T;
  label: string;
}

interface TabBarProps<T extends string> {
  tabs: TabItem<T>[];
  activeTab: T;
  onChange: (tab: T) => void;
}

export const TabBar = <T extends string>({ tabs, activeTab, onChange }: TabBarProps<T>) => {
  return (
    <div className="no-scrollbar -mb-px flex overflow-x-auto border-b border-[#e5e7eb]">
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className="mr-6 shrink-0 border-b-2 pb-3 pt-1 text-[13px] font-medium transition-colors"
            style={{
              borderColor: isActive ? '#111827' : 'transparent',
              color: isActive ? '#111827' : '#6b7280',
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};
