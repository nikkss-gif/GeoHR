import React, { useMemo, useState } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const YEARS = Array.from({ length: 81 }, (_, i) => 1960 + i); // 1960 - 2040

function parseIsoDate(str) {
  if (!str || typeof str !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(y, mo, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toIsoDate(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dt) {
  if (!dt) return '';
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const DatePickerInput = React.forwardRef(
  ({ className, value, defaultValue, onChange, disabled, min, max, name, id, required, ...rest }, ref) => {
    const [open, setOpen] = useState(false);
    const [internalVal, setInternalVal] = useState(defaultValue || '');
    const currentStr = value !== undefined ? String(value || '') : internalVal;
    const selectedDate = useMemo(() => parseIsoDate(currentStr), [currentStr]);

    const today = useMemo(() => {
      const t = new Date();
      return new Date(t.getFullYear(), t.getMonth(), t.getDate());
    }, []);

    const [viewDate, setViewDate] = useState(() => selectedDate || today);
    const [pickerMode, setPickerMode] = useState('days'); // 'days' | 'months' | 'years'

    const handleOpenChange = (next) => {
      if (disabled) return;
      if (next) {
        setViewDate(selectedDate || today);
        setPickerMode('days');
      }
      setOpen(next);
    };

    const emitChange = (nextStr) => {
      if (value === undefined) setInternalVal(nextStr);
      if (onChange) {
        onChange({
          target: { value: nextStr, name },
          currentTarget: { value: nextStr, name },
        });
      }
      setOpen(false);
    };

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const days = useMemo(() => {
      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const prevMonthDays = new Date(year, month, 0).getDate();
      const cells = [];

      for (let i = firstDay - 1; i >= 0; i--) {
        cells.push({ date: new Date(year, month - 1, prevMonthDays - i), outside: true });
      }
      for (let d = 1; d <= daysInMonth; d++) {
        cells.push({ date: new Date(year, month, d), outside: false });
      }
      const remaining = 42 - cells.length;
      for (let d = 1; d <= remaining; d++) {
        cells.push({ date: new Date(year, month + 1, d), outside: true });
      }
      return cells;
    }, [year, month]);

    const minStr = min ? String(min).slice(0, 10) : null;
    const maxStr = max ? String(max).slice(0, 10) : null;
    const todayStr = toIsoDate(today);
    const selectedStr = selectedDate ? toIsoDate(selectedDate) : '';

    return (
      <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
        <PopoverPrimitive.Trigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            className={cn(
              'flex h-9 w-full items-center justify-between gap-2 rounded-full border border-input bg-card px-4 py-1.5 text-sm text-foreground shadow-subtle transition-all duration-150 hover:border-[#0C7C49]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0C7C49]/25 focus-visible:border-[#0C7C49] disabled:cursor-not-allowed disabled:opacity-50',
              !selectedDate && 'text-muted-foreground',
              className
            )}
            {...rest}
          >
            <span className="truncate">{selectedDate ? formatDisplayDate(selectedDate) : 'Select date'}</span>
            <Calendar className="h-4 w-4 shrink-0 text-[#0C7C49]" />
          </button>
        </PopoverPrimitive.Trigger>

        {required && (
          <input
            tabIndex={-1}
            aria-hidden="true"
            required={required}
            value={currentStr}
            onChange={() => {}}
            className="sr-only"
          />
        )}

        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            className="z-[100] w-[288px] rounded-[24px] border border-border/80 bg-card p-3.5 text-foreground shadow-elevated outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          >
            {/* Header with clickable Month & Year pills */}
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPickerMode((m) => (m === 'months' ? 'days' : 'months'))}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors',
                    pickerMode === 'months'
                      ? 'bg-[#0C7C49] text-white'
                      : 'text-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49]'
                  )}
                >
                  {MONTHS[month]}
                  <ChevronDown className="h-3 w-3 opacity-75" />
                </button>
                <button
                  type="button"
                  onClick={() => setPickerMode((m) => (m === 'years' ? 'days' : 'years'))}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors',
                    pickerMode === 'years'
                      ? 'bg-[#0C7C49] text-white'
                      : 'text-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49]'
                  )}
                >
                  {year}
                  <ChevronDown className="h-3 w-3 opacity-75" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setPickerMode('days');
                    setViewDate(new Date(year, month - 1, 1));
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49] transition-colors"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPickerMode('days');
                    setViewDate(new Date(year, month + 1, 1));
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49] transition-colors"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {pickerMode === 'months' ? (
              <div className="grid grid-cols-3 gap-1.5 py-2">
                {MONTHS_SHORT.map((mLabel, idx) => {
                  const active = idx === month;
                  return (
                    <button
                      key={mLabel}
                      type="button"
                      onClick={() => {
                        setViewDate(new Date(year, idx, 1));
                        setPickerMode('days');
                      }}
                      className={cn(
                        'rounded-full py-2 text-xs font-medium transition-colors',
                        active
                          ? 'bg-[#0C7C49] text-white font-semibold shadow-subtle'
                          : 'text-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49]'
                      )}
                    >
                      {mLabel}
                    </button>
                  );
                })}
              </div>
            ) : pickerMode === 'years' ? (
              <div className="grid grid-cols-4 gap-1.5 max-h-52 overflow-y-auto py-1 pr-1">
                {YEARS.map((y) => {
                  const active = y === year;
                  return (
                    <button
                      key={y}
                      type="button"
                      onClick={() => {
                        setViewDate(new Date(y, month, 1));
                        setPickerMode('days');
                      }}
                      className={cn(
                        'rounded-full py-1.5 text-xs font-medium transition-colors',
                        active
                          ? 'bg-[#0C7C49] text-white font-semibold shadow-subtle'
                          : 'text-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49]'
                      )}
                    >
                      {y}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                {/* Weekday labels */}
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted-foreground pb-1.5">
                  {WEEKDAYS.map((wd) => (
                    <div key={wd} className="py-1">
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Days grid */}
                <div className="grid grid-cols-7 gap-1">
                  {days.map(({ date, outside }) => {
                    const iso = toIsoDate(date);
                    const isSelected = iso === selectedStr;
                    const isToday = iso === todayStr;
                    const isDisabled = (minStr && iso < minStr) || (maxStr && iso > maxStr);

                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => emitChange(iso)}
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-full text-xs transition-all mx-auto',
                          isDisabled
                            ? 'opacity-30 cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#0C7C49] text-white font-semibold shadow-subtle'
                              : isToday
                                ? 'border border-[#0C7C49]/60 text-[#0C7C49] font-semibold hover:bg-[#EBF5F0]'
                                : outside
                                  ? 'text-muted-foreground/50 hover:bg-muted/60'
                                  : 'text-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49]'
                        )}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Footer */}
            <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => emitChange('')}
                className="rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => emitChange(todayStr)}
                className="rounded-full bg-[#EBF5F0] px-3 py-1 text-xs font-semibold text-[#0C7C49] hover:bg-[#dceee5] transition-colors"
              >
                Today
              </button>
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  }
);
DatePickerInput.displayName = 'DatePickerInput';

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  if (type === 'date') {
    return <DatePickerInput ref={ref} className={className} {...props} />;
  }

  return (
    <input
      type={type}
      className={cn(
        'flex h-9 w-full rounded-full border border-input bg-card px-4 py-1.5 text-sm text-foreground shadow-subtle transition-all duration-150 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/25 focus-visible:border-brand-500 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
