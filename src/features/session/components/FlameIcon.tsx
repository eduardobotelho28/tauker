type FlameIconProps = {
  className?: string;
};

export function FlameIcon({ className }: FlameIconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8.6 1c.4 2.2-.6 3.5-1.7 4.8C5.8 7.1 4.5 8.5 4.5 10.6A3.5 3.5 0 0 0 8 14.5a3.6 3.6 0 0 0 3.5-3.7c0-1.4-.6-2.4-1.2-3.2-.1 1-.6 1.7-1.3 2 .5-2.6-.1-6.2-.4-8.6Z" />
    </svg>
  );
}
