// Buildiful AI Engine v1.0.2 — task-independent local providers.
export const ENGINE_VERSION='1.0.2';
export const MODEL='Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
export const WEBLLM_URL='https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js';
export const CPU_MODEL='onnx-community/Qwen2.5-0.5B-Instruct';
export const TRANSFORMERS_URL='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const providers={gpu:{id:'gpu',label:'GPU AI'},cpu:{id:'cpu',label:'CPU AI'}};
export const DEFAULT_LIMITS={load:600000,loadIdle:120000,generation:180000,cpuIdle:60000,probe:8000};
export function parseModelJSON(text){if(typeof text!=='string')throw Error('AI returned an invalid response.');const cleaned=text.trim().replace(/^```(?:json)?\s*\n?/i,'').replace(/\n?```\s*$/,'');try{return JSON.parse(cleaned);}catch{throw Error('AI did not return valid recipe data.');}}
export class BrowserLLM {
 constructor(limits={}){this.worker=null;this.engine=null;this.provider=null;this.epoch=0;this.busy=false;this.abort=null;this.limits={...DEFAULT_LIMITS,...limits};}
 async gpuAvailable(){if(!globalThis.isSecureContext||!globalThis.navigator?.gpu||!globalThis.Worker)return false;let timer;try{const adapter=await Promise.race([navigator.gpu.requestAdapter(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),this.limits.probe);})]);return !!adapter&&adapter.features.has('shader-f16');}catch{return false;}finally{clearTimeout(timer);}}
 cpuAvailable(){return !!(globalThis.Worker&&globalThis.WebAssembly&&globalThis.isSecureContext);}
 async available(){return this.cpuAvailable()||await this.gpuAvailable();}
 async selectProvider(preference='auto'){
  if(preference==='cpu'){if(this.cpuAvailable())return providers.cpu;throw Error('CPU AI is unavailable in this browser. Use HTTPS or localhost and a modern browser.');}
  if(await this.gpuAvailable())return providers.gpu;
  if(preference==='auto'&&this.cpuAvailable())return providers.cpu;
  throw Error('WebGPU is unavailable or lacks required features. Try CPU mode, or check browser graphics acceleration.');
 }
 reset(){this.worker?.terminate();this.worker=null;this.engine=null;this.provider=null;}
 async generate({messages,validate,temperature=.4,maxTokens=1200},onProgress=()=>{},providerId='auto'){
  if(this.busy)throw Error('AI is already busy.');this.busy=true;const epoch=this.epoch;
  let deadline,idle,phase='load',selected,done=false,rejectTimeout;
  const aborted=new Promise((_,reject)=>{this.abort=()=>reject(Error('Cancelled'));});
  const timedOut=new Promise((_,reject)=>{rejectTimeout=reject;});
  const check=()=>{if(epoch!==this.epoch||done)throw Error('Cancelled');};
  const timeout=message=>{if(!done){rejectTimeout(Error(message));}};
  const idleTimer=()=>{clearTimeout(idle);if(phase==='load')idle=setTimeout(()=>timeout('AI preparation stopped making progress.'),this.limits.loadIdle);else if(selected?.id==='cpu')idle=setTimeout(()=>timeout('CPU AI stopped making progress or is too slow on this device.'),this.limits.cpuIdle);};
  const progress=p=>{if(epoch!==this.epoch||done)return;if(p.phase==='generate'&&phase!=='generate'){phase='generate';clearTimeout(deadline);deadline=setTimeout(()=>timeout('Local AI took too long on this device.'),this.limits.generation);}idleTimer();onProgress(p);};
  deadline=setTimeout(()=>timeout('AI preparation took too long.'),this.limits.load);idleTimer();
  const work=async()=>{
   selected=providerId==='auto'?await this.selectProvider():providers[providerId];check();if(!selected)throw Error('Unknown AI provider.');
   if(this.provider!==selected.id){this.reset();this.provider=selected.id;}
   if(selected.id==='cpu'){
    if(!this.worker)this.worker=new Worker(new URL('./ai-cpu-worker.mjs?v=1.0.2',import.meta.url),{type:'module'});
    const worker=this.worker;
    const text=await new Promise((resolve,reject)=>{
     const finish=(fn,value)=>{worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null;fn(value);};
     worker.onmessage=({data})=>{if(data.type==='progress')progress(data);else if(data.type==='result')finish(resolve,data.text);else if(data.type==='error')finish(reject,Error(data.message));};
     worker.onerror=()=>finish(reject,Error('CPU AI could not start. Check your connection or try another browser.'));
     worker.onmessageerror=()=>finish(reject,Error('CPU AI communication failed.'));
     worker.postMessage({messages,temperature,maxTokens});
    });check();return validate(parseModelJSON(text));
   }
   try{
    if(!this.engine){check();this.worker=new Worker(new URL('./ai-worker.mjs?v=1.0.2',import.meta.url),{type:'module'});}
    const worker=this.worker;
    const failed=new Promise((_,reject)=>{worker.onerror=()=>reject(Error('GPU worker failed.'));worker.onmessageerror=()=>reject(Error('GPU worker communication failed.'));});
    if(!this.engine){const {CreateWebWorkerMLCEngine}=await import(WEBLLM_URL);check();const engine=await Promise.race([CreateWebWorkerMLCEngine(worker,MODEL,{initProgressCallback:p=>progress({phase:'load',progress:p.progress})}),failed]);check();this.engine=engine;}
    progress({phase:'generate'});
    const result=await Promise.race([this.engine.chat.completions.create({messages,temperature,max_tokens:maxTokens,response_format:{type:'json_object'}}),failed]);check();return validate(parseModelJSON(result.choices[0].message.content));
   }catch(error){check();throw Error('GPU AI could not finish. Try CPU compatibility mode.',{cause:error});}
  };
  try{return await Promise.race([work(),aborted,timedOut]);}catch(e){if(epoch===this.epoch)this.reset();throw e;}finally{done=true;clearTimeout(deadline);clearTimeout(idle);if(epoch===this.epoch){this.busy=false;this.abort=null;}}
 }
 cancel(){this.epoch++;this.abort?.();this.abort=null;this.reset();this.busy=false;}
}
