import Container from '@/components/container';
import { AppsShowcaseGrid } from './AppsShowcaseGrid';

export default function AppsPage() {
  return (
    <Container>
      <div className="pt-2 md:pt-6 pb-8">
        <h1 className="sr-only">Apps</h1>
        <AppsShowcaseGrid />
      </div>
    </Container>
  );
}
