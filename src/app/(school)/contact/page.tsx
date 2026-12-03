import { Building2, Mail, MapPin, Phone } from 'lucide-react';
import SchoolContactForm from '@/components/school/SchoolContactForm';
import { getSchoolIdentity } from '@/lib/school/schoolIdentity';
import { Container, PageBanner } from '@/components/school/ui';

export const metadata = { title: 'Contact' };

export default async function SchoolContactPage() {
  const school = await getSchoolIdentity();
  const hasDetails = school.addressLines.length > 0 || school.phone || school.email;
  const schoolName = school.name || 'BST School';
  const label = 'block text-[13px] font-medium uppercase tracking-[.04em] muted';

  return (
    <>
      <PageBanner
        eyebrow="Get in touch"
        title="Contact the school office"
        intro="Questions about admissions, fees or school life? Write to us and the office will reply."
        crumbs={[{ label: 'Contact' }]}
      />
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_1.3fr]">
        <section aria-labelledby="contact-details">
          <h2 id="contact-details" className="h2">
            {schoolName}
          </h2>
          {hasDetails ? (
            <ul className="mt-6 space-y-5">
              <li className="c-blue flex gap-4">
                <span className="ico !mb-0 mt-0.5 shrink-0" aria-hidden="true">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <span className={label}>Organization</span>
                  <strong className="font-semibold">{schoolName}</strong>
                </div>
              </li>
              {school.addressLines.length > 0 && (
                <li className="c-gold flex gap-4">
                  <span className="ico !mb-0 mt-0.5 shrink-0" aria-hidden="true">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <address className="muted not-italic">
                    <span className={label}>Address</span>
                    {school.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </li>
              )}
              {school.phone && (
                <li className="c-plum flex gap-4">
                  <span className="ico !mb-0 mt-0.5 shrink-0" aria-hidden="true">
                    <Phone className="h-5 w-5" />
                  </span>
                  <div>
                    <span className={label}>Phone</span>
                    <a href={`tel:${school.phone.replace(/\s+/g, '')}`} className="font-semibold">
                      {school.phone}
                    </a>
                  </div>
                </li>
              )}
              {school.email && (
                <li className="c-green flex gap-4">
                  <span className="ico !mb-0 mt-0.5 shrink-0" aria-hidden="true">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <span className={label}>Email</span>
                    <a href={`mailto:${school.email}`} className="break-all font-semibold">
                      {school.email}
                    </a>
                  </div>
                </li>
              )}
            </ul>
          ) : (
            <p className="muted mt-4">Contact details have not been published yet. Please use the form.</p>
          )}
        </section>

        <section aria-labelledby="contact-form" className="card p-6 sm:p-8">
          <h2 id="contact-form" className="h3">
            Send an enquiry
          </h2>
          <SchoolContactForm />
        </section>
      </Container>
    </>
  );
}
