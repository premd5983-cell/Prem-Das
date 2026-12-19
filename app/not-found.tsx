import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#06090f] p-6 text-slate-100">
      <div className="max-w-md rounded-2xl border border-white/15 bg-[#0b111c] p-8 text-center shadow-2xl space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="font-display text-3xl font-black tracking-wider uppercase text-white">
          Sector Not Found
        </h1>
        <p className="font-mono text-xs text-slate-300">
          The requested tactical route does not exist. Return to the main lobby to deploy.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-[#fde68a] bg-gradient-to-r from-[#f8d16a] to-[#d98a1e] px-5 py-2.5 font-display text-base font-black tracking-wider text-[#090c10] uppercase hover:brightness-105"
        >
          <ArrowLeft className="h-4 w-4" />
          Back To Lobby
        </Link>
      </div>
    </main>
  );
}
