import {TaskButton,type Task} from './ArtTask';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,ArrowRight,Check,ChevronRight,Images,Plus,Sparkles,Trash2,X} from 'lucide-react';
import {type ArtPhoto,type ArtSlots as Slots} from './NoticeArtSlots';
import {NoticeScreen,NoticeTemplate} from './NoticeTemplate';
import {readProfileImage} from './profileImage';
import './notice-art.css';
import {MusicControl} from './NoticeMusic';


import {styleCovers,styles} from './artStyles';
// 仅兼容旧草稿中已保存的滤镜。
const tones=['none','sepia(.24) saturate(1.15)','brightness(1.09) contrast(.89)','grayscale(1)','sepia(.45) contrast(.94)'];

export function Photo({photo,className}:{photo:ArtPhoto;className?:string}){
 return <img className={className} src={photo.src} style={{filter:tones[photo.tone||0]}} alt="艺术照"/>;
}

export function Sheet({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
   const dialog=ref.current!;
   dialog.showModal();
   return ()=>dialog.close();
 },[]);
 return createPortal(<dialog className="na-sheet" aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();close()}}
   onClick={e=>{if(e.target===ref.current)close()}}>
   <div><header><strong>{title}</strong><button aria-label="关闭" onClick={close}><X size={20}/></button></header>{children}</div>
 </dialog>,document.body);
}

export function Viewer({photos,start,close,change}:{photos:ArtPhoto[];start:number;close:()=>void;change?:(photos:ArtPhoto[])=>void}){
 const [i,set]=useState(start);
 function move(){
   const next=photos.slice();next.unshift(...next.splice(i,1));change?.(next);close();
 }
 return <Sheet title={'艺术照 · '+(i+1)+' / '+photos.length} close={close}>
   <div className="na-large"><Photo photo={photos[i]}/></div>
   <div className="na-row">
     <button aria-label="上一张" disabled={!i} onClick={()=>set(i-1)}><ArrowLeft size={19}/></button>
     {change&&<><button disabled={!i} onClick={move}>{i?'设为主图':'当前主图'}</button>
       <button onClick={()=>{if(confirm('从本篇讣告移除这张艺术照？')){change(photos.filter((_,j)=>j!==i));close()}}}><Trash2 size={16}/>移除</button></>}
     <button aria-label="下一张" disabled={i===photos.length-1} onClick={()=>set(i+1)}><ArrowRight size={19}/></button>
   </div>
 </Sheet>
}

export function ArtCover({photos,change}:{photos:ArtPhoto[];change:(next:ArtPhoto[])=>void}){
 const [open,setOpen]=useState(false);
 return <>
   <button type="button" className="notice-photo-target na-cover" aria-label="查看艺术照主图" onClick={()=>setOpen(true)}>
     <Photo photo={photos[0]}/><span>查看</span>
   </button>
   {open&&<Viewer photos={photos} start={0} change={change} close={()=>setOpen(false)}/>}
 </>
}

// 本篇讣告只按艺术照顺序展示主图，保留 portrait 和原遗照记录。
export function artDisplay(photos:ArtPhoto[]=[]){
 return {
   cover: photos.length ? <Photo photo={photos[0]}/> : null,
   album: photos.length>1 ? <Gallery photos={photos.slice(1)}/> : null,
 };
}

