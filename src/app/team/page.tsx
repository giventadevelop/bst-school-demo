import { ExecutiveTeam } from '@adwiise/site-features/team';
import { SchoolPageFrame } from '@/components/school/ui';
import SiteFeaturesUI from '@/components/site-features/SiteFeaturesUI';
import { sfBackend } from '@/lib/site-features/backend';
import '@adwiise/site-features/styles.css';
import '@/styles/site-features-theme.css';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Our Team' };

export default function TeamPage() {
  return (
    <SchoolPageFrame eyebrow="Leadership" title="Our Team" crumbs={[{ label: 'Our Team' }]}>
      <SiteFeaturesUI>
        <ExecutiveTeam
          backend={sfBackend}
          intro="Meet the dedicated people working together to make a positive impact in our community."
          placeholderImage="/images/user_profile_loading.webp"
        />
      </SiteFeaturesUI>
    </SchoolPageFrame>
  );
}
