// Buildiful AI Engine v1.0.0 — task-independent provider interface.
export const ENGINE_VERSION='1.0.0';
export const MODEL='Qwen2.5-1.5B-Instruct-q4f16_1-MLC';
export const WEBLLM_URL='https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js';
export class BrowserLLM {
 constructor(){this.worker=null;this.engine=null;this.epoch=0;this.busy=false;}
 async available(){if(!globalThis.isSecureContext||!navigator.gpu||!globalThis.Worker)return false;try{return Boolean(await navigator.gpu.requestAdapter());}catch{return false;}}
 async initialize(onProgress=()=>{}){if(this.engine)return;const epoch=this.epoch;const {CreateWebWorkerMLCEngine}=await import(WEBLLM_URL);if(epoch!==this.epoch)throw new Error('Cancelled');this.worker=new Worker(new URL('./ai-worker.mjs',import.meta.url),{type:'module'});try{const engine=await CreateWebWorkerMLCEngine(this.worker,MODEL,{initProgressCallback:p=>{if(epoch===this.epoch)onProgress(p);}});if(epoch!==this.epoch)throw new Error('Cancelled');this.engine=engine;}catch(e){if(epoch===this.epoch)this.cancel();throw e;}}
 async generate({messages,validate,temperature=.4,maxTokens=1200},onProgress){if(this.busy)throw new Error('AI is already busy');this.busy=true;const epoch=this.epoch;try{await this.initialize(onProgress);if(epoch!==this.epoch)throw new Error('Cancelled');const result=await this.engine.chat.completions.create({messages,temperature,max_tokens:maxTokens,response_format:{type:'json_object'}});if(epoch!==this.epoch)throw new Error('Cancelled');const value=JSON.parse(result.choices[0].message.content);return validate(value);}finally{if(epoch===this.epoch)this.busy=false;}}
 cancel(){this.epoch++;this.worker?.terminate();this.worker=null;this.engine=null;this.busy=false;}
}
