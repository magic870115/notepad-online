
export function WordIcon({ className = '' }: { className?: string }) {
  return (
    <svg 
      width="18" 
      height="20" 
      viewBox="0 0 18 20" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={`shrink-0 drop-shadow-sm ${className}`}
    >
      {/* Page Base */}
      <path 
        d="M2.5 1C1.67157 1 1 1.67157 1 2.5V17.5C1 18.3284 1.67157 19 2.5 19H15.5C16.3284 19 17 18.3284 17 17.5V6L12 1H2.5Z" 
        fill="#F0F4FF" 
        stroke="#2563EB" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Page Fold */}
      <path 
        d="M12 1.5V5.5C12 5.77614 12.2239 6 12.5 6H16.5L12 1.5Z" 
        fill="#DBEAFE" 
        stroke="#2563EB" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Decorative Text lines */}
      <rect x="4" y="9" width="10" height="1.2" rx="0.6" fill="#2563EB" />
      <rect x="4" y="12" width="10" height="1.2" rx="0.6" fill="#2563EB" />
      <rect x="4" y="15" width="6" height="1.2" rx="0.6" fill="#93C5FD" />
    </svg>
  )
}

export function ExcelIcon({ className = '' }: { className?: string }) {
  return (
    <svg 
      width="18" 
      height="20" 
      viewBox="0 0 18 20" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={`shrink-0 drop-shadow-sm ${className}`}
    >
      {/* Page Base */}
      <path 
        d="M2.5 1C1.67157 1 1 1.67157 1 2.5V17.5C1 18.3284 1.67157 19 2.5 19H15.5C16.3284 19 17 18.3284 17 17.5V6L12 1H2.5Z" 
        fill="#ECFDF5" 
        stroke="#059669" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Page Fold */}
      <path 
        d="M12 1.5V5.5C12 5.77614 12.2239 6 12.5 6H16.5L12 1.5Z" 
        fill="#D1FAE5" 
        stroke="#059669" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Grid cells */}
      <rect x="4" y="9" width="3" height="2.5" rx="0.5" fill="#059669" />
      <rect x="8" y="9" width="6" height="2.5" rx="0.5" fill="#A7F3D0" />
      <rect x="4" y="13" width="3" height="2.5" rx="0.5" fill="#A7F3D0" />
      <rect x="8" y="13" width="6" height="2.5" rx="0.5" fill="#34D399" />
    </svg>
  )
}

export function MarkdownIcon({ className = '' }: { className?: string }) {
  return (
    <svg 
      width="18" 
      height="20" 
      viewBox="0 0 18 20" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={`shrink-0 drop-shadow-sm ${className}`}
    >
      {/* Page Base */}
      <path 
        d="M2.5 1C1.67157 1 1 1.67157 1 2.5V17.5C1 18.3284 1.67157 19 2.5 19H15.5C16.3284 19 17 18.3284 17 17.5V6L12 1H2.5Z" 
        fill="#FAF5FF" 
        stroke="#7C3AED" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Page Fold */}
      <path 
        d="M12 1.5V5.5C12 5.77614 12.2239 6 12.5 6H16.5L12 1.5Z" 
        fill="#F3E8FF" 
        stroke="#7C3AED" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Markdown Emblem: 'M↓' shape */}
      {/* M shape */}
      <path 
        d="M4 14.5V9.5L6.5 12L9 9.5V14.5" 
        stroke="#7C3AED" 
        strokeWidth="1.3" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      {/* Arrow down shape */}
      <path 
        d="M12.5 9.5V13.5M12.5 13.5L10.5 11.5M12.5 13.5L14.5 11.5" 
        stroke="#C084FC" 
        strokeWidth="1.3" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
    </svg>
  )
}

