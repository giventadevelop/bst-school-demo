import { FocusGroupsList } from '@adwiise/site-features/focus-groups';
import SiteFeaturesUI from '@/components/site-features/SiteFeaturesUI';
import { sfBackend } from '@/lib/site-features/backend';
import '@adwiise/site-features/styles.css';
import '@/styles/site-features-theme.css';
import { SchoolPageFrame } from '@/components/school/ui';

export const dynamic = 'force-dynamic';

export default async function FocusGroupsPage() {
  // Data, search and paging: @adwiise/site-features/focus-groups
  return (
    <SchoolPageFrame
      eyebrow="Community circles"
      title="Focus Groups"
      intro="Explore our specialized groups and their upcoming activities."
      crumbs={[{ label: 'Focus Groups' }]}
    >
      <SiteFeaturesUI><FocusGroupsList backend={sfBackend} /></SiteFeaturesUI>
    </SchoolPageFrame>
  );
}