export function Editor({photos,original,enabled,change,task}:{key?:string;photos:ArtPhoto[];original?:string;enabled:boolean;change:(photos:ArtPhoto[])=>void;task?:Task}){
 const [open,show]=useState(false);
 const [source,pick]=useState('');
 const [chosen,select]=useState(0);
 const [error,warn]=useState('');
 const [busy,wait]=useState(false);
 const [count,progress]=useState([0,0]);
 const upload=useRef<HTMLInputElement>(null), input=useRef<HTMLInputElement>(null);
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false}},[]);
 const close=()=>{if(!busy){show(false);warn('');pick('');select(0)}};
 async function read(files:FileList|null,asSource=false){
   if(!files?.length||busy)return;
   wait(true);warn('');progress([0,files.length]);
   try{
     // 逐张解码，避免移动端同时展开多张大图。切换对象后丢弃迟到结果。
     const added:ArtPhoto[]=[];
     for(const file of Array.from(files)){
       const src=await readProfileImage(file,{portrait:true});
       if(!alive.current)return;
       added.push({src});progress([added.length,files.length]);
     }
     if(asSource){pick(added[0].src)}
     else {change([...added,...photos]);close()}
   }catch(e){warn(e instanceof Error?e.message:'读取失败，请重试')}
   finally{wait(false)}
 }
 return <div className="na-editor">
   <div className="na-label">
     {task?.job?<TaskButton task={task} compact/>:<button className="na-link" disabled={!enabled} onClick={()=>{pick(original||'');select(0);show(true)}} aria-label="添加艺术照"><Plus size={15}/>艺术照</button>}
   </div>
   {photos.length>1&&<div className="na-strip na-alternates">
     {photos.slice(1).map((photo,i)=><button type="button" key={i} aria-label={'将艺术照 '+(i+2)+' 设为主图'} onClick={()=>{
       const next=photos.slice();
       next.splice(i+1,1);
       change([photo,...next]);
     }}><Photo photo={photo}/><span>设为主图</span></button>)}
   </div>}
   {open&&<Sheet title="添加艺术照" close={close}>
     <input ref={upload} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" aria-label="上传艺术照" onChange={e=>{void read(e.target.files);e.target.value=''}}/>
     <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="上传制作原照" onChange={e=>{void read(e.target.files,true);e.target.value=''}}/>
     <button className="na-option" disabled={busy} onClick={()=>upload.current?.click()}>
       <Images/><span>直接上传艺术照<small>从相册选择，可多选</small></span><ChevronRight/>
     </button>
     <section className="na-make">
       <h3><Sparkles size={19}/>制作艺术照</h3>
       <button className="na-source" disabled={busy} onClick={()=>input.current?.click()}>
         {source?<img src={source} alt="制作原照"/>:<Plus size={21}/>}
         <span>{source?(source===original?'使用遗照原图':'已选原照'):'选择原照'}<small>{source?'制作不会修改遗照':'请选择面部清晰的单人照'}</small></span>
         <strong>{source?'换照片':'上传'}</strong><ChevronRight size={15}/>
       </button>
       {original&&source!==original&&<button className="na-restore" disabled={busy} onClick={()=>{pick(original);warn('')}}>换回遗照原图</button>}
       <div className="na-caption">选择风格<small>单选</small></div>
       <div className="na-grid">{styles.map((name,i)=><button key={name} disabled={busy} aria-label={name} aria-pressed={chosen===i} onClick={()=>select(i)}>
         <img src={styleCovers[i]} alt=""/><span>{name}</span><i>{chosen===i&&<Check size={15}/>}</i>
       </button>)}</div>
       <p className="na-estimate">预计 5 分钟内完成，生成后自动替换讣告照片</p>
       <button className="na-primary" disabled={busy} onClick={()=>{
          if(!source){input.current?.click();return}
          if(task){task.start(source,chosen+1);close()}
       }}>生成艺术照</button>
     </section>
     {busy&&<p role="status">正在处理照片 {count[0]} / {count[1]}<progress value={count[0]} max={count[1]}/></p>}{error&&<p role="alert">{error}</p>}
   </Sheet>}
 </div>
};

const Gallery:Slots['Gallery']=({photos})=>{
 const [view,zoom]=useState<number|null>(null);
 return <div className="na-gallery"><strong>生前风采</strong>
   <div className="na-strip">{photos.map((photo,i)=><button key={i} aria-label={'放大艺术照 '+(i+1)} onClick={()=>zoom(i)}><Photo photo={photo}/></button>)}</div>
   {view!==null&&<Viewer photos={photos} start={view} close={()=>zoom(null)}/>}
 </div>
};
// 带相册的预览直接使用内存中的草稿，避免多张照片耗尽浏览器存储。
const Preview:Slots['Preview']=({notice,phone,close})=><Sheet title="效果预览 · 尚未发布" close={close}>
 <div className="geyou-app notice-preview-page na-paper"><MusicControl compact id={notice.musicId}/><NoticeScreen><NoticeTemplate {...artDisplay(notice.artPhotos)} notice={notice} phone={phone}/></NoticeScreen></div>
</Sheet>;
export const artSlots={Music:MusicControl,Editor,Gallery,Preview,Cover:Photo};
