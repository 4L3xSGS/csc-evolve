/** Opt-in, synthetic-only Process Designer pilot. No tools or operational write actions. */
export const NEXTDROP_OBJECTIVE_ID = "nextdrop-process-designer-demo";
export const caseEvidence = [
  { ref: "nextdrop-demo-sla", title: "Diagnóstico ASSESS (simulado)", excerpt: "SLA atual de 86%; meta de 95%. Volume médio de 8.500 pacotes por dia." },
  { ref: "nextdrop-demo-capacidade", title: "Restrições operacionais (simuladas)", excerpt: "O escopo da capacidade de 1.200 pacotes/hora não foi confirmado: pode ser linha, turno ou galpão. Medir antes de investir; não interromper a operação." },
  { ref: "nextdrop-demo-piloto", title: "Plano de implantação (simulado)", excerpt: "Piloto limitado aos clientes A+B. Medir fila, leitura de pacotes e SLA por turno antes de decidir ampliar." },
] as const;
export const NEXTDROP_PLAN = {
  objective: "Desenhar um piloto de processo para elevar o SLA da NextDrop sem interromper a operação.",
  phase: "execute" as const, evidenceRefs: caseEvidence.map(e => e.ref),
  method: {goal:"model" as const,complexity:"low" as const,quantitativeDataAvailable:true}
};
export type DesignerProposal = {
  agent: "process-designer";
  model: string;
  caseLabel: "NextDrop (fictício)";
  title: string;
  steps: { action: string; check: string; sources: (typeof caseEvidence)[number][] }[];
  limitation: string;
};
function record(x: unknown): x is Record<string, unknown> { return !!x && typeof x === "object" && !Array.isArray(x); }
const bounded = (x: unknown, max: number): x is string => typeof x === "string" && !!x.trim() && x.length <= max;
const keys = (r: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(r).length === allowed.length && allowed.every(key => Object.hasOwn(r,key));

export function parseDesignerResult(value: unknown, model: string): DesignerProposal {
  if (!record(value) || !keys(value,["title","steps","limitation"]) || !bounded(value.title,140) ||
      !bounded(value.limitation,420) || !Array.isArray(value.steps) || value.steps.length < 2 || value.steps.length > 4)
    throw new Error("Invalid designer result");
  const cited = new Set();
  const steps = value.steps.map((step: unknown) => {
    if (!record(step) || !keys(step,["action","check","sources"]) || !bounded(step.action,420) ||
        !bounded(step.check,350) || !Array.isArray(step.sources) || step.sources.length < 1 ||
        step.sources.length > caseEvidence.length || new Set(step.sources).size !== step.sources.length)
      throw new Error("Invalid designer step");
    const sources = step.sources.map((n: unknown) => {
      if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > caseEvidence.length) throw new Error("Unverified reference");
      const source = caseEvidence[n-1];
      cited.add(source.ref);
      return {...source};
    });
    return {action:step.action.trim(),check:step.check.trim(),sources};
  });
  if (cited.size < 2) throw new Error("Insufficient independent references");
  return {agent:"process-designer",model,caseLabel:"NextDrop (fictício)",title:value.title.trim(),steps,limitation:value.limitation.trim()};
}

const schema = {
  type:"object",additionalProperties:false,required:["title","steps","limitation"],
  properties:{title:{type:"string"},steps:{type:"array",minItems:2,maxItems:4,
    items:{type:"object",additionalProperties:false,required:["action","check","sources"],
      properties:{action:{type:"string"},check:{type:"string"},sources:{type:"array",minItems:1,maxItems:3,items:{type:"integer",enum:[1,2,3]}}}}},
    limitation:{type:"string"}}
};
let running = false;
export class DesignerBusyError extends Error {}

export async function callSyntheticModel(port: string | undefined, model: string | undefined,
    task: { name:string; schema:object; system:string; input:object; maxTokens:number }, send = fetch) {
  if (!port || !/^[1-9][0-9]{3,4}$/.test(port) || Number(port)>65535 ||
    !model || !/^[A-Za-z0-9][A-Za-z0-9./_-]{0,79}$/.test(model)) throw new Error("Local pilot not configured");
  if (running) throw new DesignerBusyError("Local pilot is busy");
  running = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 65000);
  try {
    const response = await send("http://127.0.0.1:"+port+"/v1/chat/completions",{
      method:"POST",redirect:"error",cache:"no-store",signal:controller.signal,
      headers:{"content-type":"application/json"},
      body:JSON.stringify({model,temperature:0.15,max_tokens:task.maxTokens,
        response_format:{type:"json_schema",json_schema:{name:task.name,strict:true,schema:task.schema}},
        messages:[{role:"system",content:task.system},{role:"user",content:JSON.stringify(task.input)}]})
    });
    if (!response.ok || !response.body) { await response.body?.cancel(); throw new Error("Local model unavailable"); }
    const reader = response.body.getReader();
    let bytes=0, raw="";
    const decoder=new TextDecoder("utf-8",{fatal:true});
    try {
      while (true) {
        const item=await reader.read();
        if (item.done) break;
        bytes+=item.value.byteLength;
        if (bytes>32768) { await reader.cancel(); throw new Error("Model response too large"); }
        raw+=decoder.decode(item.value,{stream:true});
      }
    } finally { reader.releaseLock(); }
    const envelope=JSON.parse(raw+decoder.decode());
    const choice=envelope?.choices?.[0];
    if (choice?.finish_reason!=="stop" || typeof choice.message?.content!=="string") throw new Error("Incomplete model result");
    return {data:JSON.parse(choice.message.content) as unknown,model};
  } finally { clearTimeout(timeout); running = false; }
}

export async function generateNextDropProposal(port: string | undefined, model: string | undefined, send = fetch) {
  const result=await callSyntheticModel(port,model,{name:"process_designer",schema,maxTokens:640,
    system:"Você é o Process Designer consultivo. Escreva em português do Brasil. A proposta é um fluxo TO-BE, não um resumo. Em 3 etapas curtas: 1) validar a capacidade por turno; 2) testar o novo fluxo apenas nos clientes A+B sem parar a operação; 3) usar o SLA e as filas para recomendar manter, ajustar ou avaliar escala. Comece cada ação com verbo. Cada campo check deve explicar como medir ou verificar a etapa, não repetir o dado de entrada. Exemplo em outro processo: ação 'Separar itens para inspeção'; check 'Contar itens aprovados ao final do turno'. Cite uma ou mais fontes pelo número em cada etapa e pelo menos duas fontes distintas no conjunto. Não invente fatos ou resultados. Escreva na limitação uma incerteza específica que uma pessoa ainda precisa verificar. Não execute, autorize gastos nem confirme ganhos. Responda com JSON: title, steps[{action,check,sources:[1]}], limitation.",
    input:{objective:NEXTDROP_PLAN.objective,evidence:caseEvidence.map(({title,excerpt},i)=>({source:i+1,title,excerpt}))}},send);
  return parseDesignerResult(result.data,result.model);
}
