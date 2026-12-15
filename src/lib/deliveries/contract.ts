export const products = {
 A01:["Diagnóstico executivo","Síntese","Escopo","Achados","Impacto","Limites"],
 A02:["Arquitetura e AS-IS","Processo","Atores","Interfaces","Eventos","Exceções"],
 A03:["Maturidade multidimensional","Interpretação dos gaps","Confiança e limitações"],
 A04:["Riscos e controles","Exposição","Causa","Controle existente","Lacuna","Proprietário","Plano"],
 A05:["Matriz de oportunidades","Problema","Intervenção candidata","Valor","Esforço","Risco","Prioridade","Dependências"],
 A06:["Roadmap de 90 dias","Onda","Dia inicial","Dia final","Responsável","Entrega","Critério de aceite","Hipótese"],
 A07:["Business case preliminar","Cenário","Custos (R$)","Benefícios potenciais (R$)","Premissas e período","Sensibilidade","Ressalvas"],
 A08:["Plano de evidências e validação","Fonte","Qualidade","Responsável","Medições","Lacunas","Decisão de aceite"],
} as const;
export type Product=keyof typeof products;
export const codes=Object.keys(products) as Product[];
export type Body=Record<string,unknown>;
export class DeliveryError extends Error {
 constructor(message:string,readonly status=422){super(message);}
}
export function check(condition:unknown,message="Confira os campos informados.",status=422):asserts condition {
 if(!condition)throw new DeliveryError(message,status);
}
export function fields(input:unknown,names:string):asserts input is Body{
 check(input && typeof input==="object"&&!Array.isArray(input)&&Object.keys(input).every(key=>names.split(" ").includes(key)));
}
export function str(value:unknown,max=256){
 check(typeof value==="string"&&value.trim()&&value.length<=max&&!value.includes("\0"));return value.trim();
}
export function uuid(value:unknown){
 const id=str(value);check(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id));return id;
}
export function lines(code:Product,value:unknown){
 check(Array.isArray(value)&&value.length>0&&value.length<=(code==="A03"?1:30));
 return value.map(row=>{
  check(Array.isArray(row)&&row.length===products[code].length-1);
  const cells=row.map(c=>str(c,1500));
  if(code==="A06")check(cells.slice(1,3).every(c=>/^([1-9]|[1-8]\d|90)$/.test(c))&&+cells[1]<=+cells[2],"Use dias de 1 a 90 em ordem crescente.");
  if(code==="A07")check(cells.slice(1,3).every(c=>/^\d{1,11}([,.]\d{1,2})?$/.test(c)),"Informe valores positivos ou zero, sem separador de milhar.");
  return cells;
 });
}
export const cents=(s:string)=>Math.round(Number(s.replace(",","."))*100);
export type Download={bytes:Uint8Array;type:string;filename:string};
export const handoffLabels={
 design:"Desenho futuro (TO-BE)",risks:"Risco e controle",change:"Mudança e responsáveis",test:"Teste realizado e resultado",
 success:"Critério de sucesso",formula:"Fórmula do indicador",window:"Janela e frequência",quality:"Fonte e verificação da qualidade",
};
