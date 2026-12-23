export function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 select-none">
      {/* Scholar Seal Emblem: Mũ Trạng Nguyên & Open Book */}
      <svg
        width="40"
        height="40"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 drop-shadow-[0_1px_2px_rgba(153,27,27,0.25)] transition-transform duration-200 group-hover:scale-[1.03]"
      >
        <defs>
          <linearGradient id="tnSealBg" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C81E1E" />
            <stop offset="100%" stopColor="#8F1818" />
          </linearGradient>
          <linearGradient id="tnGold" x1="8" y1="10" x2="32" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="55%" stopColor="#FCD34D" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        {/* Rounded vermilion seal base */}
        <rect x="1.5" y="1.5" width="37" height="37" rx="10" fill="url(#tnSealBg)" />
        {/* Inner antique gold border */}
        <rect
          x="4.25"
          y="4.25"
          width="31.5"
          height="31.5"
          rx="7.5"
          stroke="#FDE68A"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Top laureate diamond ornament */}
        <path d="M20 7.7L21.3 9.3L20 10.9L18.7 9.3L20 7.7Z" fill="#FDE68A" />

        {/* Mũ Trạng Nguyên - Rear elevated crown */}
        <path
          d="M14.3 16.5V14.3C14.3 12.6 16.8 11.7 20 11.7C23.2 11.7 25.7 12.6 25.7 14.3V16.5H14.3Z"
          fill="url(#tnGold)"
        />
        {/* Mũ Trạng Nguyên - Characteristic winged tabs (cánh chuồn) */}
        <path
          d="M12.3 19.8C9.2 19.6 7.1 18.2 6.5 16.1C8.2 16.3 10.2 17.1 12.5 17.6V19.8Z"
          fill="url(#tnGold)"
        />
        <path
          d="M27.7 19.8C30.8 19.6 32.9 18.2 33.5 16.1C31.8 16.3 29.8 17.1 27.5 17.6V19.8Z"
          fill="url(#tnGold)"
        />
        {/* Mũ Trạng Nguyên - Main front cap */}
        <path
          d="M12 17.9C12 16.4 15.6 15.6 20 15.6C24.4 15.6 28 16.4 28 17.9V21.1C25.3 22.1 14.7 22.1 12 21.1V17.9Z"
          fill="#FFFBEB"
        />
        {/* Crimson headband detail */}
        <path
          d="M12.2 19.5C15 20.4 25 20.4 27.8 19.5"
          stroke="#B91C1C"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Center gold emblem pin */}
        <circle cx="20" cy="17.8" r="1.35" fill="#D97706" />

        {/* Open Book representing Tiếng Việt & learning */}
        <path
          d="M19.5 27.4C17.2 26 14.1 25.8 11.4 26.8V30.1C14.1 29.1 17.2 29.3 19.5 30.8V27.4Z"
          fill="#FFFBEB"
        />
        <path
          d="M20.5 27.4C22.8 26 25.9 25.8 28.6 26.8V30.1C25.9 29.1 22.8 29.3 20.5 30.8V27.4Z"
          fill="#FFFBEB"
        />
        {/* Subtle gold page lines */}
        <path
          d="M13 31.3C15.6 30.6 18 31 20 32.1C22 31 24.4 30.6 27 31.3"
          stroke="#FCD34D"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Two-tier editorial brand lockup */}
      <span className="flex flex-col items-start justify-center leading-none">
        <span className="font-display text-[16px] sm:text-[18px] font-bold tracking-[-0.015em] text-[#1F2421] group-hover:text-[#B91C1C] transition-colors whitespace-nowrap">
          Trạng Nguyên
        </span>
        <span className="mt-[3px] flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-[1px] w-2 bg-[#D97706]/60 hidden sm:inline-block" aria-hidden="true" />
          <span className="font-sans text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.22em] text-[#B45309]">
            Tiếng Việt
          </span>
          <span className="h-[1px] w-2 bg-[#D97706]/60 hidden sm:inline-block" aria-hidden="true" />
        </span>
      </span>
    </span>
  );
}
