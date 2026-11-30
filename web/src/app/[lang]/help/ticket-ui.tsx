import type { Dictionary } from "@/i18n";
import { HELPLINE } from "@/lib/health";
import type { Category, Status } from "@/lib/tickets";

type T = Dictionary["tickets"];

const STATUS_STYLE: Record<Status, string> = {
  open: "bg-soil-soft text-soil",
  answered: "bg-forest-soft text-forest-dark",
  closed: "bg-[#ece8df] text-muted",
};

export function StatusChip({ status, t }: { status: Status; t: T }) {
  return <span className={`rounded-full px-3 py-0.5 text-[13px] font-bold ${STATUS_STYLE[status]}`}>{t[`status_${status}`]}</span>;
}

export const categoryLabel = (c: Category, t: T) => t[`cat_${c}`];

/** "Call your vet" banner for health questions and the help page. */
export function VetNotice({ text, t }: { text: string; t: T }) {
  return (
    <div className="flex flex-col gap-3 rounded-card border-2 border-[#f4b9a0] bg-[#fff4ee] p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
      <p className="text-[15px] font-semibold text-[#9a3412]">{text}</p>
      <a href={`tel:${HELPLINE.number}`}
        className="flex min-h-12 shrink-0 items-center justify-center rounded-control bg-[#9a3412] px-5 font-bold text-white no-underline hover:bg-[#7c2d12]">
        {t.callHelpline}
      </a>
    </div>
  );
}
