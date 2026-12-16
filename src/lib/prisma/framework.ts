import {PROCESS_CATALOG} from "./catalog";
import {COMPANION_CATALOG} from "./companion-catalog";

export const PROFILE_VERSION="0.3-pilot-1";
type Dimension={id:string;name:string;criteria:readonly {id:string;name:string;evidence:string;anchors:readonly string[]}[]};
export const pillars:{name:string;focus:string;dimensions:readonly Dimension[]}[]=[
 {name:"Processos e governança",focus:"Direção, responsabilidades, padrões e melhoria contínua.",dimensions:PROCESS_CATALOG},
 {name:"Pessoas e controles",focus:"Competências, continuidade e capacidade de intervenção.",dimensions:COMPANION_CATALOG.slice(0,2)},
 {name:"Dados e desempenho",focus:"Dados confiáveis, indicadores reproduzíveis e benefícios verificáveis.",dimensions:COMPANION_CATALOG.slice(2,4)},
 {name:"Execução e tecnologia",focus:"Registros digitais, integrações e automação confiável.",dimensions:COMPANION_CATALOG.slice(4,6)},
 {name:"Inteligência e autonomia",focus:"Apoio à decisão, alçadas e supervisão das ações delegadas.",dimensions:COMPANION_CATALOG.slice(6,8)}
];
export const complements=pillars.slice(1).flatMap(p=>p.dimensions.flatMap(d=>d.criteria));
export const management=[
 ["A0","Inexistente","A ausência da capacidade de gestão foi comprovada."],
 ["A1","Inicial","A execução depende de pessoas-chave e de práticas informais."],
 ["A2","Repetível","A equipe repete práticas reconhecíveis com regularidade."],
 ["A3","Definido","Há padrões documentados, responsabilidades e governança definidas."],
 ["A4","Gerenciado","A gestão acompanha resultados, desempenho e riscos de forma sistemática."],
 ["A5","Otimizado","A equipe comprova os efeitos das melhorias e incorpora o aprendizado."]
] as const;
export const operational=[
 ["B0","Manual","Pessoas executam a maior parte do trabalho."],
 ["B1","Digitalizado","A equipe registra dados e atividades em meios digitais."],
 ["B2","Automatizado","Regras predefinidas executam atividades específicas."],
 ["B3","Inteligente","Modelos analisam o contexto e apoiam decisões humanas."],
 ["B4","Autônomo supervisionado","O sistema executa ações autorizadas com limites, supervisão e possibilidade de intervenção humana."]
] as const;
export const unknownAxis="NE";
export function position(a:string,b:string){
 if(!management.some(x=>x[0]===a)||!operational.some(x=>x[0]===b))return null;
 return a+" · "+b;
}
export function reading(a:string,b:string){
 const pair=position(a,b);
 if(!pair)return "Fora da matriz. Reúna evidência específica para cada eixo ainda em NE.";
 if(a==="A5"&&b==="B0")return "Gestão otimizada e execução manual. Preserve as melhorias comprovadas. Automatizar é uma decisão de valor e risco.";
 if(a==="A1"&&b==="B3")return "Um modelo apoia decisões em uma gestão ainda informal. Defina responsáveis e padrões antes de ampliar a delegação.";
 return management.find(x=>x[0]===a)![2]+" "+operational.find(x=>x[0]===b)![2];
}
export const raciLabels={r:"R · Quem executa",a:"A · Quem responde pelo resultado e aprova",c:"C · Quem é consultado",i:"I · Quem é informado"};
export type RaciRow={activity:string;r:string[];a:string;c:string[];i:string[];source:string};
export type Axis={level:string;source:string;reason:string};
export type Finding={id:string;value:number|"NE"|"NA";reason:string;source:string;required:boolean;
 measure?:{numerator:number;denominator:number;unit:string};limit:string;gap:string;action:string;owner:string;due:string};
export type Profile={version:string;universe:string;sample:string;minimum:number|null;criteria:Finding[];a:Axis;b:Axis;
 target:null|{level:string;value:string;risk:string;mandate:string};supervision:string};
export function coverage(rows:{id:string;value:Finding["value"];required:boolean;approvedNA?:boolean}[]){
 const applicable=rows.filter(row=>row.value!=="NA"||!row.approvedNA);
 const scored=applicable.filter(x=>typeof x.value==="number").length;
 return {scored,applicable:applicable.length,coverage:applicable.length?scored/applicable.length:null,
  missing:applicable.filter(x=>x.required&&typeof x.value!=="number").map(x=>x.id)};
}
export function guidance(profile:Profile,roles:RaciRow[],approved=false){
 const {a,b,target,criteria}=profile;
 const pending=coverage(criteria.map(row=>({...row,approvedNA:approved})));
 const advice:string[]=[];
 if(!position(a.level,b.level))advice.push("A08 · Recolher as evidências dos eixos em NE antes de posicionar o processo.");
 if(pending.missing.length)advice.push("A08 · Verificar os obrigatórios sem conclusão — "+pending.missing.join(", ")+".");
 if(!roles.length&&(["A0","A1"].includes(a.level)||b.level==="B4"||target?.level==="B4"))
  advice.push("A02 · Considere usar RACI para esclarecer a execução e a responsabilidade pela decisão.");
 if(["B3","B4"].includes(b.level)||["B3","B4"].includes(target?.level??""))
  advice.push("A04 · Verificar supervisão humana, alçadas e tratamento de exceções antes de ampliar o uso de modelos.");
 if(target&&target.level!==b.level)advice.push("A05 · Avaliar o valor, os riscos e a alçada para o alvo "+target.level+".");
 if(!advice.length)advice.push("Monitor · Acompanhar o efeito das mudanças no mesmo recorte.");
 return advice;
}
