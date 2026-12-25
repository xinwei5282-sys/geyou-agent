import {useState} from 'react';
import {Check, ChevronRight, Music, Music2, Volume2, VolumeX} from 'lucide-react';
import './notice-music.css';

const tracks = [
  {id:'', title:'无音乐', artist:''},
  {id:'father', title:'父亲', artist:'筷子兄弟'},
  {id:'memory', title:'穿越时空的想念（钢琴）', artist:'林桦柽'},
  {id:'wind', title:'风居住的街道（钢琴）', artist:'林桦柽'},
  {id:'elegy', title:'哀乐', artist:'中国人民解放军军乐团'},
  {id:'time', title:'时间都去哪儿了', artist:'王铮亮'},
];
const current = (id?:string) => tracks.find(t=>t.id===id) || tracks[0];

export function MusicField({id,open}:{id?:string;open:()=>void}){
  return <button type="button" className="nm-field" aria-haspopup="dialog" onClick={open}>
    <Music2 size={19}/><strong>背景音乐</strong><span>{current(id).title}</span><ChevronRight size={16}/>
  </button>;
}

export function MusicList({id,choose}:{id?:string;choose:(id?:string)=>void}){
  return <div className="nm-list">{tracks.map(t=>{
    const selected = t===current(id);
    return <button type="button" key={t.id} aria-pressed={selected} onClick={()=>choose(t.id || undefined)}>
      <i>{t.id?<Music2 size={18}/>:<VolumeX size={18}/>}</i>
      <span>{t.title}{t.artist&&<small>{t.artist}</small>}</span>
      <b>{selected&&<Check size={14}/>}</b>
    </button>;
  })}</div>;
}

// 原型只展示播放状态，访客开关不写回制作时选定的曲目。
export function MusicControl({id,compact=false}:{id?:string;compact?:boolean}){
  const [playing,setPlaying] = useState(true);
  const track = current(id);
  if(!track.id) return null;
  if(compact) return <button type="button" className="nm-sound"
    aria-label={playing?'静音':'取消静音'} title={playing?'静音':'取消静音'}
    onClick={()=>setPlaying(v=>!v)}>
    <Music className={playing?"nm-spinning":undefined} size={21} aria-hidden="true">
      {!playing && <g strokeLinecap="round">
        <path d="M2 2 22 22" stroke="#fffdf9" strokeWidth={5}/>
        <path d="M2 2 22 22"/>
      </g>}
    </Music>
  </button>;
  return <div className="nm-bar">
    <button type="button" aria-label={playing?'关闭背景音乐':'播放背景音乐'} onClick={()=>setPlaying(v=>!v)}>
      {playing?<Volume2 size={18}/>:<VolumeX size={18}/>}
      <span>{track.title}</span><strong>{playing?'关闭音乐':'播放音乐'}</strong>
    </button>
  </div>;
}
