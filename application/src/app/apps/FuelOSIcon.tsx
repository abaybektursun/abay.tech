'use client';

import DiffuseImage from '@/components/DiffuseImage';

export default function FuelOSIcon() {
  return (
    <div
      className="relative transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [transform:translateZ(0)] group-hover:[transform:translateZ(28px)]"
      style={{
        width: '104px',
        height: '104px',
        transformStyle: 'preserve-3d',
      }}
    >
      <div
        aria-hidden
        className="absolute left-[10%] right-[10%] -bottom-2.5 h-3 rounded-full blur-md bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ transform: 'translateZ(-24px)' }}
      />

      <div className="relative w-full h-full rounded-[24%] overflow-hidden ring-1 ring-black/[0.06] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.16)]">
        <DiffuseImage
          src="/images/fuelos-icon.png"
          alt="fuelOS"
          fill
          sizes="104px"
          imgClassName="object-cover"
          priority={false}
        />

        <div
          aria-hidden
          className="absolute inset-0 z-[2] opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none"
        >
          <div
            className="absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(60% 50% at 28% 18%, rgba(255,255,255,0.4), transparent 70%)',
            }}
          />
          <div
            className="absolute inset-0 rounded-[24%]"
            style={{
              boxShadow:
                'inset 0 1px 0 0 rgba(255,255,255,0.55), inset 0 -1px 0 0 rgba(0,0,0,0.08)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
