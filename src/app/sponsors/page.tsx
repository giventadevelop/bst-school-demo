import { SponsorsList } from '@adwiise/site-features/sponsors';
import SiteFeaturesUI from '@/components/site-features/SiteFeaturesUI';
import { sfBackend } from '@/lib/site-features/backend';
import '@adwiise/site-features/styles.css';
import '@/styles/site-features-theme.css';
import { SchoolPageFrame } from '@/components/school/ui';

export const dynamic = 'force-dynamic';

/** /sponsors: data, search and paging come from @adwiise/site-features/sponsors. */
export default function SponsorsPage() {
  return (
    <SchoolPageFrame
      eyebrow="BST School partners"
      title="Our Sponsors"
      intro="Meet the organizations that support our community initiatives."
      crumbs={[{ label: 'Our Sponsors' }]}
    >
      <SiteFeaturesUI><SponsorsList backend={sfBackend} /></SiteFeaturesUI>
    </SchoolPageFrame>
  );
}
