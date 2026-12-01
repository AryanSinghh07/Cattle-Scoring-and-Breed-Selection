"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useUnreadReplies } from "@/lib/unread";
import { BellIcon, CameraIcon, CowIcon, HelpIcon, HomeIcon } from "./icons";

type Labels = { main: string; home: string; analyze: string; animals: string; reminders: string; help: string; newReply: string };
type Props = { lang: string; labels: Labels };

/** Phone navigation. Like DesktopNav, it renders without a highlight until the path is known. */
export function BottomNav(props: Props) {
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
    { href: `/${lang}`, label: labels.home, Icon: HomeIcon, exact: true },
    { href: `/${lang}/analyze`, label: labels.analyze, Icon: CameraIcon },
    { href: `/${lang}/animals`, label: labels.animals, Icon: CowIcon },
    { href: `/${lang}/reminders`, label: labels.reminders, Icon: BellIcon },
    { href: `/${lang}/help`, label: labels.help, Icon: HelpIcon },
  ];

  return (
    <nav
      aria-label={labels.main}
      className="sticky bottom-0 z-10 grid grid-cols-5 border-t border-line bg-surface px-1 pb-[max(10px,env(safe-area-inset-bottom))] pt-1.5"
    >
      {items.map(({ href, label, Icon, exact }) => {
        const active = pathname != null && (exact ? pathname === href : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-13 flex-col items-center justify-center gap-0.5 text-[13px] ${
              active ? "font-bold text-forest" : "font-semibold text-muted"
            }`}
          >
            <span className="relative">
              <Icon />
              {href.endsWith("/help") && unread > 0 && (
                <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full border-2 border-surface bg-[#c2410c]" />
              )}
            </span>
            {label}
            {href.endsWith("/help") && unread > 0 && <span className="sr-only"> ({labels.newReply})</span>}
          </Link>
        );
      })}
    </nav>
  );
}
