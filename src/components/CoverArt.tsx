import React from 'react';
import type { CoverTheme } from '../types';

interface CoverArtProps {
  theme: CoverTheme;
  customUrl?: string;
  className?: string;
  children?: React.ReactNode;
}

const ART_MAP: Record<CoverTheme, React.ReactNode> = {
  kyoto: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="ky-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5C4B3" />
          <stop offset="55%" stopColor="#F8E1D4" />
          <stop offset="100%" stopColor="#E69A83" />
        </linearGradient>
        <linearGradient id="ky-mtn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6D4B55" />
          <stop offset="100%" stopColor="#3E2A33" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#ky-sky)" />
      <circle cx="430" cy="110" r="58" fill="#FFF3E8" opacity="0.88" />
      <path d="M0 210 Q130 140 270 195 T600 175 L600 320 L0 320 Z" fill="#9E6A6C" opacity="0.55" />
      <path d="M0 245 Q170 175 340 230 T600 205 L600 320 L0 320 Z" fill="url(#ky-mtn)" />
      {/* Subtle torii gate silhouette */}
      <g transform="translate(110, 178)" fill="#B5412F">
        <rect x="0" y="0" width="96" height="8" rx="3" />
        <rect x="8" y="18" width="80" height="6" rx="2" />
        <rect x="18" y="6" width="8" height="72" />
        <rect x="70" y="6" width="8" height="72" />
      </g>
      {/* Blossom petals */}
      <circle cx="80" cy="70" r="3" fill="#FFF" opacity="0.7" />
      <circle cx="155" cy="95" r="2.5" fill="#FFF" opacity="0.6" />
      <circle cx="240" cy="60" r="3.5" fill="#FFF" opacity="0.5" />
      <circle cx="510" cy="80" r="3" fill="#FFF" opacity="0.6" />
      <circle cx="480" cy="145" r="2" fill="#FFF" opacity="0.5" />
    </svg>
  ),
  amalfi: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="am-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8ED1CC" />
          <stop offset="55%" stopColor="#D7F1EE" />
          <stop offset="100%" stopColor="#F5E5C9" />
        </linearGradient>
        <linearGradient id="am-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#0A4E52" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#am-sky)" />
      <circle cx="165" cy="92" r="42" fill="#FFF8E1" opacity="0.9" />
      <rect x="0" y="195" width="600" height="125" fill="url(#am-sea)" />
      <path d="M0 195 Q110 110 245 148 Q315 168 380 195 Z" fill="#C97E5B" opacity="0.88" />
      <path d="M350 195 Q450 120 600 135 L600 200 Z" fill="#2A5E56" opacity="0.85" />
      {/* Cliffside village cubes */}
      <g fill="#F8EEE2">
        <rect x="440" y="152" width="22" height="18" rx="1" />
        <rect x="468" y="146" width="18" height="22" rx="1" fill="#F2D0B6" />
        <rect x="492" y="154" width="24" height="16" rx="1" fill="#E9B89A" />
        <rect x="522" y="148" width="20" height="24" rx="1" />
      </g>
      <path d="M40 245 Q120 238 200 245 M260 270 Q360 262 460 270 M110 290 Q200 284 280 290" stroke="#A7E3DC" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.45" />
    </svg>
  ),
  banff: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="bn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9BC4D2" />
          <stop offset="100%" stopColor="#E4F1F4" />
        </linearGradient>
        <linearGradient id="bn-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2A8D8F" />
          <stop offset="100%" stopColor="#16515D" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#bn-sky)" />
      <polygon points="80,210 215,75 350,210" fill="#466875" />
      <polygon points="215,75 182,112 205,120 215,108 230,122 248,112" fill="#F4F9FA" />
      <polygon points="260,210 400,62 550,210" fill="#2E4E5C" />
      <polygon points="400,62 365,104 390,112 400,98 420,114 438,104" fill="#F4F9FA" />
      <polygon points="-20,210 90,120 210,210" fill="#5D7D89" />
      <rect x="0" y="205" width="600" height="115" fill="url(#bn-lake)" />
      <polygon points="150,205 215,295 280,205" fill="#F4F9FA" opacity="0.14" />
      <polygon points="340,205 400,295 460,205" fill="#F4F9FA" opacity="0.12" />
      {/* Pine silhouettes */}
      <g fill="#193836">
        <polygon points="25,235 42,175 59,235" />
        <polygon points="52,240 68,188 84,240" />
        <polygon points="518,238 536,178 554,238" />
        <polygon points="548,242 565,190 582,242" />
      </g>
    </svg>
  ),
  lisbon: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="lb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E9A36B" />
          <stop offset="60%" stopColor="#F6CF9B" />
          <stop offset="100%" stopColor="#F9E7CB" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#lb-sky)" />
      <circle cx="300" cy="148" r="62" fill="#FFF4DA" opacity="0.82" />
      <rect x="0" y="232" width="600" height="88" fill="#365A70" />
      <path d="M0 232 Q120 185 260 218 T600 198 L600 238 L0 238 Z" fill="#B85C3A" />
      <g fill="#D97B48">
        <rect x="50" y="170" width="52" height="65" />
        <rect x="110" y="182" width="46" height="53" fill="#E6A15C" />
        <rect x="164" y="160" width="40" height="75" fill="#C45C3E" />
        <rect x="420" y="165" width="48" height="70" fill="#E6A15C" />
        <rect x="476" y="152" width="54" height="83" fill="#C45C3E" />
      </g>
      {/* Roofs */}
      <g fill="#8C3724">
        <polygon points="46,170 76,154 106,170" />
        <polygon points="160,160 184,144 208,160" />
        <polygon points="472,152 503,134 534,152" />
      </g>
      <path d="M180 264 Q300 256 420 264" stroke="#F8D9A8" strokeWidth="3" strokeLinecap="round" opacity="0.5" fill="none" />
    </svg>
  ),
  iceland: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="ic-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B3644" />
          <stop offset="60%" stopColor="#2E5E6E" />
          <stop offset="100%" stopColor="#528A8A" />
        </linearGradient>
        <linearGradient id="ic-aurora" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4FD1C5" stopOpacity="0" />
          <stop offset="35%" stopColor="#6EE7B7" stopOpacity="0.6" />
          <stop offset="70%" stopColor="#5EEAD4" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#ic-sky)" />
      <path d="M-20 120 Q150 40 310 110 T620 75 L620 155 Q420 120 260 175 T-20 155 Z" fill="url(#ic-aurora)" />
      <path d="M0 230 L120 155 L210 215 L350 138 L475 210 L600 162 L600 320 L0 320 Z" fill="#1C303A" />
      <path d="M0 265 Q180 235 340 258 T600 245 L600 320 L0 320 Z" fill="#0F1F27" />
      <circle cx="95" cy="48" r="1.8" fill="#FFF" opacity="0.8" />
      <circle cx="215" cy="36" r="1.4" fill="#FFF" opacity="0.65" />
      <circle cx="430" cy="42" r="2" fill="#FFF" opacity="0.75" />
      <circle cx="520" cy="64" r="1.3" fill="#FFF" opacity="0.6" />
    </svg>
  ),
  bali: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="ba-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4F9D8B" />
          <stop offset="100%" stopColor="#D9EED9" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#ba-sky)" />
      <circle cx="460" cy="95" r="46" fill="#FFF7D6" opacity="0.82" />
      <path d="M0 195 Q160 135 310 185 T600 155 L600 320 L0 320 Z" fill="#2A755E" />
      <path d="M0 230 Q140 195 290 225 T600 205 L600 320 L0 320 Z" fill="#1E5B48" />
      <path d="M0 265 Q180 240 360 268 T600 250 L600 320 L0 320 Z" fill="#133F32" />
      {/* Rice terrace lines */}
      <path d="M40 220 Q180 192 320 218" stroke="#6FBF96" strokeWidth="2" fill="none" opacity="0.45" />
      <path d="M240 252 Q400 225 560 246" stroke="#6FBF96" strokeWidth="2" fill="none" opacity="0.4" />
    </svg>
  ),
  patagonia: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="pt-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5D80A3" />
          <stop offset="65%" stopColor="#BDD0E0" />
          <stop offset="100%" stopColor="#F2DFCF" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#pt-sky)" />
      <polygon points="100,220 230,68 290,145 340,58 440,220" fill="#324B64" />
      <polygon points="230,68 205,112 225,118 242,102 252,115" fill="#F2F6FA" />
      <polygon points="340,58 312,108 338,116 355,96 368,112" fill="#F2F6FA" />
      <path d="M0 220 L600 220 L600 320 L0 320 Z" fill="#29526D" />
      <path d="M0 250 L190 220 L380 242 L600 222 L600 320 L0 320 Z" fill="#1E3F54" opacity="0.7" />
    </svg>
  ),
  desert: (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="ds-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D68352" />
          <stop offset="60%" stopColor="#F1BA8A" />
          <stop offset="100%" stopColor="#FCE1C3" />
        </linearGradient>
      </defs>
      <rect width="600" height="320" fill="url(#ds-sky)" />
      <circle cx="170" cy="118" r="54" fill="#FFF1DC" opacity="0.86" />
      <path d="M0 210 Q180 140 360 205 T600 180 L600 320 L0 320 Z" fill="#C4703A" />
      <path d="M0 250 Q210 185 410 245 T600 225 L600 320 L0 320 Z" fill="#9E4F26" />
      <path d="M0 282 Q150 252 310 278 T600 265 L600 320 L0 320 Z" fill="#743418" />
    </svg>
  ),
};

export const CoverArt: React.FC<CoverArtProps> = ({ theme, customUrl, className = '', children }) => {
  return (
    <div className={`relative overflow-hidden bg-[#E6E0D6] ${className}`}>
      {customUrl ? (
        <img
          src={customUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : null}
      <div className={`absolute inset-0 ${customUrl ? '-z-0' : ''}`}>{ART_MAP[theme]}</div>
      {children}
    </div>
  );
};
