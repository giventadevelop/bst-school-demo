import type { Metadata } from 'next';
import { SponsorDetailPage, sponsorMetadata } from '@adwiise/site-features/sponsors';
import SiteFeaturesUI from '@/components/site-features/SiteFeaturesUI';
import { sfBackend } from '@/lib/site-features/backend';
import '@adwiise/site-features/styles.css';
import '@/styles/site-features-theme.css';
import { SchoolPageFrame } from '@/components/school/ui';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return sponsorMetadata(sfBackend, params);
}

/** /sponsors/[id]: data and layout come from @adwiise/site-features/sponsors. */
export default function Page({ params }: { params: Params }) {
  return (
    <SchoolPageFrame
      eyebrow="BST School partners"
      title="Our Sponsors"
      crumbs={[{ label: 'Our Sponsors', href: '/sponsors' }, { label: 'Sponsor' }]}
    >
      <SiteFeaturesUI>
        <SponsorDetailPage params={params} backend={sfBackend} />
      </SiteFeaturesUI>
    </SchoolPageFrame>
  );
}
