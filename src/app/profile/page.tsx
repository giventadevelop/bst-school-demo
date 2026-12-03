import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import ProfilePageWithLoading from '@/components/ProfilePageWithLoading';
import { Container, PageBanner } from '@/components/school/ui';

export default async function ProfilePage() {
  const { userId } = await auth();
  if (!userId) {
    redirect('/sign-in');
  }

  return (
    <>
      <PageBanner
        eyebrow="BST School account"
        title="Profile"
        intro="Manage your account information and preferences."
        crumbs={[{ label: 'Profile' }]}
      />
      <Container className="py-12 sm:py-16">
        <ProfilePageWithLoading initialUserId={userId} hidePageHeader />
      </Container>
    </>
  );
}
