import * as React from 'react';
import { cn } from '../../lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-10 w-full rounded-lg border border-white/12 bg-[#080F20] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-cyan-400 focus-visible:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[92px] w-full rounded-lg border border-white/12 bg-[#080F20] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-cyan-400 focus-visible:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-lg border border-white/12 bg-[#080F20] px-3 py-2 text-sm text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-cyan-400 focus-visible:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('text-xs font-medium text-slate-300 block mb-1.5', className)}
      {...props}
    />
  );
}
