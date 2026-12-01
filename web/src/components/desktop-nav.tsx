"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useUnreadReplies } from "@/lib/unread";

type Labels = { main: string; home: string; analyze: string; animals: string; feed: string; breeds: string; reminders: string; help: string; newReply: string };
type Props = { lang: string; labels: Labels };

/**
 * Navigation links in the header on tablets and PCs (the phone uses the bottom bar).
 * On per-request pages (e.g. one animal) the path isn't known while prerendering,
 * so the links first render without the "current page" highlight.
 */
export function DesktopNav(props: Props) {
  return (
    <Suspense fallback={<Links {...props} pathname={null} />}>
      <CurrentLinks {...props} />
    </Suspense>
  );
}

function CurrentLinks(props: Props) {
  return <Links {...props} pathname={usePathname() || `/${props.lang}`} />;
}

function Links({ lang, labels, pathname }: Props & { pathname: string | null }) {
  const unread = useUnreadReplies(pathname);
  const items = [
    { href: `/${lang}`, label: labels.home, exact: true },
    { href: `/${lang}/analyze`, label: labels.analyze },
    { href: `/${lang}/animals`, label: labels.animals },
    { href: `/${lang}/feed`, label: labels.feed },
    { href: `/${lang}/breeds`, label: labels.breeds },
    { href: `/${lang}/reminders`, label: labels.reminders },
    { href: `/${lang}/help`, label: labels.help },
  ];
  return (
    <nav aria-label={labels.main} className="hidden items-center gap-1 md:flex">
      {items.map(({ href, label, exact }) => {
        const active = pathname != null && (exact ? pathname === href : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-[16px] no-underline transition-colors ${
              active ? "bg-forest-soft font-bold text-forest-dark" : "font-semibold text-ink hover:bg-[#ece4d4]"
            }`}
          >
            {label}
            {href.endsWith("/help") && unread > 0 && (
              <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-[#c2410c] px-1.5 text-[12px] font-bold text-white">
                {unread}<span className="sr-only"> {labels.newReply}</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
