// Optional CPU inference; single-thread WASM on ordinary static hosting.
import {CPU_MODEL,TRANSFORMERS_URL} from './ai-engine.mjs?v=1.0.2';
let generator,TextStreamer;
const send=(phase,details={})=>self.postMessage({type:'progress',phase,...details});
self.onmessage=async ({data})=>{
 try{
  if(!generator){
   send('load');
   const lib=await import(TRANSFORMERS_URL);
   const {pipeline,env}=lib;TextStreamer=lib.TextStreamer;
   env.allowLocalModels=false;
   env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,navigator.hardwareConcurrency||1)):1;
   env.backends.onnx.wasm.proxy=false;
   generator=await pipeline('text-generation',CPU_MODEL,{device:'wasm',dtype:'q4',progress_callback:p=>{
    if(p.status==='progress')send('load',{progress:p.file?.endsWith('.onnx')&&Number.isFinite(p.progress)&&p.total>0?p.progress/100:undefined});
    else if(['initiate','download','done','ready'].includes(p.status))send('load');
   }});
  }
  const maxTokens=Math.min(data.maxTokens,768);let tokens=0;
  const streamer=new TextStreamer(generator.tokenizer,{skip_prompt:true,callback_function:()=>{},token_callback_function:ids=>{tokens+=ids.length;send('generate',{tokens,maxTokens});}});
  send('generate',{tokens:0,maxTokens});
  const result=await generator(data.messages,{max_new_tokens:maxTokens,do_sample:false,return_full_text:false,streamer});
  let text=result?.[0]?.generated_text;
  if(Array.isArray(text))text=text.filter(x=>x.role==='assistant').at(-1)?.content;
  if(typeof text!=='string')throw Error('Invalid model output');
  self.postMessage({type:'result',text});
 }catch(error){generator=null;console.warn('CPU inference failed:',error?.name||'Error');self.postMessage({type:'error',message:'CPU AI could not finish. Check your connection and available memory, or use instant recipes.'});}
};
