import type { ReactNode } from "react";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <span className="text-2xl font-bold text-white">🎟️ TicketHub</span>
        <div>
          <h2 className="text-4xl font-bold leading-tight text-white">
            Concerts, conferences, sports and theatre.
          </h2>
          <p className="mt-4 max-w-md text-indigo-100">
            Find what is on, grab your seats in seconds and manage every booking in one place.
          </p>
        </div>
        <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-white/10" />
      </div>
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <span className="mb-8 block text-xl font-bold text-indigo-600 lg:hidden">🎟️ TicketHub</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 mb-8 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
