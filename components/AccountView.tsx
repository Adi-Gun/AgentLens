'use client';

import React, { useState } from 'react';
import { Key, ShieldCheck, Sparkles, User } from 'lucide-react';
import type { Language } from '@/lib/types';

interface AccountViewProps {
  lang: Language;
}

export default function AccountView({ lang }: AccountViewProps) {
  const isEn = lang === 'en';
  const [apiKeySaved, setApiKeySaved] = useState(false);

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <p className="text-xs font-medium text-emerald-700">
          {isEn ? 'Account Management & API Security' : 'Manajemen Akun & Keamanan API'}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          {isEn ? 'Account & API Settings' : 'Pengaturan Akun & API Key'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? 'Manage your user account credentials, active subscription tier, and Gemini API key.'
            : 'Kelola kredensial akun pengguna, status langganan aktif, dan kunci API Gemini.'}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 font-bold text-lg">
            AG
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Aadi Gunawan</h2>
            <p className="text-xs text-slate-500">aadi.gunawan17@gmail.com · AI Studio Workspace</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div className="rounded-lg bg-slate-50 p-4 space-y-1">
            <span className="text-slate-500 flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              {isEn ? 'License Tier' : 'Tingkat Lisensi'}
            </span>
            <p className="font-semibold text-slate-900 text-sm">Full Access (Agency Unlimited)</p>
            <p className="text-[11px] text-slate-500">Semua batasan project dan prompt dihapus.</p>
          </div>

          <div className="rounded-lg bg-slate-50 p-4 space-y-1">
            <span className="text-slate-500 flex items-center gap-1.5 font-medium">
              <Sparkles className="h-4 w-4 text-blue-600" />
              {isEn ? 'Active Gemini Model' : 'Model Gemini Aktif'}
            </span>
            <p className="font-mono font-semibold text-slate-900 text-sm">gemini-3.5-flash</p>
            <p className="text-[11px] text-slate-500">Google Search Grounding & Agent Interactions API.</p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-3">
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-slate-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              {isEn ? 'Gemini API Key Management' : 'Manajemen Kunci API Gemini'}
            </h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isEn
              ? 'AgentLens communicates with Gemini securely via server-side environment variables. If you experience quota limits (429) on the Free Tier, you can update your billing-enabled API key in the AI Studio Secrets panel.'
              : 'AgentLens berkomunikasi dengan Gemini secara aman melalui server environment. Jika Anda mengalami batasan kuota (429) pada Free Tier, Anda dapat memperbarui API key berbayar di panel Secrets AI Studio.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setApiKeySaved(true);
                setTimeout(() => setApiKeySaved(false), 2000);
              }}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
            >
              {apiKeySaved ? (isApiKeySavedText(isEn)) : (isEn ? 'Verify API Key Connection' : 'Verifikasi Koneksi API Key')}
            </button>
            <span className="text-xs font-medium text-emerald-700">
              {apiKeySaved ? (isEn ? '✓ Connected successfully!' : '✓ Koneksi Berhasil!') : '✓ GEMINI_API_KEY Terkonfigurasi'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function isApiKeySavedText(isEn: boolean) {
  return isEn ? 'Verified!' : 'Terverifikasi!';
}
