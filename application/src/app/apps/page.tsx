import Container from '@/components/container';
import { AppsShowcaseGrid } from './AppsShowcaseGrid';

export default function AppsPage() {
  return (
    <Container>
      <div className="pt-2 md:pt-6 pb-8">
        <header className="max-w-[60ch] mb-12 animate-fade-up">
          <h1 className="font-display font-medium text-[34px] sm:text-[42px] leading-[1.06] tracking-[-0.03em] text-neutral-950">
            Apps
          </h1>
          <p className="mt-3 text-[15.5px] leading-[1.68] text-[#575652]">
            Personal software, native macOS and iOS tools, and interactive frameworks built outside research.
          </p>
        </header>

        <AppsShowcaseGrid />
      </div>
    </Container>
  );
}
