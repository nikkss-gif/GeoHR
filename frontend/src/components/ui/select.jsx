import React, { useMemo, useState } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

function extractOptions(children, acc = []) {
  React.Children.forEach(children, (child) => {
    if (!child) return;
    if (Array.isArray(child)) {
      extractOptions(child, acc);
      return;
    }
    if (child.type === React.Fragment && child.props?.children) {
      extractOptions(child.props.children, acc);
      return;
    }
    if (child.type === 'option') {
      const label =
        typeof child.props.children === 'string' || typeof child.props.children === 'number'
          ? String(child.props.children)
          : React.Children.toArray(child.props.children)
              .map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : ''))
              .join('');
      acc.push({
        value: child.props.value !== undefined ? String(child.props.value) : label,
        label,
        disabled: Boolean(child.props.disabled),
      });
    } else if (child.type === 'optgroup' && child.props?.children) {
      extractOptions(child.props.children, acc);
    }
  });
  return acc;
}

const Select = React.forwardRef(
  (
    {
      className,
      children,
      value,
      defaultValue,
      onChange,
      disabled,
      name,
      id,
      required,
      'aria-label': ariaLabel,
      ...rest
    },
    ref
  ) => {
    const [open, setOpen] = useState(false);
    const [internalValue, setInternalValue] = useState(
      defaultValue !== undefined ? String(defaultValue) : ''
    );

    const options = useMemo(() => extractOptions(children), [children]);

    const currentValue =
      value !== undefined && value !== null
        ? String(value)
        : internalValue || (options[0]?.value ?? '');

    const selectedOption =
      options.find((opt) => opt.value === currentValue) || options[0] || null;

    const handleSelect = (opt) => {
      if (opt.disabled) return;
      if (value === undefined) {
        setInternalValue(opt.value);
      }
      if (onChange) {
        onChange({
          target: { value: opt.value, name },
          currentTarget: { value: opt.value, name },
        });
      }
      setOpen(false);
    };

    return (
      <PopoverPrimitive.Root open={open} onOpenChange={(v) => !disabled && setOpen(v)}>
        <PopoverPrimitive.Trigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-haspopup="listbox"
            className={cn(
              'flex h-9 w-full items-center justify-between gap-2 rounded-full border border-input bg-card pl-4 pr-3 py-1.5 text-sm text-foreground shadow-subtle transition-all duration-150 hover:border-[#0C7C49]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0C7C49]/25 focus-visible:border-[#0C7C49] disabled:cursor-not-allowed disabled:opacity-50',
              className
            )}
            {...rest}
          >
            <span className="truncate text-left">
              {selectedOption ? selectedOption.label : 'Select...'}
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
                open && 'rotate-180 text-[#0C7C49]'
              )}
            />
          </button>
        </PopoverPrimitive.Trigger>

        {required && (
          <input
            tabIndex={-1}
            aria-hidden="true"
            required={required}
            value={currentValue}
            onChange={() => {}}
            className="sr-only"
          />
        )}

        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            className="z-[100] min-w-[var(--radix-popover-trigger-width)] max-w-[320px] max-h-64 overflow-y-auto rounded-[20px] border border-border/80 bg-card p-1.5 text-foreground shadow-elevated outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          >
            <div role="listbox" className="space-y-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === currentValue;
                return (
                  <button
                    key={`${opt.value}-${opt.label}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors',
                      opt.disabled
                        ? 'opacity-45 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#EBF5F0] text-[#0C7C49] font-semibold'
                          : 'text-foreground hover:bg-[#EBF5F0]/60 hover:text-[#0C7C49]'
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#0C7C49]" />}
                  </button>
                );
              })}
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  }
);
Select.displayName = 'Select';

export { Select };
