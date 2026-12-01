import {Code2, Database, Layers, Wallet} from 'lucide-react';
import {AppTab} from '../types/expense';

interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const MOBILE_TABS: {id: AppTab; label: string; Icon: typeof Wallet}[] = [
  {id: 'tracker', label: 'Tracker', Icon: Wallet},
  {id: 'storage', label: 'Storage', Icon: Database},
  {id: 'models', label: 'Models', Icon: Layers},
  {id: 'languages', label: 'State', Icon: Code2},
];

export function MobileBottomNav({activeTab, onSelectTab}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
    >
      <div className="grid grid-cols-4 h-15">
        {MOBILE_TABS.map(({id, label, Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-700 ${
                isActive
                  ? 'text-teal-800 dark:text-teal-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] leading-none whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
