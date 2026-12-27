import { CircleAlert, LucideIcon, PackageOpen } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({ icon: Icon = PackageOpen, title, text, children }: { icon?: LucideIcon; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 rounded-full bg-aura-soft p-5 text-aura">
        <Icon size={36} aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <EmptyState icon={CircleAlert} title="That did not load" text={message}>
      <button className="btn-primary" onClick={retry}>Try again</button>
    </EmptyState>
  );
}

export const Skeleton = ({ className = 'h-24' }: { className?: string }) => <div className={`skeleton ${className}`} aria-hidden />;

export const ListSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => <Skeleton key={i} />)}
  </div>
);

export function Pager({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Pagination">
      <button className="btn-secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span className="text-sm text-slate-500">Page {page} of {pages}</span>
      <button className="btn-secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  );
}
