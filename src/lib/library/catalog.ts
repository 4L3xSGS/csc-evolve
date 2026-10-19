export type LibraryCategory = "metodologia" | "processos" | "governanca" | "melhoria";
export type LibraryEntry = Readonly<{
 id: string; title: string; summary: string; category: LibraryCategory;
 href: string; kind: "portal" | "reference"; tags: readonly string[];
}>;
export const libraryEntries: readonly LibraryEntry[] = [
 {id:"method",title:"Metodologia EVOLVE",summary:"Motor metodológico e evolução contínua de processos.",category:"metodologia",href:"/metodologia",kind:"portal",tags:["EVOLVE","framework","maturidade"]},
 {id:"processes",title:"Catálogo de processos",summary:"Explore o catálogo operacional de processos.",category:"processos",href:"/operacoes/processos",kind:"portal",tags:["processos","catálogo"]},
 {id:"initiatives",title:"Iniciativas de transformação",summary:"Consulte as iniciativas e entregas em acompanhamento.",category:"melhoria",href:"/operacoes/iniciativas",kind:"portal",tags:["iniciativas","transformação"]},
 {id:"dashboard",title:"Painel executivo",summary:"Visão executiva dos indicadores do ambiente EVOLVE.",category:"governanca",href:"/operacoes",kind:"portal",tags:["governança","indicadores"]},
];
export function searchLibrary(entries: readonly LibraryEntry[], query: string, category: LibraryCategory | "all" = "all"): readonly LibraryEntry[] {
 const q = query.trim().toLocaleLowerCase("pt-BR");
 if (q.length > 120) throw new Error("Consulta muito longa");
 return entries.filter(item => (category === "all" || item.category === category) &&
  (!q || [item.title,item.summary,item.category,...item.tags].some(text => text.toLocaleLowerCase("pt-BR").includes(q))));
}
