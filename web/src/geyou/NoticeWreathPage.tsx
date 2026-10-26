import {useEffect,useRef,useState} from 'react';
import {ArrowLeft} from 'lucide-react';
import type {AppState} from './types';
import {NoticeWreathProducts} from './NoticeWreathProducts';
import {NoticeWreathContact} from './NoticeWreathContact';
import {BottomSheet} from './MobileUI';

export function useNoticeWreathPage(){
 const read=()=>typeof location!=='undefined'&&/\/wreaths$/.test(location.hash);
 const [open,setOpen]=useState(read),enteredFrom=useRef<string|undefined>(undefined);
 useEffect(()=>{const sync=()=>{setOpen(read());window.scrollTo(0,0)};window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)},[]);
 const base=()=>location.hash.replace(/\/wreaths$/,'');
 return {open,enter:()=>{enteredFrom.current=base();location.hash=base()+'/wreaths'},back:()=>{if(enteredFrom.current===base())history.back();else location.replace(base())}};
}

export function NoticeWreathPage({state,agencyId,qr,phone,onBack}:{state?:AppState;agencyId:string;qr?:string;phone?:string;onBack:()=>void}){
 const [productName,setProductName]=useState('');
 return <section className="notice-wreath-page" aria-label="敬献花圈页面"><header className="notice-wreath-page-header"><button type="button" onClick={onBack} aria-label="返回讣告"><ArrowLeft size={21}/><span>返回讣告</span></button><h1>敬献花圈</h1></header><NoticeWreathProducts state={state} agencyId={agencyId} fullPage onBuy={product=>setProductName(product.name)}/>{productName&&<BottomSheet title="敬献花圈" onClose={()=>setProductName('')} className="notice-wreath-sheet"><NoticeWreathContact productName={productName} qr={qr} phone={phone}/></BottomSheet>}</section>;
}
