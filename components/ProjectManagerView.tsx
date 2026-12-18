'use client';

import React, { useState } from 'react';
import { Edit2, Globe, Plus, Trash2, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { ProjectDataset } from '@/lib/seed-data';
import type { Language } from '@/lib/types';

interface ProjectManagerViewProps {
  projects: Record<string, ProjectDataset>;
  activeProjectId: string;
  lang: Language;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onUpdateProject: (proj: ProjectDataset) => void;
  onCreateProjectClick: () => void;
}

export default function ProjectManagerView({
  projects,
  activeProjectId,
  lang,
  onSelectProject,
  onDeleteProject,
  onUpdateProject,
  onCreateProjectClick,
}: ProjectManagerViewProps) {
  const isEn = lang === 'en';
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDomain, setEditDomain] = useState('');
  const [editIndustry, setEditIndustry] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const projectList = Object.values(projects);

  function startEditing(proj: ProjectDataset) {
    setEditingProjId(proj.brand.id);
    setEditName(proj.brand.name);
    setEditDomain(proj.brand.domain);
    setEditIndustry(proj.brand.industry);
  }

  function handleSaveEdit(proj: ProjectDataset) {
    const updated: ProjectDataset = {
      ...proj,
      brand: {
        ...proj.brand,
        name: editName.trim() || proj.brand.name,
        domain: editDomain.trim().replace(/^https?:\/\//, '').replace(/\/$/, '') || proj.brand.domain,
        industry: editIndustry.trim() || proj.brand.industry,
      },
    };
    onUpdateProject(updated);
    setEditingProjId(null);
    setNotice(isEn ? 'Project updated successfully.' : 'Proyek berhasil diperbarui.');
    setTimeout(() => setNotice(null), 2000);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            {isEn ? 'Multi-Domain Workspace Management' : 'Manajemen Workspace Multi-Domain'}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {isEn ? 'Manage Projects' : 'Kelola Proyek'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            {isEn
              ? 'Configure, switch, or remove tracked domains, competitors, and industry settings.'
              : 'Konfigurasi, pindahkan, atau hapus domain yang dilacak, kompetitor, dan kategori industri.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProjectClick}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          {isEn ? 'Add New Project' : 'Tambah Proyek Baru'}
        </button>
      </div>

      {notice && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {projectList.map((proj) => {
          const isSelected = proj.brand.id === activeProjectId;
          const isEditing = editingProjId === proj.brand.id;

          return (
            <div
              key={proj.brand.id}
              className={`rounded-xl border bg-white p-6 space-y-4 transition-all ${
                isSelected ? 'border-blue-600 ring-1 ring-blue-600 shadow-xs' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-900 truncate">{proj.brand.name}</h2>
                    <p className="font-mono text-xs text-slate-500 truncate">{proj.brand.domain}</p>
                  </div>
                </div>
                {isSelected && (
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 whitespace-nowrap shrink-0">
                    {isEn ? 'Active' : 'Aktif'}
                  </span>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700">Nama Brand</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700">Domain</label>
                    <input
                      type="text"
                      value={editDomain}
                      onChange={(e) => setEditDomain(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700">Industri</label>
                    <input
                      type="text"
                      value={editIndustry}
                      onChange={(e) => setEditIndustry(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingProjId(null)}
                      className="rounded-md border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(proj)}
                      className="rounded-md bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Prompt</span>
                      <span className="font-mono font-semibold text-slate-900">{proj.prompts.length}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Runs</span>
                      <span className="font-mono font-semibold text-slate-900">{proj.runs.length}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">ARS Score</span>
                      <span className="font-mono font-semibold text-slate-900">{proj.staticAudit.arsBreakdown.total}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500">
                    Industri: <strong className="text-slate-700">{proj.brand.industry}</strong>
                  </p>
                  <p className="text-xs text-slate-500">
                    Kompetitor: <strong className="text-slate-700">{proj.brand.competitors.map((c) => c.name).join(', ')}</strong>
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    {!isSelected ? (
                      <button
                        type="button"
                        onClick={() => onSelectProject(proj.brand.id)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        {isEn ? 'Select Project' : 'Pilih Proyek'}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500 italic">Proyek aktif saat ini</span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditing(proj)}
                        title="Edit Proyek"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {projectList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(isEn ? `Delete project ${proj.brand.name}?` : `Hapus proyek ${proj.brand.name}?`)) {
                              onDeleteProject(proj.brand.id);
                            }
                          }}
                          title="Hapus Proyek"
                          className="rounded-md p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
