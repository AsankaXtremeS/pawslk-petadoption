import { useState, type ComponentType } from 'react';
import { FaCheck as Check, FaChevronDown as ChevronDown } from 'react-icons/fa';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterDropdownProps {
  icon: ComponentType<{ className?: string }>;
  /** Small caption above the value, e.g. "Pet Type" */
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  /** Lost & Found uses red accents, adoption uses green */
  tone?: 'green' | 'red';
}

const TONES = {
  green: { icon: 'bg-[#e6f4ea] text-[#0f5a2c]', selected: 'bg-[#e6f4ea] text-[#0f5a2c]', ring: 'focus-visible:ring-[#0f5a2c]/30' },
  red: { icon: 'bg-rose-50 text-[#991b1b]', selected: 'bg-rose-50 text-[#991b1b]', ring: 'focus-visible:ring-[#991b1b]/30' },
};

/** Card-style dropdown: round icon, caption, current value and a chevron. */
export default function FilterDropdown({ icon: Icon, label, value, options, onChange, tone = 'green' }: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.value === value) ?? options[0];
  const c = TONES[tone];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${current?.label}`}
          className={`flex w-full h-full min-w-0 items-center gap-2 sm:gap-3 rounded-2xl border border-border/70 bg-white dark:bg-card px-2.5 sm:px-3 py-2 sm:py-2.5 text-left shadow-[0_4px_16px_-10px_rgba(15,35,30,0.25)] hover:border-border transition-colors outline-none focus-visible:ring-2 ${c.ring}`}
        >
          <span className={`max-[379px]:hidden w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 ${c.icon}`}>
            <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[11px] text-muted-foreground truncate">{label}</span>
            <span className="block text-xs sm:text-sm leading-tight font-bold text-[#13233f] dark:text-foreground line-clamp-2">{current?.label}</span>
          </span>
          <ChevronDown className={`h-3 w-3 shrink-0 text-[#13233f]/70 dark:text-foreground/70 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[180px] max-h-72 overflow-y-auto rounded-2xl p-1.5">
        <ul role="listbox" aria-label={label}>
          {options.map(opt => {
            const selected = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-left transition-colors ${selected ? `${c.selected} font-bold` : 'hover:bg-muted'}`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && <Check className="h-3 w-3 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
