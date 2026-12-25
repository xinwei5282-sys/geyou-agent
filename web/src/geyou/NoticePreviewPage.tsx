import {MusicControl} from './NoticeMusic';
import {artDisplay} from './NoticeArt';
import {NoticeWreathPage,useNoticeWreathPage} from './NoticeWreathPage';
import type {AppState} from './types';
import {NoticeScreen,NoticeTemplate} from './NoticeTemplate';
import {readNoticePreview} from './noticePreview';
export function NoticePreviewPage({previewId,state:providedState}:{previewId:string;state?:AppState}){
 const wreathPage=useNoticeWreathPage();
 const preview=readNoticePreview(localStorage,previewId);
 if(!preview)return <section className="notice-preview-page"><h1>预览已失效</h1><p>请回到编辑页面重新点击「预览效果」。</p></section>;
 let state:AppState|undefined=providedState;try{if(!providedState)state=JSON.parse(localStorage.getItem('geyou-prototype-v1')||'null')||undefined}catch{}
 const agency=state?.agencies.find(a=>a.id===preview.notice.agencyId);
 const customer=state?.customers.find(c=>c.id===preview.notice.customerId);
 const phone=state?.staff.find(st=>st.id===customer?.ownerId&&st.agencyId===preview.notice.agencyId&&st.enabled)?.phone||agency?.phone||preview.phone;
 if(wreathPage.open)return <NoticeWreathPage state={state} agencyId={preview.notice.agencyId} qr={agency?.qr} phone={phone} onBack={wreathPage.back}/>;
 return <section className="notice-preview-page notice-preview-fit"><div className="notice-preview-label">效果预览 · 尚未发布</div><MusicControl id={preview.notice.musicId}/><NoticeScreen><NoticeTemplate {...artDisplay(preview.notice.artPhotos)} notice={preview.notice} phone={preview.phone} region={agency?.region} onWreath={wreathPage.enter}/></NoticeScreen></section>;
}
