// src/app/page.tsx
import Container from '@/components/container';
import DiffuseImage from '@/components/DiffuseImage';
import RotatingText from '@/components/RotatingText';
import { ExternalLinks } from '@/components/external';
import CompanyLogos from '@/components/CompanyLogos';
import portraitImg from '../../public/images/DSC07673.jpg';

/*
 * md+: 50/50 split on the 896px track — portrait (native 3:2, uncropped) | 48px gap | intro,
 * both 424px wide on desktop. Below, one quiet row of icon links.
 * Mobile: portrait, intro, links.
 */
export default function HomePage() {
  return (
    <Container className="pt-4 sm:pt-10 pb-10">
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
        <div className="animate-fade-up">
          <div className="relative aspect-[3/2] w-full rounded-2xl overflow-hidden bg-[#F7F7F5] shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
            <DiffuseImage
              src={portraitImg}
              alt="Abay Bektursun"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 424px"
              objectFit="cover"
              objectPosition="center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[2] rounded-2xl ring-1 ring-inset ring-black/[0.05]"
            />
          </div>
        </div>

        <div className="space-y-5 animate-fade-up" style={{ animationDelay: '80ms' }}>
          <h1 className="font-display text-[22px] min-[400px]:text-[24px] sm:text-[26px] md:text-[23px] lg:text-[25px] leading-[1.2] tracking-[-0.025em] whitespace-nowrap">
            <span className="font-normal text-[#7A7974]">I&apos;m</span>{' '}
            <RotatingText />
          </h1>

          <p className="text-[15px] leading-[1.7] text-[#3B3A37] text-pretty">
            I build computer vision and AI systems. After Apple and HPE, I&apos;ve helped
            startups ship AI products and guided research teams at Cambridge and Columbia
            University. Now I search for the most useful units of computation inside
            frontier models.
          </p>

          <div className="pt-1">
            <CompanyLogos />
          </div>
        </div>
      </section>

      <div className="mt-12 animate-fade-in" style={{ animationDelay: '160ms' }}>
        <ExternalLinks />
      </div>
    </Container>
  );
}
