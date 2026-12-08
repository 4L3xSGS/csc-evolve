/** Optional fully local inference adapter, only for the synthetic EVOLVE pilot. */
import {createServer} from "node:http";
import {getLlama, LlamaChatSession} from "node-llama-cpp";

const port=Number(process.env.EVOLVE_PROCESS_DESIGNER_LOCAL_PORT ?? 3226);
const modelId=process.env.EVOLVE_PROCESS_DESIGNER_MODEL ?? "qwen2.5-1.5b-instruct";
if (!process.env.EVOLVE_PROCESS_DESIGNER_GGUF || !Number.isInteger(port) || port<1000 || port>65535)
  throw new Error("Set EVOLVE_PROCESS_DESIGNER_GGUF to the local weights path and use a nonprivileged port");
const llama=await getLlama({gpu:false,logLevel:"error"});
const model=await llama.loadModel({modelPath:process.env.EVOLVE_PROCESS_DESIGNER_GGUF});
const context=await model.createContext({contextSize:2048,threads:4});
let busy=false;

createServer(async (req,res)=>{
  const json=(status,payload)=>{res.writeHead(status,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(payload));};
  if (req.method==="GET" && req.url==="/health") return json(200,{model:modelId});
  if (req.method!=="POST" || req.url!=="/v1/chat/completions" ||
      !["127.0.0.1:"+port,"localhost:"+port].includes(req.headers.host) ||
      req.headers.origin || req.headers["sec-fetch-site"] || req.headers["content-type"]!=="application/json")
    return json(403,{error:"Local JSON client required"});
  if (busy) return json(429,{error:"Local generator busy"});
  busy=true;
  const stop=new AbortController();
  const timeout=setTimeout(()=>stop.abort(),62000);
  res.on("close",()=>stop.abort());
  try {
    const chunks=[];
    let bytes=0;
    for await (const chunk of req) {
      bytes+=chunk.length;
      if (bytes>8192) return json(413,{error:"Request too large"});
      chunks.push(chunk);
    }
    const request=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
    const [sys,user]=request.messages??[];
    const schema=request.response_format?.json_schema?.schema;
    if (request.model!==modelId || sys?.role!=="system" || user?.role!=="user" ||
        typeof sys.content!=="string" || typeof user.content!=="string" || !schema)
      return json(400,{error:"Invalid pilot model request"});
    const grammar=await llama.createGrammarForJsonSchema(schema);
    const sequence=context.getSequence();
    let content;
    try {
      const session=new LlamaChatSession({contextSequence:sequence,systemPrompt:sys.content});
      const output=await session.promptWithMeta(user.content,{grammar,maxTokens:640,temperature:0.15,seed:73,signal:stop.signal});
      content=output.responseText;
      if (output.stopReason==="maxTokens" || stop.signal.aborted) throw new Error("Incomplete local output");
    } finally { sequence.dispose(); }
    return json(200,{model:modelId,choices:[{finish_reason:"stop",message:{content}}]});
  } catch (error) {
    if (!res.destroyed) json(503,{error:"Local inference failed"});
    console.error("Local inference failed:",error.name);
  } finally { clearTimeout(timeout); busy=false; }
}).listen(port,"127.0.0.1",()=>console.log("Process Designer model ready on localhost:"+port));
