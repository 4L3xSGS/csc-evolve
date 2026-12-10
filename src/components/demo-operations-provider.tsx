"use client";
import { createContext, useContext, useMemo, useState, type ReactNode, type Dispatch, type SetStateAction } from "react";
import { demoInitiatives, demoProcesses, type Initiative, type ProcessRecord } from "@/lib/operations";

import type { PrismaAssessment } from "@/lib/prisma-process";

type DemoOperationsContextValue = {
  prismaAssessments: PrismaAssessment[];
  savePrismaAssessment: (assessment: PrismaAssessment) => void;
  processes: ProcessRecord[];
  setProcesses: Dispatch<SetStateAction<ProcessRecord[]>>;
  initiatives: Initiative[];
  setInitiatives: Dispatch<SetStateAction<Initiative[]>>;
  getProcessName: (id: string) => string;
};
const DemoOperationsContext = createContext<DemoOperationsContextValue | null>(null);

/** Ephemeral, per-tab demo state only. Never stores or transmits real organizational data. */
export function DemoOperationsProvider({ children }: { children: ReactNode }) {
  const [processes, setProcesses] = useState<ProcessRecord[]>(() => demoProcesses.map(p => ({ ...p })));
  const [initiatives, setInitiatives] = useState<Initiative[]>(() => demoInitiatives.map(i => ({ ...i })));
  const [prismaAssessments, setPrismaAssessments] = useState<PrismaAssessment[]>([]);
  const value = useMemo(() => ({
    processes, setProcesses, initiatives, setInitiatives, prismaAssessments,
    savePrismaAssessment: (assessment: PrismaAssessment) => setPrismaAssessments(old => [assessment, ...old.filter(item => item.processId !== assessment.processId)]),
    getProcessName: (id: string) => processes.find(p => p.id === id)?.name ?? "Processo não encontrado",
  }), [processes, initiatives, prismaAssessments]);
  return <DemoOperationsContext.Provider value={value}>{children}</DemoOperationsContext.Provider>;
}
export function useDemoOperations() {
  const context = useContext(DemoOperationsContext);
  if (!context) throw new Error("DemoOperationsProvider is required");
  return context;
}
