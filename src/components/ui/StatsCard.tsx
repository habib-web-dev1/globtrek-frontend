import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

export default function StatsCard({
  title,
  value,
  icon: Icon,
  tone,
  caption,
  href,
}: {
  title: string;
  value: string;
  icon: LucideIcon;
  tone: string;
  caption: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="admin-panel group p-4 sm:p-5 hover:border-blue-300! transition-colors"
    >
      <div className="flex items-center justify-between">
        <span className={`size-10 rounded-xl grid place-items-center ${tone}`}>
          <Icon size={20} />
        </span>
        <ArrowUpRight
          size={18}
          className="text-slate-400 group-hover:text-blue-700"
        />
      </div>
      <h2 className="mt-4 text-sm font-semibold text-slate-600">{title}</h2>
      <p className="mt-1 font-extrabold text-[clamp(1.25rem,2.4vw,2rem)] tracking-tight tabular-nums wrap-anywhere">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500 leading-relaxed">{caption}</p>
    </Link>
  );
}
