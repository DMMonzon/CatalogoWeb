import { useState } from 'react';
import { VisualPreset } from '../types';

interface ProductVisualProps {
  imageUrl?: string;
  visualPreset?: VisualPreset;
  alt: string;
  brandColor: string;
  className?: string;
  muted?: boolean;
}

function StudioIllustration({
  preset = 'generic',
  brandColor,
}: {
  preset?: VisualPreset;
  brandColor: string;
}) {
  const strokeMain = '#1F2937';
  const fillSoft = '#FFFFFF';
  const fillMid = '#E5E7EB';

  switch (preset) {
    case 'tee':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="166" rx="52" ry="8" fill="#E5E7EB" />
          <path
            d="M72 44 L40 62 L52 90 L68 82 L68 156 L132 156 L132 82 L148 90 L160 62 L128 44 Q100 58 72 44 Z"
            fill={fillSoft}
            stroke={strokeMain}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M84 48 Q100 62 116 48" fill="none" stroke={strokeMain} strokeWidth="2" />
          <rect x="86" y="76" width="28" height="4" rx="2" fill={brandColor} opacity="0.85" />
        </svg>
      );
    case 'pants':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="170" rx="44" ry="7" fill="#E5E7EB" />
          <path
            d="M66 38 L134 38 L142 162 L112 162 L100 94 L88 162 L58 162 Z"
            fill="#E7E5E4"
            stroke={strokeMain}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="66" y1="50" x2="134" y2="50" stroke={strokeMain} strokeWidth="2" />
          <rect x="61" y="92" width="16" height="22" rx="2" fill="#D6D3D1" stroke={strokeMain} strokeWidth="1.8" />
          <rect x="123" y="92" width="16" height="22" rx="2" fill="#D6D3D1" stroke={strokeMain} strokeWidth="1.8" />
          <circle cx="100" cy="44" r="2.5" fill={brandColor} />
        </svg>
      );
    case 'cap':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="102" cy="148" rx="56" ry="9" fill="#E5E7EB" />
          <path
            d="M48 118 C48 74, 72 56, 100 56 C128 56, 146 74, 146 118 Z"
            fill="#27272A"
            stroke={strokeMain}
            strokeWidth="2.5"
          />
          <path
            d="M48 118 C82 114, 134 114, 166 130 C150 138, 108 136, 48 124 Z"
            fill="#3F3F46"
            stroke={strokeMain}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="98" cy="54" r="4" fill={brandColor} />
          <path d="M98 58 L98 116" stroke="#52525B" strokeWidth="1.5" strokeDasharray="3 3" />
        </svg>
      );
    case 'jacket':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="166" rx="54" ry="8" fill="#E5E7EB" />
          <path
            d="M72 44 L44 66 L52 138 L70 138 L70 156 L130 156 L130 138 L148 138 L156 66 L128 44 L100 52 Z"
            fill="#D4D4D8"
            stroke={strokeMain}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="100" y1="52" x2="100" y2="156" stroke={strokeMain} strokeWidth="2.2" />
          <line x1="70" y1="80" x2="130" y2="80" stroke={strokeMain} strokeWidth="1.5" opacity="0.45" />
          <line x1="70" y1="108" x2="130" y2="108" stroke={strokeMain} strokeWidth="1.5" opacity="0.45" />
          <line x1="70" y1="134" x2="130" y2="134" stroke={strokeMain} strokeWidth="1.5" opacity="0.45" />
        </svg>
      );
    case 'bucket':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="162" rx="48" ry="8" fill="#E5E7EB" />
          <path d="M62 66 L138 66 L130 156 L70 156 Z" fill={fillSoft} stroke={strokeMain} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="57" y="56" width="86" height="12" rx="4" fill="#F9FAFB" stroke={strokeMain} strokeWidth="2.5" />
          <rect x="65" y="96" width="70" height="22" fill={brandColor} opacity="0.9" />
          <path d="M68 62 C68 30, 132 30, 132 62" fill="none" stroke={strokeMain} strokeWidth="2.2" />
        </svg>
      );
    case 'roller':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="166" rx="44" ry="7" fill="#E5E7EB" />
          <rect x="54" y="46" width="84" height="32" rx="10" fill={fillSoft} stroke={strokeMain} strokeWidth="2.5" />
          <path d="M138 62 L148 62 L148 92 L100 104 L100 120" fill="none" stroke={strokeMain} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="91" y="120" width="18" height="40" rx="6" fill={brandColor} stroke={strokeMain} strokeWidth="2.2" />
        </svg>
      );
    case 'putty':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="160" rx="52" ry="8" fill="#E5E7EB" />
          <rect x="56" y="76" width="88" height="78" rx="8" fill={fillSoft} stroke={strokeMain} strokeWidth="2.5" />
          <rect x="52" y="64" width="96" height="14" rx="4" fill={fillMid} stroke={strokeMain} strokeWidth="2.5" />
          <rect x="58" y="106" width="84" height="14" fill={brandColor} opacity="0.88" />
          <path d="M138 56 L158 38 L168 48 L148 66 Z" fill="#D1D5DB" stroke={strokeMain} strokeWidth="2" />
        </svg>
      );
    case 'varnish':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="162" rx="42" ry="7" fill="#E5E7EB" />
          <rect x="66" y="54" width="68" height="102" rx="6" fill="#FEF3C7" stroke={strokeMain} strokeWidth="2.5" />
          <rect x="74" y="46" width="52" height="8" rx="2" fill={fillMid} stroke={strokeMain} strokeWidth="2" />
          <rect x="68" y="88" width="64" height="26" fill={brandColor} opacity="0.85" />
        </svg>
      );
    case 'diagnostic':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="166" rx="46" ry="7" fill="#E5E7EB" />
          <rect x="60" y="38" width="80" height="118" rx="14" fill="#1F2937" stroke={strokeMain} strokeWidth="2.5" />
          <rect x="70" y="52" width="60" height="44" rx="6" fill="#FFFFFF" />
          <polyline points="76,78 86,78 92,64 100,84 108,70 116,74 124,74" fill="none" stroke={brandColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="84" cy="118" r="6" fill={brandColor} />
          <circle cx="116" cy="118" r="6" fill="#4B5563" />
          <rect x="82" y="134" width="36" height="6" rx="3" fill="#4B5563" />
        </svg>
      );
    case 'wheel':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="164" rx="48" ry="8" fill="#E5E7EB" />
          <circle cx="100" cy="98" r="54" fill="#27272A" stroke={strokeMain} strokeWidth="2.5" />
          <circle cx="100" cy="98" r="34" fill="#F9FAFB" stroke={strokeMain} strokeWidth="2.2" />
          <circle cx="100" cy="98" r="10" fill={brandColor} />
          <line x1="100" y1="64" x2="100" y2="88" stroke={strokeMain} strokeWidth="4" />
          <line x1="100" y1="108" x2="100" y2="132" stroke={strokeMain} strokeWidth="4" />
          <line x1="66" y1="98" x2="90" y2="98" stroke={strokeMain} strokeWidth="4" />
          <line x1="110" y1="98" x2="134" y2="98" stroke={strokeMain} strokeWidth="4" />
        </svg>
      );
    case 'engine':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="162" rx="52" ry="8" fill="#E5E7EB" />
          <rect x="52" y="64" width="96" height="80" rx="12" fill={fillSoft} stroke={strokeMain} strokeWidth="2.5" />
          <circle cx="84" cy="104" r="20" fill={fillMid} stroke={strokeMain} strokeWidth="2.5" />
          <circle cx="84" cy="104" r="7" fill={brandColor} />
          <circle cx="122" cy="104" r="14" fill={fillMid} stroke={strokeMain} strokeWidth="2.5" />
          <circle cx="122" cy="104" r="5" fill={strokeMain} />
          <rect x="74" y="48" width="52" height="16" rx="4" fill="#D1D5DB" stroke={strokeMain} strokeWidth="2.2" />
        </svg>
      );
    case 'battery':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <ellipse cx="100" cy="162" rx="54" ry="8" fill="#E5E7EB" />
          <rect x="48" y="64" width="104" height="86" rx="10" fill="#27272A" stroke={strokeMain} strokeWidth="2.5" />
          <rect x="64" y="52" width="16" height="12" rx="2" fill={brandColor} stroke={strokeMain} strokeWidth="2" />
          <rect x="120" y="52" width="16" height="12" rx="2" fill="#9CA3AF" stroke={strokeMain} strokeWidth="2" />
          <rect x="60" y="92" width="80" height="26" rx="4" fill="#FFFFFF" />
          <path d="M98 97 L92 106 L100 106 L96 114 L108 103 L100 103 Z" fill={brandColor} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#F3F4F6" />
          <rect x="54" y="54" width="92" height="92" rx="18" fill={fillSoft} stroke={strokeMain} strokeWidth="2.2" />
          <circle cx="100" cy="100" r="20" fill={brandColor} opacity="0.16" />
          <circle cx="100" cy="100" r="8" fill={brandColor} />
        </svg>
      );
  }
}

export function ProductVisual({
  imageUrl,
  visualPreset,
  alt,
  brandColor,
  className = '',
  muted = false,
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const showImage = Boolean(imageUrl && imageUrl.trim().length > 0 && !imgFailed);

  return (
    <div
      className={`relative overflow-hidden bg-[#F3F4F6] select-none ${
        muted ? 'opacity-65 grayscale-[30%]' : ''
      } ${className}`}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <StudioIllustration preset={visualPreset} brandColor={brandColor} />
      )}
    </div>
  );
}
