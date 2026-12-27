import { useEffect, useState } from 'react';

interface StoreLogoMarkProps {
  name: string;
  monogram: string;
  logoUrl?: string;
  primaryColor?: string;
  useBrandVars?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-7 h-7 rounded-lg text-xs',
  sm: 'w-9 h-9 rounded-xl text-sm',
  md: 'w-11 h-11 rounded-xl text-base',
  lg: 'w-14 h-14 rounded-2xl text-lg',
};

export function StoreLogoMark({
  name,
  monogram,
  logoUrl,
  primaryColor,
  useBrandVars = true,
  size = 'sm',
}: StoreLogoMarkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  const hasValidLogo = Boolean(logoUrl && logoUrl.trim().length > 0 && !failed);
  const sizeClass = SIZE_CLASSES[size];

  if (hasValidLogo) {
    return (
      <div
        className={`${sizeClass} bg-white border border-[#E5E7EB] overflow-hidden flex items-center justify-center p-0.5 shrink-0`}
      >
        <img
          src={logoUrl}
          alt={`Logo de ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} flex items-center justify-center font-extrabold tracking-tight shrink-0`}
      style={
        useBrandVars
          ? {
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }
          : {
              backgroundColor: primaryColor ?? '#18181B',
              color: '#FFFFFF',
            }
      }
    >
      {monogram}
    </div>
  );
}
