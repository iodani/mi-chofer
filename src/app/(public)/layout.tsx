import type { ReactNode } from "react";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 md:pb-0">{children}</div>
  );
}
