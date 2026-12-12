interface IconProps {
  className?: string;
}

const svgProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const;

/** `start` points to the inline-start side; CSS mirrors it automatically in RTL. */
export function ChevronIcon({ direction, className }: IconProps & { direction: 'start' | 'end' }) {
  return (
    <svg {...svgProps} className={`dt-icon dt-icon--dir ${className ?? ''}`}>
      <path d={direction === 'start' ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'} />
    </svg>
  );
}

export function DoubleChevronIcon({ direction, className }: IconProps & { direction: 'start' | 'end' }) {
  return (
    <svg {...svgProps} className={`dt-icon dt-icon--dir ${className ?? ''}`}>
      <path d={direction === 'start' ? 'M8 3 3 8l5 5M13 3 8 8l5 5' : 'M3 3l5 5-5 5M8 3l5 5-5 5'} />
    </svg>
  );
}

export function SortIcon({ direction }: { direction: 'asc' | 'desc' | null }) {
  return (
    <svg {...svgProps} fill="currentColor" stroke="none" className="dt-icon dt-sort-icon" data-direction={direction ?? 'none'}>
      <path className="dt-sort-icon__up" d="M4 6.5 8 2.5l4 4z" />
      <path className="dt-sort-icon__down" d="M4 9.5 8 13.5l4-4z" />
    </svg>
  );
}

export function FilterIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={`dt-icon ${className ?? ''}`}>
      <path d="M2 3h12L9.5 8.5V13l-3-1.5V8.5z" />
    </svg>
  );
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={`dt-icon ${className ?? ''}`}>
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M2 7h12M5 1.5v3M11 1.5v3" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={`dt-icon ${className ?? ''}`}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}
