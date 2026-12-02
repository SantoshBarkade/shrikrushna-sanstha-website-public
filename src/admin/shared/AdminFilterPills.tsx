import React from 'react';

export interface FilterPillItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  count?: number;
  activeClassName?: string;
  inactiveClassName?: string;
}

export interface AdminFilterPillsProps<T extends string = string> {
  items: FilterPillItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  className?: string;
  pillClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
}

export function AdminFilterPills<T extends string = string>({
  items,
  activeId,
  onSelect,
  className = 'flex items-center gap-1 overflow-x-auto no-scrollbar py-1',
  pillClassName = 'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap',
  activeClassName = 'bg-[#244A3A] text-white',
  inactiveClassName = 'bg-[#FAF8F3] text-[#55635B] hover:bg-[#EAE2D2] border border-[#E2DACB]',
}: AdminFilterPillsProps<T>): React.ReactElement {
  return (
    <div className={className}>
      {items.map((item) => {
        const isActive = item.id === activeId;
        const currentActiveCls = item.activeClassName || activeClassName;
        const currentInactiveCls = item.inactiveClassName || inactiveClassName;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`${pillClassName} ${isActive ? currentActiveCls : currentInactiveCls}`}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className="ml-1.5 opacity-80">({item.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
