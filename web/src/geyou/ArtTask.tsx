import {useEffect,useRef,useState} from 'react';
import {ChevronRight,LoaderCircle,RotateCcw} from 'lucide-react';
import {Sheet} from './NoticeArt';
import {resultPhoto,styles,prepared} from './artStyles';

type Job={subject:string;src:string;style:number;due:number};
type Stage='working'|'ready'|'failed'|'unavailable';
const storageKey=(id:string)=>'notice-art-single-v2:'+id;
function load(id:string):Job|null{
  try{return JSON.parse(sessionStorage.getItem(storageKey(id))||'null')}catch{return null}
}

// 本地原型按完成时间恢复任务；正式接入后由服务端返回完成状态。
export function useArtTask(id:string,subject:string){
  const [job,set]=useState<Job|null>(()=>load(id));
  const [stage,status]=useState<Stage>('working');
  const [panel,open]=useState<'view'|'publish'|null>(null);
  const [warning,report]=useState('');
  const retrying=useRef(false);
  function save(next:Job|null){
    retrying.current=false;
    set(next);status('working');open(null);report('');
    try{
      sessionStorage.removeItem(storageKey(id));
      if(next)sessionStorage.setItem(storageKey(id),JSON.stringify(next));
    }catch{report('暂时无法保留制作进度，请勿刷新页面')}
  }
  function start(src:string,style:number){
    save({src,style,subject,due:Date.now()+5*60*1000});
  }
  function retry(){
    if(!job||stage==='working'||retrying.current)return;
    start(job.src,job.style);
    retrying.current=true;
  }
  useEffect(()=>{
    if(!job)return;
    if(job.subject!==subject){save(null);return}
    let active=true;
    let t:ReturnType<typeof setTimeout>;
    function fail(reason:'failed'|'unavailable'){
      if(!active)return;
      status(reason);
      if(retrying.current)open('view');
      retrying.current=false;
    }
    async function finish(){
      try {
        const image=new Image();
        image.src=resultPhoto(job.style);
        await image.decode();
        if(active)status('ready');
      } catch { fail('failed') }
    }
    // 未接入生图服务的照片尽早提示，避免无效等待或套用其他人的成片。
    prepared(job.src).then(match=>{
      if(!active)return;
      if(!match){fail('unavailable');return}
      t=setTimeout(finish,Math.max(0,job.due-Date.now()));
    }).catch(()=>{fail('failed')});
    return ()=>{active=false;clearTimeout(t)};
  },[job,subject]);
  function resume(oldId:string,keep:boolean){
    const saved=load(oldId);
    if(keep&&saved)save(saved);
    if(oldId!==id)try{sessionStorage.removeItem(storageKey(oldId))}catch{}
  }
  return {job:job?.subject===subject?job:null,stage,panel,open,start,retry,resume,save,warning};
}
export type Task=ReturnType<typeof useArtTask>;
export function TaskButton({task,compact=false}:{task:Task;compact?:boolean}){
  const {job,stage}=task;
  if(!job)return null;
  const working=stage==='working';
  const Icon=working?LoaderCircle:RotateCcw;
  return <button type="button" className={(compact?'na-link ':'na-banner ')+stage} onClick={()=>task.open('view')}>
    <Icon size={16} className={working?'na-spin':''}/>
    {compact?(working?'制作中':'重试'):
      <><span>{working?styles[job.style-1]+'制作中 · 预计 5 分钟内完成':'艺术照暂未生成，原照片已保留'}</span><ChevronRight size={15}/></>}
  </button>
}
export function TaskSheet({task,publish}:{task:Task;publish:()=>void}){
  const {job,stage,panel,open}=task;
  if(!job||!panel)return null;
  const close=()=>open(null);
  const working=stage==='working';
  if(panel==='publish')return <Sheet title={working?'艺术照仍在制作':'艺术照暂未生成'} close={close}>
    <p>{working?'等待完成后，艺术照会自动用于本篇讣告。现在发布将取消制作，保留当前内容。':'当前内容可以正常发布。'}</p>
    <button className="na-action" onClick={working?close:()=>open('view')}>{working?'继续等待':'查看任务'}</button>
    <button className="na-other" onClick={()=>{task.save(null);publish()}}>按当前内容发布</button>
  </Sheet>;
  if(!working)return <Sheet title={stage==='unavailable'?'暂时无法制作':'艺术照制作失败'} close={close}>
    <p role="status">已保留原照和「{styles[job.style-1]}」风格，可直接重试，也可以换一张照片。</p>
    <button className="na-action" onClick={task.retry}><RotateCcw size={17}/>重新生成</button>
    <button className="na-other" onClick={()=>task.save(null)}>返回添加艺术照</button>
  </Sheet>;
  return <Sheet title={styles[job.style-1]+'制作中'} close={close}>
    <p>预计 5 分钟内完成，可继续填写或保存草稿。完成后将自动更新本篇讣告的照片，不影响遗照档案。</p>
    <button className="na-action" onClick={close}>继续编辑</button>
    <button className="na-other" onClick={()=>{if(confirm('确定取消本次制作？'))task.save(null)}}>取消制作</button>
  </Sheet>
}