export function TextIcon({ className = '' }: { className?: string }) {
  return (
    <svg 
      width="18" 
      height="20" 
      viewBox="0 0 18 20" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={`shrink-0 drop-shadow-sm ${className}`}
    >
      {/* Page Base */}
      <path 
        d="M2.5 1C1.67157 1 1 1.67157 1 2.5V17.5C1 18.3284 1.67157 19 2.5 19H15.5C16.3284 19 17 18.3284 17 17.5V6L12 1H2.5Z" 
        fill="#FFFBEB" 
        stroke="#D97706" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Page Fold */}
      <path 
        d="M12 1.5V5.5C12 5.77614 12.2239 6 12.5 6H16.5L12 1.5Z" 
        fill="#FEF3C7" 
        stroke="#D97706" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* Plain thin text indicators */}
      <rect x="4" y="9" width="10" height="0.8" fill="#D97706" opacity="0.8" />
      <rect x="4" y="11.5" width="10" height="0.8" fill="#D97706" opacity="0.8" />
      <rect x="4" y="14" width="10" height="0.8" fill="#D97706" opacity="0.8" />
      <rect x="4" y="16.5" width="7" height="0.8" fill="#FCD34D" />
    </svg>
  )
}

export function FolderIcon({ expanded, className = '' }: { expanded: boolean; className?: string }) {
  return (
    <svg 
      width="18" 
      height="18" 
      viewBox="0 0 18 18" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={`shrink-0 drop-shadow-sm ${className}`}
    >
      {expanded ? (
        // Open Folder
        <>
          <path d="M1.5 4.5C1.5 3.39543 2.39543 2.5 3.5 2.5H6.5L8.5 4.5H14.5C15.6046 4.5 16.5 5.39543 16.5 6.5V7.5H1.5V4.5Z" fill="#D97706" opacity="0.8" />
          <path d="M1.5 7.5H16.5V14.5C16.5 15.6046 15.6046 16.5 14.5 16.5H3.5C2.39543 16.5 1.5 15.6046 1.5 14.5V7.5Z" fill="#F59E0B" />
          <path d="M1 7.5L2 14.5C2.1 15.3 2.8 16 3.6 16H14.4C15.2 16 15.9 15.3 16 14.5L17 7.5H1Z" fill="#FCD34D" stroke="#D97706" strokeWidth="1" strokeLinejoin="round" />
        </>
      ) : (
        // Closed Folder
        <>
          <path d="M1.5 3.5C1.5 2.39543 2.39543 1.5 3.5 1.5H6.5L8.5 3.5H14.5C15.6046 3.5 16.5 4.39543 16.5 5.5V14.5C16.5 15.6046 15.6046 16.5 14.5 16.5H3.5C2.39543 16.5 1.5 15.6046 1.5 14.5V3.5Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M1.5 5.5H16.5V14.5C16.5 15.6046 15.6046 16.5 14.5 16.5H3.5C2.39543 16.5 1.5 15.6046 1.5 14.5V5.5Z" fill="#FCD34D" opacity="0.5" />
        </>
      )}
    </svg>
  )
}

export function TerminalIcon({ className = '' }: { className?: string }) {
  return (
    <svg 
      width="18" 
      height="20" 
      viewBox="0 0 18 20" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={`shrink-0 drop-shadow-sm ${className}`}
    >
      <path 
        d="M2.5 1C1.67157 1 1 1.67157 1 2.5V17.5C1 18.3284 1.67157 19 2.5 19H15.5C16.3284 19 17 18.3284 17 17.5V6L12 1H2.5Z" 
        fill="#F5F3FF" 
        stroke="#7C3AED" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      <path 
        d="M12 1.5V5.5C12 5.77614 12.2239 6 12.5 6H16.5L12 1.5Z" 
        fill="#EDE9FE" 
        stroke="#7C3AED" 
        strokeWidth="1.2" 
        strokeLinejoin="round" 
      />
      {/* terminal prompt >_ */}
      <path 
        d="M4 10.5L6.5 12L4 13.5" 
        stroke="#7C3AED" 
        strokeWidth="1.2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      <line 
        x1="8" 
        y1="13.5" 
        x2="13" 
        y2="13.5" 
        stroke="#A78BFA" 
        strokeWidth="1.2" 
        strokeLinecap="round" 
      />
    </svg>
  )
}
