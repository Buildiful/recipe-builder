// Optional CPU inference; no GPU, account or server. Single thread works on static hosting.
import {CPU_MODEL,TRANSFORMERS_URL} from './ai-engine.mjs?v=1.0.1';
let generator;
self.onmessage=async ({data})=>{
 try{
  if(!generator){
   self.postMessage({type:'progress',phase:'load'});
   const {pipeline,env}=await import(TRANSFORMERS_URL);
   env.allowLocalModels=false;
   env.backends.onnx.wasm.numThreads=1;
   env.backends.onnx.wasm.proxy=false;
   generator=await pipeline('text-generation',CPU_MODEL,{device:'wasm',dtype:'q4',progress_callback:p=>{if(p.status==='progress'&&p.file?.endsWith('.onnx')&&Number.isFinite(p.progress))self.postMessage({type:'progress',phase:'load',progress:p.progress/100});}});
  }
  self.postMessage({type:'progress',phase:'generate'});
  const result=await generator(data.messages,{max_new_tokens:Math.min(data.maxTokens,768),do_sample:false,return_full_text:false});
  let text=result?.[0]?.generated_text;
  if(Array.isArray(text))text=text.filter(x=>x.role==='assistant').at(-1)?.content;
  if(typeof text!=='string')throw Error('Invalid model output');
  self.postMessage({type:'result',text});
 }catch(error){generator=null;console.warn('CPU inference failed:',error?.name||'Error');self.postMessage({type:'error',message:'CPU AI could not finish. Check your connection and available memory, or use instant recipes.'});}
};
