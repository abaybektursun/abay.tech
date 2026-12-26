import Image from 'next/image';

/*
 * Optical leveling: one shared tone (grayscale, same contrast, same opacity),
 * one compact 32px row with a common center line, and heights set by visual mass
 * rather than by bounding box. The solid Apple mark is drawn smallest; the wide HPE
 * wordmark is short; the crest-over-type university marks are tallest.
 * width/height carry each file's native pixel dimensions so there is no layout shift.
 * Unlabeled; sits directly under the homepage bio.
 */
const LOGOS = [
  { src: '/logos/Apple_logo_black.svg.png', alt: 'Apple', width: 163, height: 200, className: 'h-[18px]' },
  { src: '/logos/Hewlett_Packard_Enterprise_logo.svg.png', alt: 'Hewlett Packard Enterprise', width: 479, height: 200, className: 'h-[21px]' },
  { src: '/logos/university-of-cambridge.png', alt: 'University of Cambridge', width: 224, height: 200, className: 'h-[30px]' },
  { src: '/logos/colombia_logo.png', alt: 'Columbia University', width: 291, height: 200, className: 'h-[28px]' },
] as const;

const CompanyLogos = () => {
  return (
    <ul className="flex h-[32px] items-center gap-x-6 sm:gap-x-7">
      {LOGOS.map((logo) => (
        <li key={logo.alt} className="flex items-center">
          <Image
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={logo.height}
            className={`${logo.className} w-auto object-contain grayscale contrast-[1.1] opacity-[0.55] hover:opacity-[0.9] transition-opacity duration-300 mix-blend-multiply`}
          />
        </li>
      ))}
    </ul>
  );
};

export default CompanyLogos;
