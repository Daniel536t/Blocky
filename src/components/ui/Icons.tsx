export function PeopleIcon() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true" className="icon">
      <g fill="currentColor">
        <circle cx="17" cy="12" r="7" />
        <path d="M4 38c0-8 5.8-13 13-13s13 5 13 13z" />
        <circle cx="34" cy="15" r="5.4" opacity="0.85" />
        <path d="M27 38c0-6.5 4-11 9.5-11S46 31.5 46 38z" opacity="0.85" />
      </g>
    </svg>
  );
}

export function FlagIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="icon icon--flag">
      <rect x="6" y="3" width="3.4" height="34" rx="1.4" fill="currentColor" />
      <g>
        <rect x="10" y="4" width="26" height="16" rx="1" fill="#ffffff" />
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3, 4, 5].map((col) =>
            (row + col) % 2 === 0 ? (
              <rect
                key={`${row}-${col}`}
                x={10 + col * (26 / 6)}
                y={4 + row * 4}
                width={26 / 6}
                height={4}
                fill="#1b2433"
              />
            ) : null,
          ),
        )}
      </g>
    </svg>
  );
}

export function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon icon--clock">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M12 7v5.4l3.4 2" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function JumpIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="icon">
      <path
        d="M20 5l10 12h-6v8h-8v-8h-6z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <rect x="11" y="30" width="18" height="5" rx="2.5" fill="currentColor" />
    </svg>
  );
}

export function SoundOnIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon icon--sound">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path
        d="M16 8.5a5 5 0 010 7M18.8 6a8.5 8.5 0 010 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SoundOffIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon icon--sound">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path
        d="M16.5 9.5l4.5 5m0-5l-4.5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
