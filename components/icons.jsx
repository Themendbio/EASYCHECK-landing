'use client';

// Inline lucide-react equivalents — small, semantic SVGs.
// stroke="currentColor", width/height via props for size.

const Icon = ({ children, size = 18, className = '', strokeWidth = 2, ...rest }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
        {...rest}
    >
        {children}
    </svg>
);

// lucide Play (filled triangle, but as outlined stroke -- match lucide default)
const IconPlay = (props) => (
    <Icon {...props}>
        <polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none" />
    </Icon>
);

// lucide ChevronRight
const IconChevronRight = (props) => (
    <Icon {...props}>
        <polyline points="9 6 15 12 9 18" />
    </Icon>
);

// lucide Clock
const IconClock = (props) => (
    <Icon {...props}>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
    </Icon>
);

export { IconPlay, IconChevronRight, IconClock };
