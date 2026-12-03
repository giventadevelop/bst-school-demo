import Link from 'next/link';
import type { ReactNode } from 'react';
import { SchoolPageJump } from '@/components/school/SchoolPageJump';
import { schoolListTargetHref, type SchoolListTarget } from '@/components/school/listQuery';
import { PUBLIC_RIBBON_IMAGE } from '@/lib/publicRibbonImage';

export { schoolListHref, type SchoolListTarget } from '@/components/school/listQuery';

/** Shared, server-safe building blocks. Visuals come from school-ds.css (Direction A). */

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`wrap ${className}`}>{children}</div>;
}

export type Crumb = { label: string; href?: string };

function CrumbChevron() {
  return (
    <svg className="crumb-sep" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function PageBanner({
  eyebrow,
  title,
  intro,
  crumbs = [],
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  crumbs?: Crumb[];
}) {
  return (
    <header className="pagehead c-blue">
      <div className="edge" aria-hidden="true" />
      <div
        className="pagehead-photo"
        aria-hidden="true"
        style={{ backgroundImage: `url("${PUBLIC_RIBBON_IMAGE}")` }}
      />
      <svg className="pagehead-wave" viewBox="0 0 1440 56" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M0 34c180 22 320-20 520-8 210 12 340 28 520 8 160-18 280-6 400 6v16H0Z" />
      </svg>
      <Container>
        <div className="pagehead-copy">
          <nav aria-label="Breadcrumb" className="crumbs">
            <ol>
              <li>
                <Link href="/">Home</Link>
              </li>
              {crumbs.map((crumb) => (
                <li key={`${crumb.href ?? ''}-${crumb.label}`}>
                  <CrumbChevron />
                  {crumb.href ? (
                    <Link href={crumb.href}>{crumb.label}</Link>
                  ) : (
                    <span aria-current="page">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          {eyebrow && <p className="kicker">{eyebrow}</p>}
          <h1 className="h2 pagehead-title">{title}</h1>
          {intro && <p className="lead">{intro}</p>}
        </div>
      </Container>
    </header>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  action,
  onDark = false,
}: {
  eyebrow?: string;
  title: string;
  action?: { href: string; label: string };
  onDark?: boolean;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className={`kicker ${onDark ? 'light' : ''}`}>{eyebrow}</p>}
        <h2 className="h2">{title}</h2>
      </div>
      {action && <TextLink href={action.href} label={action.label} onDark={onDark} />}
    </div>
  );
}

export function TextLink({ href, label, onDark = false }: { href: string; label: string; onDark?: boolean }) {
  return (
    <Link href={href} className={`btn btn-text ${onDark ? 'btn-line-light' : ''}`}>
      {label} <span aria-hidden="true">→</span>
    </Link>
  );
}

export function ButtonLink({
  href,
  children,
  variant = 'primary',
}: {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'gold' | 'outline' | 'outline-dark';
}) {
  const styles = {
    primary: 'btn-primary',
    gold: 'btn-gold',
    outline: 'btn-outline',
    'outline-dark': 'btn-line-light',
  }[variant];
  return (
    <Link href={href} className={`btn ${styles}`}>
      {children} <span aria-hidden="true">→</span>
    </Link>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: { href: string; label: string } }) {
  return (
    <div className="panel c-gold">
      <p className="h5">{title}</p>
      {hint && <p className="body mt-2">{hint}</p>}
      {action && (
        <div className="mt-4">
          <TextLink href={action.href} label={action.label} />
        </div>
      )}
    </div>
  );
}

export function NotFoundBlock({ what, backHref, backLabel }: { what: string; backHref: string; backLabel: string }) {
  return (
    <Container className="py-20">
      <EmptyState
        title={`We couldn't find that ${what}.`}
        hint="It may have been moved or unpublished."
        action={{ href: backHref, label: backLabel }}
      />
    </Container>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

const CARD_COLOURS = ['c-blue', 'c-gold', 'c-plum', 'c-green', 'c-teal', 'c-orange'] as const;

export function colourAt(index: number) {
  return CARD_COLOURS[index % CARD_COLOURS.length];
}

export function PersonCard({
  name,
  role,
  detail,
  imageUrl,
  colour = 'c-blue',
}: {
  name: string;
  role?: string;
  detail?: string;
  imageUrl?: string;
  colour?: string;
}) {
  return (
    <article className={`card stripe ${colour}`}>
      <div className="card-photo aspect-square bg-[var(--c50,#F6F6F6)]">
        {imageUrl ? (
          <img src={imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div aria-hidden className="ct flex h-full w-full items-center justify-center text-3xl font-bold">
            {initials(name) || '·'}
          </div>
        )}
      </div>
      <div className="px-4 py-4">
        <h3 className="h5">{name}</h3>
        {role && <p className="ct text-sm font-semibold">{role}</p>}
        {detail && <p className="muted text-sm">{detail}</p>}
      </div>
    </article>
  );
}

export function FeatureCard({
  href,
  title,
  summary,
  imageUrl,
  tag,
  colour = 'c-green',
}: {
  href: string;
  title: string;
  summary?: string;
  imageUrl?: string;
  tag?: string;
  colour?: string;
}) {
  return (
    <Link href={href} className={`card stripe ${colour}`} style={{ textDecoration: 'none', color: 'var(--ink)' }}>
      <div className="card-photo relative aspect-[5/4] overflow-hidden" style={{ background: 'var(--mist)' }}>
        {imageUrl ? (
          <img src={imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="ph ph-green absolute inset-0" />
        )}
        {tag && <span className="tag t-solid absolute left-3 top-3">{tag}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="h5">{title}</h3>
        {summary && <p className="body line-clamp-3 text-[15px] leading-6">{summary}</p>}
        <span className="btn btn-text mt-auto">Read more <span aria-hidden="true">→</span></span>
      </div>
    </Link>
  );
}

export function parseDate(value?: string | null): Date | null {
  if (!value?.trim()) return null;
  const date = new Date(value.includes('T') ? value : `${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value?: string | null): string {
  const date = parseDate(value);
  if (!date) return value || '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function DateBadge({ value, colour = 'c-red' }: { value?: string | null; colour?: string }) {
  const date = parseDate(value);
  return (
    <div aria-hidden className={`date ${colour}`}>
      <b>{date ? date.getDate() : '–'}</b>
      <span>{date ? date.toLocaleDateString('en-IN', { month: 'short' }) : ''}</span>
    </div>
  );
}

export const SCHOOL_PAGE_SIZE = 8;

export function readPageParam(value?: string | string[]) {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw);
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

export function readQueryParam(value?: string | string[]) {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? '').trim();
}

function PagerArrow({ direction }: { direction: 'prev' | 'next' }) {
  const path = direction === 'prev' ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7';
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={path} />
    </svg>
  );
}

/**
 * Previous / page / next footer. Links for server pages, buttons when a client list owns the page.
 */
export function SchoolPager({
  page,
  pageSize,
  total,
  noun,
  hrefFor,
  onPage,
  list,
  emptyNote,
}: {
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  hrefFor?: (page: number) => string;
  onPage?: (page: number) => void;
  /** Plain list address. Use this from server pages so the jump box can change pages. */
  list?: SchoolListTarget;
  emptyNote?: string;
}) {
  if (total <= 0) {
    if (!emptyNote) return null;
    return (
      <div className="school-pager">
        <p className="school-pager-note">{emptyNote}</p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize + 1;
  const end = Math.min(current * pageSize, total);

  const control = (target: number, label: string, direction: 'prev' | 'next', disabled: boolean) => {
    const className = 'btn btn-outline school-pager-btn';
    const content = (
      <>
        {direction === 'prev' && <PagerArrow direction="prev" />}
        <span>{label}</span>
        {direction === 'next' && <PagerArrow direction="next" />}
      </>
    );
    if (disabled) {
      return (
        <button type="button" className={`${className} is-disabled`} disabled aria-label={label} title={label}>
          {content}
        </button>
      );
    }
    if (onPage) {
      return (
        <button type="button" className={className} aria-label={label} title={label} onClick={() => onPage(target)}>
          {content}
        </button>
      );
    }
    const href = list ? schoolListTargetHref(list, target) : hrefFor ? hrefFor(target) : `?page=${target}`;
    return (
      <Link href={href} className={className} aria-label={label} title={label}>
        {content}
      </Link>
    );
  };

  return (
    <nav className="school-pager" aria-label={`${noun} pages`}>
      <div className="school-pager-row">
        {control(current - 1, 'Previous', 'prev', current <= 1)}
        <div className="school-pager-mid">
          <p className="school-pager-info">
            Page <strong>{current}</strong> of <strong>{totalPages}</strong>
          </p>
          {totalPages > 1 && (
            <SchoolPageJump
              current={current}
              totalPages={totalPages}
              list={list}
              {...(onPage ? { onPage } : {})}
            />
          )}
        </div>
        {control(current + 1, 'Next', 'next', current >= totalPages)}
      </div>
      <p className="school-pager-count">
        Showing <strong>{start}</strong> to <strong>{end}</strong> of <strong>{total}</strong> {noun}
      </p>
    </nav>
  );
}

/** Inner-page banner plus a padded wrap. Safe inside or outside the school shell. */
export function SchoolPageFrame({
  eyebrow,
  title,
  intro,
  crumbs = [],
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  crumbs?: Crumb[];
  children: ReactNode;
}) {
  return (
    <div className="school-theme theme-a site">
      <PageBanner eyebrow={eyebrow} title={title} intro={intro} crumbs={crumbs} />
      <Container className="py-12 sm:py-16">
        <div className="school-legacy">{children}</div>
      </Container>
    </div>
  );
}

/** Body of a school content record, with an optional lead image shown in full. */
export function Article({ summary, body, imageUrl }: { summary?: string; body?: string; imageUrl?: string }) {
  const text = body?.trim() || summary?.trim() || '';
  return (
    <Container className="py-12 sm:py-16">
      <div className={`grid gap-10${imageUrl ? ' lg:grid-cols-[minmax(0,1fr)_minmax(16rem,32rem)] lg:items-start' : ''}`}>
        <div>
          {text ? (
            <div className="sch-prose">{text}</div>
          ) : (
            <p className="muted">Details for this page have not been published yet.</p>
          )}
        </div>
        {imageUrl && (
          <div className="w-full">
            <img src={imageUrl} alt="" className="h-auto w-full rounded-lg object-contain" />
          </div>
        )}
      </div>
    </Container>
  );
}
