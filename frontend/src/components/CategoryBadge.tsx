import type { Category } from "../types";

const styles: Record<Category, string> = {
  concert: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200",
  conference: "bg-sky-50 text-sky-700 ring-sky-200",
  sports: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  theatre: "bg-amber-50 text-amber-700 ring-amber-200",
};

const icons: Record<Category, string> = {
  concert: "🎸",
  conference: "🎤",
  sports: "🏟️",
  theatre: "🎭",
};

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${styles[category]}`}>
      <span aria-hidden>{icons[category]}</span>
      {category}
    </span>
  );
}
