import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { seedLeads, makeDemoLead, changeStatus, type Lead, type Status } from '@/lib/leads';
import { z } from 'zod';
interface DemoStore { leads: Lead[]; ready: boolean; add: (input: unknown) => string; status: (id: string, status: Status) => void; note: (id: string, text: string) => void; reset: () => void; }
const Context = createContext<DemoStore | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [leads, setLeads] = useState<Lead[]>(seedLeads);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const store: DemoStore = {
    leads, ready,
    add(input) { const id = `DEMO-${Date.now()}`; const lead = makeDemoLead(input, new Date().toISOString(), id); setLeads(prev => [lead, ...prev]); return id; },
    status(id, status) { setLeads(prev => prev.map(l => l.id === id ? changeStatus(l, status, new Date().toISOString()) : l)); },
    note(id, text) { const note = z.string().trim().min(1).max(500).parse(text); setLeads(prev => prev.map(l => l.id === id ? { ...l, events: [...l.events, { id: `note-${Date.now()}`, at: new Date().toISOString(), text: `Демо-заметка: ${note}` }] } : l)); },
    reset() { setLeads(seedLeads); },
  };
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useDemo() { const value = useContext(Context); if (!value) throw new Error('Демонстрационный режим недоступен'); return value; }