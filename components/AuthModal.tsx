'use client';

import React, { useState } from 'react';
import { Key, Lock, Mail, ShieldCheck, Sparkles, User, LogOut, CheckCircle2 } from 'lucide-react';
import type { Language } from '@/lib/types';

interface UserAccount {
  name: string;
  email: string;
  role: string;
}

interface AuthModalProps {
  lang: Language;
  currentUser: UserAccount | null;
  onLogin: (user: UserAccount) => void;
  onLogout: () => void;
}

export default function AuthModal({ lang, currentUser, onLogin, onLogout }: AuthModalProps) {
  const isEn = lang === 'en';
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError(isEn ? 'Email and password are required.' : 'Email dan password wajib diisi.');
      return;
    }
    // Simulate successful login
    const user: UserAccount = {
      name: email.split('@')[0] || 'User AgentLens',
      email: email.trim(),
      role: 'Full Access (Agency Tier)',
    };
    onLogin(user);
    setNotice(isEn ? 'Logged in successfully!' : 'Berhasil masuk ke akun!');
    setTimeout(() => setNotice(null), 2500);
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError(isEn ? 'All fields are required.' : 'Semua kolom wajib diisi.');
      return;
    }
    const user: UserAccount = {
      name: name.trim(),
      email: email.trim(),
      role: 'Full Access (Agency Tier)',
    };
    onLogin(user);
    setNotice(isEn ? 'Account created successfully!' : 'Akun baru berhasil didaftarkan!');
    setTimeout(() => setNotice(null), 2500);
  }

  function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError(isEn ? 'Please enter your registered email.' : 'Masukkan email terdaftar Anda.');
      return;
    }
    setNotice(
      isEn
        ? 'Password reset link has been sent to your email.'
        : 'Tautan instruksi pemulihan password telah dikirim ke email Anda.'
    );
  }

  if (currentUser) {
    return (
      <div className="space-y-8 max-w-3xl">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            {isEn ? 'Authenticated Session' : 'Sesi Aktif Masuk'}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {isEn ? 'Account & API Settings' : 'Pengaturan Akun & API Key'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isEn ? 'Manage your credentials, subscription, and Gemini API access.' : 'Kelola kredensial, langganan, dan akses API Gemini Anda.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 font-bold text-lg">
                {currentUser.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">{currentUser.name}</h2>
                <p className="text-xs text-slate-500">{currentUser.email} · Terverifikasi</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isEn ? 'Logout' : 'Keluar'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="rounded-lg bg-slate-50 p-4 space-y-1">
              <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                {isEn ? 'License Tier' : 'Tingkat Lisensi'}
              </span>
              <p className="font-semibold text-slate-900 text-sm">{currentUser.role}</p>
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
                ? 'AgentLens communicates with Gemini securely via server-side environment variables. If you experience quota limits (429), you can configure your billing-enabled API key in AI Studio Secrets.'
                : 'AgentLens berkomunikasi dengan Gemini secara aman melalui server. Jika Anda mengalami batasan kuota (429), Anda dapat mengatur kunci API berbayar di panel Secrets AI Studio.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {authMode === 'login'
              ? (isEn ? 'Sign in to AgentLens' : 'Masuk ke AgentLens')
              : authMode === 'register'
              ? (isEn ? 'Create an Account' : 'Daftar Akun Baru')
              : (isEn ? 'Reset Password' : 'Pulihkan Kata Sandi')}
          </h1>
          <p className="text-xs text-slate-500">
            {authMode === 'login'
              ? (isEn ? 'Enter your credentials to access your workspaces' : 'Masukkan kredensial untuk mengakses workspace AEO & GEO Anda')
              : authMode === 'register'
              ? (isEn ? 'Get started with unlimited project audits & agent traces' : 'Mulai audit proyek dan trace agent tanpa batas')
              : (isEn ? 'We will send recovery instructions to your email' : 'Kami akan mengirimkan instruksi pemulihan ke email Anda')}
          </p>
        </div>

        {/* Tab Switcher */}
        {authMode !== 'forgot' && (
          <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setError(null);
                setNotice(null);
              }}
              className={`rounded-md py-2 transition-colors ${
                authMode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {isEn ? 'Sign In' : 'Masuk'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setError(null);
                setNotice(null);
              }}
              className={`rounded-md py-2 transition-colors ${
                authMode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {isEn ? 'Register' : 'Daftar'}
            </button>
          </div>
        )}

        {notice && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {error}
          </div>
        )}

        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aadi.gunawan17@gmail.com"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-pass" className="block text-xs font-medium text-slate-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('forgot');
                    setError(null);
                    setNotice(null);
                  }}
                  className="text-[11px] text-blue-600 hover:underline"
                >
                  {isEn ? 'Forgot password?' : 'Lupa password?'}
                </button>
              </div>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="login-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-medium text-white transition-colors hover:bg-blue-700"
            >
              {isEn ? 'Sign In to Dashboard' : 'Masuk ke Dashboard'}
            </button>
          </form>
        )}

        {authMode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700">
                {isEn ? 'Full Name' : 'Nama Lengkap'}
              </label>
              <div className="relative mt-1">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aadi Gunawan"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aadi.gunawan17@gmail.com"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-pass" className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="reg-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-medium text-white transition-colors hover:bg-blue-700"
            >
              {isEn ? 'Create Account & Start' : 'Daftar & Mulai Proyek'}
            </button>
          </form>
        )}

        {authMode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-700">
                Email Terdaftar
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aadi.gunawan17@gmail.com"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-medium text-white transition-colors hover:bg-blue-700"
            >
              {isEn ? 'Send Reset Link' : 'Kirim Tautan Reset Password'}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setError(null);
                  setNotice(null);
                }}
                className="text-xs text-blue-600 hover:underline"
              >
                {isEn ? '← Back to Sign In' : '← Kembali ke Masuk'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
