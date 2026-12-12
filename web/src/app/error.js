'use client';

import { RotateCw } from 'lucide-react';

export default function GlobalError({ error, reset }) {
  return (
    <div role="alert" className="py-16 px-6 flex flex-col items-center justify-center text-center">
      <img
        src="/art/empty-cinema.svg"
        alt=""
        aria-hidden="true"
        width={280}
        height={156}
        className="w-60 sm:w-72 h-auto mb-5 rounded-[14px]"
      />
      <h1 className="font-display text-xl font-bold text-[#F4F0FC]">
        Halaman gagal dimuat
      </h1>
      <p className="text-xs text-[#C6BCE0] mt-1.5 max-w-md">
        {error?.message || 'Koneksi ke server sumber sedang bermasalah. Coba muat ulang beberapa saat lagi.'}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-5 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[14px] bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white text-xs font-semibold transition-colors"
      >
        <RotateCw aria-hidden="true" className="w-3.5 h-3.5" />
        Muat ulang halaman
      </button>
    </div>
  );
}
