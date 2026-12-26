'use client';

import React, { useState } from 'react';
import { Settings, Edit3, Trash2, UserPlus, LogOut, Users, Check, Copy, Loader2 } from 'lucide-react';
import { getAvatarUrl } from '@/lib/helpers';
import { supabase } from '@/lib/supabaseClient';
import ThemeToggle from '@/components/ThemeToggle';
import CoverImage from '@/components/CoverImage';
import DeleteAccountDialog from '@/components/DeleteAccountDialog';
import AssistantBridgePanel from '@/components/AssistantBridgePanel';
import { booksLabel } from '@/lib/plurals';
import type { GoalPair } from '@/lib/goals';

function GoalControl({ label, min, max, value, onChange }: {
  label: string;
  min: number;
  max: number;
  value: number | undefined;
  onChange: (value: number) => void;
}) {
  const chosen = typeof value === 'number' && value > 0 ? value : null;
  return (
    <div>
      <div className="flex justify-between text-xs font-bold text-faint mb-1">
        <span>{label}</span>
        <span className="text-ink">{chosen == null ? 'Not set' : booksLabel(chosen)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={chosen ?? min}
        onChange={(event) => onChange(parseInt(event.target.value, 10))}
        aria-label={label}
        className="w-full accent-fill h-2 bg-sunken rounded-lg appearance-none cursor-pointer"
      />
    </div>
  );
}

interface ParentDashboardProps {
  readers: string[];
  readerAvatars: Record<string, string>;
  readerGoals: Record<string, GoalPair | undefined>;
  onOpenAvatar: (name: string) => void;
  onDeleteChild: (name: string) => void;
  onUpdateChildGoal: (child: string, type: 'daily' | 'weekly', value: number) => void;
  onAddChild: () => void;
  onShowYearReview: () => void;
  onChangePin: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onDeleteAccountData: () => void;
  onLogout: () => void;
  onExitParentMode: () => void;
  preview?: boolean;
}

export default function ParentDashboard({
  readers, readerAvatars, readerGoals,
  onOpenAvatar, onDeleteChild, onUpdateChildGoal, onAddChild,
  onShowYearReview, onChangePin, onExportJson, onExportCsv, onDeleteAccountData, onLogout, onExitParentMode,
  preview = false,
}: ParentDashboardProps) {
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleInvite = async () => {
    setInviteLoading(true);
    setInviteError('');
    const { data, error } = await supabase.rpc('create_household_invite');
    setInviteLoading(false);
    if (error || !data) { setInviteError('Could not create an invite. Please try again.'); return; }
    setInviteCode(data as string);
  };
  const copyCode = () => {
    if (!inviteCode) return;
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
      <div className="animate-in fade-in zoom-in-95 duration-300 pb-20">
          <div className="flex items-center gap-4 py-6 mb-4">
             <div className="w-12 h-12 rounded-2xl bg-fill flex items-center justify-center text-on-fill"><Settings size={24} /></div>
             <div><h1 className="text-2xl font-extrabold text-ink tracking-tight">Parent&apos;s Corner</h1><p className="text-xs text-muted font-bold uppercase tracking-widest">Admin Dashboard</p></div>
          </div>
          <div className="space-y-6">
              <section className="bg-surface p-6 rounded-[2.5rem] border border-line shadow-sm">
                  <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-2">Appearance</h3>
                  <p className="text-sm text-muted font-medium mb-4">Auto follows this device. Dark is tuned for story time.</p>
                  <ThemeToggle />
              </section>
              <section className="bg-surface p-6 rounded-[2.5rem] border border-line shadow-sm">
                  <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">Family Goals & Profiles</h3>
                  <div className="space-y-6">
                      {readers.map(kid => (
                          <div key={kid} className="p-4 bg-canvas rounded-3xl border border-line">
                              <div className="flex items-center justify-between mb-4">
                                  <div className="flex items-center gap-3">
                                      <button onClick={() => onOpenAvatar(kid)} className="relative group" aria-label={`Change ${kid}'s avatar`}><CoverImage src={getAvatarUrl(kid, readerAvatars)} alt="" className="w-10 h-10 rounded-full bg-surface shadow-sm object-cover" /><div className="absolute inset-0 bg-black/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><Edit3 size={12} className="text-on-solid" /></div></button>
                                      <span className="font-bold text-ink text-lg">{kid}</span>
                                  </div>
                                  {readers.length > 0 && kid !== readers[readers.length - 1] && <button onClick={() => onDeleteChild(kid)} className="p-2 text-faint hover:text-danger hover:bg-danger-soft rounded-full transition-all" aria-label={`Remove ${kid}`}><Trash2 size={18} /></button>}
                              </div>
                              {readers.length > 0 && kid !== readers[readers.length - 1] && (
                                <div className="space-y-3 pl-14">
                                  <GoalControl label="Daily goal" min={1} max={10} value={readerGoals[kid]?.daily} onChange={(value) => onUpdateChildGoal(kid, 'daily', value)} />
                                  <GoalControl label="Weekly goal" min={5} max={50} value={readerGoals[kid]?.weekly} onChange={(value) => onUpdateChildGoal(kid, 'weekly', value)} />
                                </div>
                              )}
                          </div>
                      ))}
                      <button onClick={onAddChild} className="w-full py-4 border-2 border-dashed border-line-strong rounded-2xl text-faint font-bold flex items-center justify-center gap-2 hover:border-line-strong hover:text-muted transition-all active:scale-95"><UserPlus size={18} /><span>Add Child</span></button>
                  </div>
              </section>
              <button
                  onClick={onShowYearReview}
                  className="w-full py-3.5 bg-year text-on-solid font-bold rounded-2xl shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                  ✨ {new Date().getFullYear()} Year in Books
              </button>

              <section className="bg-surface p-6 rounded-[2.5rem] border border-line shadow-sm">
                  <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">Household</h3>
                  {inviteCode ? (
                      <div className="p-4 bg-good-soft border border-good-line rounded-2xl">
                          <p className="text-xs font-bold text-good mb-2">Share this code with your partner — it expires in 7 days.</p>
                          <div className="flex items-center gap-2">
                              <div className="flex-1 bg-surface border border-good-line rounded-xl py-3 text-center font-mono-tabular font-extrabold text-2xl tracking-[0.3em] text-ink">{inviteCode}</div>
                              <button onClick={copyCode} className="w-12 h-12 rounded-xl bg-fill text-on-fill flex items-center justify-center active:scale-95 transition-transform shrink-0" aria-label={copied ? 'Copied' : 'Copy invite code'}>{copied ? <Check size={18} /> : <Copy size={18} />}</button>
                          </div>
                          <p className="text-[11px] text-muted font-medium mt-2">When they sign up, they tap “Joining a family? Enter a code.”</p>
                      </div>
                  ) : (
                      <button onClick={handleInvite} disabled={inviteLoading} className="w-full py-3 bg-sunken text-ink font-bold rounded-xl text-sm hover:bg-sunken transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                          {inviteLoading ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />} Invite a partner
                      </button>
                  )}
                  {inviteError && <p className="text-danger text-xs font-bold mt-2">{inviteError}</p>}
              </section>

              <AssistantBridgePanel preview={preview} />

              <section className="bg-surface p-6 rounded-[2.5rem] border border-line shadow-sm">
                  <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">System</h3>
                  <button onClick={onChangePin} className="w-full py-3 bg-sunken text-ink font-bold rounded-xl text-sm hover:bg-sunken transition-colors mb-2">Change Parent PIN</button>
                  <button onClick={onLogout} className="w-full py-3 bg-sunken text-ink font-bold rounded-xl text-sm hover:bg-sunken transition-colors">Log Out</button>
              </section>
              <section className="bg-surface p-6 rounded-[2.5rem] border border-danger-line shadow-sm">
                  <h3 className="text-[10px] font-extrabold tracking-widest text-danger uppercase mb-2">Your data</h3>
                  <p className="text-sm text-muted font-medium mb-4">Export is a copy of your books and reading logs. Delete is separate from log out.</p>
                  <button onClick={() => setDeleteOpen(true)} className="w-full py-3 bg-sunken text-ink font-bold rounded-xl text-sm mb-2">Export my data</button>
                  <button onClick={() => setDeleteOpen(true)} className="w-full py-3 bg-danger-soft text-danger font-bold rounded-xl text-sm">Delete account data</button>
              </section>
              {deleteOpen && (
                <DeleteAccountDialog
                  onClose={() => setDeleteOpen(false)}
                  onExportJson={onExportJson}
                  onExportCsv={onExportCsv}
                  onConfirmDelete={() => { setDeleteOpen(false); onDeleteAccountData(); }}
                />
              )}
              <button onClick={onExitParentMode} className="w-full py-4 bg-fill text-on-fill font-bold rounded-[2rem] shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-transform"><LogOut size={18} /><span>Exit Parent Mode</span></button>
          </div>
      </div>
  );
}
