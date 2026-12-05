import { cn } from '@/lib/utils';

/**
 * VaultLogo — Minimalist geometric brand mark for GPA Vault.
 * Uses a high-contrast rounded square with an architectural split-V mark
 * that stays razor-sharp from 16px favicons to 40px auth headers.
 */
export default function VaultLogo({
  size = 26,
  showText = true,
  subtitle = '',
  theme = {},
  onClick,
  style = {},
  className = '',
}) {
  const isDark = theme.isDark ?? true;
  const badgeFill = isDark ? '#f4f4f5' : '#18181b';
  const markFill = isDark ? '#09090b' : '#fafafa';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      style={style}
      aria-label="GPA Vault Home"
      className={cn(
        'inline-flex items-center gap-2.5 select-none bg-transparent border-0 p-0 text-left outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-md',
        onClick && 'cursor-pointer transition-opacity hover:opacity-85',
        className
      )}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 block"
      >
        <rect width="32" height="32" rx="7.5" fill={badgeFill} />
        {/* Primary descending blade */}
        <path d="M8.2 9.5H12L17.9 22.5H14.1L8.2 9.5Z" fill={markFill} />
        {/* Secondary ascending blade with precision optical cut */}
        <path
          d="M20 9.5H23.8L20.6 16.5H16.8L20 9.5Z"
          fill={markFill}
          fillOpacity="0.52"
        />
      </svg>

      {showText && (
        <div className="flex flex-col justify-center leading-none">
          <span
            className="font-sans font-semibold tracking-tight text-foreground whitespace-nowrap"
            style={{ fontSize: size >= 36 ? 18 : size >= 28 ? 15 : 14 }}
          >
            GPA Vault
          </span>
          {subtitle && (
            <span className="mt-1 text-[11px] font-normal text-muted-foreground whitespace-nowrap">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </Tag>
  );
}
