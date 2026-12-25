import {TaskButton,TaskSheet,useArtTask} from './ArtTask';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {ArrowLeft} from 'lucide-react';
import {calculatedAgentAge} from './agentAge';
import { Check, ChevronDown, ChevronRight, Feather, Phone, Sparkles } from 'lucide-react';
import type { WizardProps } from './NoticeArtSlots';
import type { Notice } from './types';
import { defaultNoticeText } from './noticeGeneration';
import { NoticeTemplate } from './NoticeTemplate';
import { resultPhoto } from './artStyles';
import { MusicControl, MusicField, MusicList } from './NoticeMusic';
import { Sheet, Editor, ArtCover, artDisplay, Viewer } from './NoticeArt';
import './notice-wizard.css';

const steps = ['填写资料', '制作讣告', '预览发布'];
const styles = [
  ['solemn', '庄重肃穆'],
  ['warm', '温暖追思'],
  ['nature', '清雅自然'],
] as const;
const required = {
  name: '逝者姓名',
  age: '享年',
  date: '离世时间',
  ceremonyDate: '告别时间',
  location: '告别地点',
};
type Key = keyof typeof required;

// 本地只组合已填写的事实，保留手工正文，须显式采用正文预览。
function compose(n: Notice) {
  const [intro, event] = defaultNoticeText(n).split('\n\n');
  const ending =
    n.template === 'warm'
      ? '感念各位亲友一路相伴，谨致谢忱。'
      : n.template === 'nature'
      ? '谨以此告，感谢各位亲友的关怀。'
      : '感谢各位亲友的关怀与慰问。谨此讣告。';
  const title = n.noticeRelation || '';
  const name =
    n.name.trim() +
    (!title && n.noticeGender && !/(先生|女士)$/.test(n.name.trim())
      ? n.noticeGender === '男'
        ? '先生'
        : '女士'
      : '');
  return [
    title +
      name +
      intro
        .slice(n.name.trim().length)
        .replace('逝世，', n.deathCause ? '因' + n.deathCause + '逝世，' : '逝世，'),
    n.personNotes?.trim(),
    event,
    n.funeralInstructions,
    ending,
    [n.familySignature, n.signedDate?.replace(/(\d+)-(\d+)-(\d+)/, '$1年$2月$3日')]
      .filter(Boolean)
      .join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n');
}
export function Wizard(p: WizardProps) {
  const { notice: n, change } = p;
  const [musicOpen,setMusicOpen] = useState(false);
  const [step, setStep] = useState(0),
    [tried, validate] = useState(false),
    [sample, setSample] = useState('');
  const [cache, setCache] = useState(''),
    [phoneInput, setPhone] = useState('');
  const body = useRef<HTMLDivElement>(null);
  const key = 'geyou-local-notice-v1:' + n.agencyId + ':' + p.staffId + ':' + location.hash;
  const task = useArtTask(n.agencyId+':'+p.staffId+':'+n.id, JSON.stringify([n.customerId,n.deceasedId]));
  const initial = useRef(n);
  const submittedKey = useRef('');
  // 仅在保存结果进入本机工作区后清除对应的新建缓存。
  useEffect(() => {
    if (p.existing && submittedKey.current) {
      try {
        sessionStorage.removeItem(submittedKey.current);
      } catch {}
      submittedKey.current = '';
    }
  }, [p.existing]);
  function submit(publish: boolean) {
    submittedKey.current = key;
    p.save(publish);
  }
  const [resume, setResume] = useState<Notice | null>(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(key) || 'null');
      return draft?.agencyId === n.agencyId && draft.status === '草稿' && !p.existing ? draft : null;
    } catch {
      return null;
    }
  });
  // 每个标签页和账号单独缓存新建草稿，避免自动修改已发布内容。
  const latest = useRef(n);
  latest.current = n;
  const [applied,setApplied]=useState<{src:string;previous:NonNullable<Notice['artPhotos']>}|null>(null);
  const [zoom,setZoom]=useState(false);
  const changeArt = (artPhotos: NonNullable<Notice['artPhotos']>) => {
    setApplied(null);
    setZoom(false);
    if(task.job)task.save(null);
    change({ ...latest.current, artPhotos });
    p.confirmContent(false);
  };
  // 等待时若手动更换或移除照片，迟到的结果不应覆盖更新的选择。
  const previousInput = useRef({job:task.job,portrait:n.portrait});
  useEffect(()=>{
    const before=previousInput.current;
    previousInput.current={job:task.job,portrait:n.portrait};
    if(task.job && before.job===task.job && before.portrait!==n.portrait){
      task.save(null);
      return;
    }
    if (!task.job || task.stage!=='ready' || resume || p.busy) return;
    const src=resultPhoto(task.job.style);
    const previous=latest.current.artPhotos||[];
    const others=previous.filter(photo=>!photo.src.startsWith('/.local-portrait/art-styles/'));
    const next={...latest.current,artPhotos:[{src},...others]};
    latest.current=next;
    change(next);
    setApplied({src,previous});
    p.confirmContent(false);
    task.save(null);
    store();
  },[task.job,task.stage,resume,p.busy,n.portrait]);
  useEffect(()=>{
    if(task.job){setApplied(null);setZoom(false)}
  },[task.job]);
  useEffect(()=>{setApplied(null);setZoom(false)},[n.customerId,n.deceasedId]);
  function store() {
    if (p.existing || resume) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(latest.current));
      setCache('');
    } catch {
      setCache('未能自动暂存，请点击「保存草稿」');
    }
  }
  useEffect(() => {
    if (
      p.existing ||
      resume ||
      (!n.customerId &&
        !n.portrait &&
        !n.artPhotos?.length &&
        !task.job &&
        !n.noticeGender &&
        !n.noticeRelation &&
        !n.deathCause &&
        !n.funeralInstructions &&
        !n.familySignature &&
        !n.signedDate &&
        !n.name &&
        !n.location &&
        !n.date &&
        !n.age &&
        !n.ceremonyDate &&
        !n.personNotes &&
        n.text === defaultNoticeText(n))
    )
      return;
    const t = setTimeout(store, 400);
    window.addEventListener('pagehide', store);
    return () => {
      clearTimeout(t);
      window.removeEventListener('pagehide', store);
    };
  }, [n, resume, p.existing, task.job]);
  useLayoutEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [step]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  const errors: Record<string, string> = {};
  for (const k of Object.keys(required) as Key[]) if (!n[k].trim()) errors[k] = '请填写' + required[k];
  if (n.age.trim() && !/^\d+$/.test(n.age.trim())) errors.age = '请用数字填写享年';
  if (n.date && n.ceremonyDate && n.ceremonyDate.slice(0, 10) < n.date)
    errors.ceremonyDate = '告别时间不能早于离世日期';
  const invalidText = !n.text.trim() || n.text.length > 500 || /【[^】]*待家属确认】/.test(n.text);
  function go(next: number) {
    if (p.busy || resume) return;
    if (next > 0 && Object.keys(errors).length) {
      validate(true);
      setStep(0);
      requestAnimationFrame(() =>
        body.current?.querySelector('[data-error=true]')?.scrollIntoView({ block: 'center' })
      );
      return;
    }
    if (next === 2 && invalidText) {
      setStep(1);
      return;
    }
    validate(false);
    setSample('');
    setStep(next);
  }
  function patch(data: Partial<Notice>) {
    setSample('');
    change({ ...n, ...data });
  }
  function field(k: Key, type = 'text') {
    const error = tried && errors[k];
    return (
      <label data-error={!!error}>
        {required[k]} *
        <span className={type === 'text' ? undefined : 'nw-date'}>
          <input
            aria-label={required[k] + ' *'}
            aria-invalid={!!error}
            type={type}
            inputMode={k === 'age' ? 'numeric' : undefined}
            value={n[k]}
            placeholder={'填写' + required[k]}
            onChange={(e) => {
              const v = e.target.value;
              if (k === 'date') patch({date:v,age:p.profile && p.profile.ageCalculated!==false && n.ageCalculated!==false ? calculatedAgentAge({...p.profile,deathDate:v})||n.age : n.age});
              else patch({ [k]: v, ...(k === 'age' ? { ageCalculated: false } : {}) });
            }}
          />
          {type !== 'text' && !n[k] && (
            <span aria-hidden="true">{k === 'date' ? '请选择离世日期' : '请选择告别时间'}</span>
          )}
        </span>
        {error && <small role="alert">{error}</small>}
      </label>
    );
  }
  function manual() {
    if (n.status === '已发布' && !confirm('保存为草稿将撤下当前公开页，确定继续？')) return;
    if (!n.name.trim()) {
      store();
      validate(true);
      body.current?.scrollTo(0, 0);
      return;
    }
    submit(false);
  }
  function leave() {
    if (step) {
      go(step - 1);
      return;
    }
    if (!resume && task.job && !p.existing) {
      try {
        sessionStorage.setItem(key, JSON.stringify(latest.current));
        p.back();
      } catch { setCache('未能暂存，请先保存草稿'); }
      return;
    }
    if (!resume && confirm('离开后将丢失未保存的修改，确定离开？')) {
      try {
        sessionStorage.removeItem(key);
      } catch {}
      p.back();
    } else if (resume) p.back();
  }
  if (
    n.noticeGender &&
    n.noticeRelation &&
    ['父亲', '丈夫', '祖父', '外祖父'].includes(n.noticeRelation) !== (n.noticeGender === '男')
  )
    errors.gender = '性别与家属关系不一致，请核对';
  const validPhone = /^1\d{10}$|^0\d{2,3}-?\d{7,8}$/.test(phoneInput.trim());
  const phone = (
    <div className="nw-phone">
      <Phone size={16} />
      服务电话
      {p.phone ? (
        <strong>{p.phone}</strong>
      ) : (
        <>
          <div>
            <input
              type="tel"
              placeholder="请输入联系电话"
              aria-label="服务电话"
              value={phoneInput}
              onChange={(e) => setPhone(e.target.value)}
            />
            <button
              disabled={!validPhone}
              onClick={() =>
                p.update((s) => ({
                  ...s,
                  staff: s.staff.map((st) =>
                    st.id === p.staffId ? { ...st, phone: phoneInput.trim() } : st
                  ),
                }))
              }
            >
              使用
            </button>
          </div>
        </>
      )}
    </div>
  );
  return (
    <div className="nw-shell">
      <div className="nw-top">
        <div className="nw-heading">
          <button aria-label="返回" disabled={p.busy} onClick={leave}><ArrowLeft size={20}/></button>
          <strong>{p.existing?'编辑':'新建'}电子讣告</strong>
          <button disabled={p.busy || !!resume} onClick={manual}>保存草稿</button>
        </div>
        <nav>
          {steps.map((label, i) => (
            <button
              key={label}
              aria-current={step === i ? 'step' : undefined}
              disabled={!!resume || p.busy || i > step}
              onClick={() => go(i)}
            >
              <i>{i < step ? <Check size={13} /> : i + 1}</i>
              {label}
            </button>
          ))}
        </nav>
        {!resume && task.job && <TaskButton task={task}/>}
        {!resume && applied && !task.job && n.artPhotos?.[0]?.src===applied.src && (
          <div className="na-done" role="status">
            <button onClick={()=>setZoom(true)}><img src={applied.src} alt=""/>讣告照片已更新 · 查看</button>
            <button onClick={()=>changeArt(applied.previous)}>撤销</button>
          </div>
        )}
        {task.warning && <div role="alert">{task.warning}</div>}
      </div>
      {zoom && applied && <Viewer photos={[{src:applied.src}]} start={0} close={()=>setZoom(false)}/>}
      {task.panel && <TaskSheet task={task} publish={()=>submit(true)}/>}
      <div className="nw-scroll" ref={body}>
        {resume ? (
          <section>
            <h2>继续上次的草稿？</h2>
            <p>上次编辑的讣告尚未完成。</p>
            <div className="nw-pair">
              <button
                onClick={() => {
                  task.resume(n.agencyId+':'+p.staffId+':'+resume.id,false);
                  sessionStorage.removeItem(key);
                  setResume(null);
                }}
              >
                放弃草稿
              </button>
              <button
                className="nw-main agent-primary"
                onClick={() => {
                  task.resume(n.agencyId+':'+p.staffId+':'+resume.id,true);
                  change({ ...resume, id: initial.current.id });
                  setResume(null);
                }}
              >
                继续编辑
              </button>
            </div>
          </section>
        ) : step === 0 ? (
          <>
            {tried && !n.name.trim() && <p className="nw-draft">请先填写逝者姓名，再保存草稿。</p>}
            <section className="nw-customer">{p.customerControls}</section>
            <section className="nw-subject">
              <h2>逝者资料</h2>
              <div className="nw-person">
                <div className="nw-photo">
                  {n.artPhotos?.length ? (
                    <ArtCover photos={n.artPhotos} change={changeArt} />
                  ) : p.portraitControl}
                </div>
                <div>
                  {field('name')}
                  <div className="nw-pair">
                    {field('age')}
                    <label>
                      性别
                      <select
                        aria-label="逝者性别"
                        value={n.noticeGender || ''}
                        onChange={(e) => patch({ noticeGender: e.target.value })}
                      >
                        <option value="">选填</option>
                        <option>男</option>
                        <option>女</option>
                      </select>
                    </label>
                  </div>
                </div>
                <Editor
                  task={task}
                  key={JSON.stringify([n.customerId, n.deceasedId])}
                  photos={n.artPhotos || []}
                  enabled={!p.busy}
                  original={p.original}
                  change={changeArt}
                />
              </div>
              {tried && errors.gender && (
                <small data-error="true" role="alert">
                  {errors.gender}
                </small>
              )}
            </section>
            <section>
              <h2>告别安排</h2>
              {field('date', 'date')}
              {field('ceremonyDate', 'datetime-local')}
              {field('location')}
            </section>
            <section>
              <details>
                <summary>
                  家属信息与落款 <small>选填</small>
                  <ChevronDown size={18} />
                </summary>
                <label>
                  逝者与发布人的关系
                  <select
                    value={n.noticeRelation || ''}
                    onChange={(e) => patch({ noticeRelation: e.target.value })}
                  >
                    <option value="">不填写</option>
                    {['父亲', '母亲', '丈夫', '妻子', '祖父', '祖母', '外祖父', '外祖母'].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  离世原因
                  <input
                    maxLength={30}
                    placeholder="仅填写家属同意公开的原因"
                    value={n.deathCause || ''}
                    onChange={(e) => patch({ deathCause: e.target.value })}
                  />
                </label>
                <label>
                  治丧特别说明
                  <textarea
                    rows={2}
                    maxLength={80}
                    value={n.funeralInstructions || ''}
                    onChange={(e) => patch({ funeralInstructions: e.target.value.replace(/[\r\n]+/g, ' ') })}
                  />
                </label>
                <div className="nw-pair">
                  <label>
                    家属落款
                    <input
                      maxLength={40}
                      value={n.familySignature || ''}
                      onChange={(e) => patch({ familySignature: e.target.value })}
                    />
                  </label>
                  <label>
                    落款日期
                    <span className="nw-date">
                      <input
                        type="date"
                        value={n.signedDate || ''}
                        onChange={(e) => patch({ signedDate: e.target.value })}
                      />
                      {!n.signedDate && <span aria-hidden="true">请选择日期</span>}
                    </span>
                  </label>
                </div>
              </details>
            </section>
            {phone}
          </>
        ) : step === 1 ? (
          <>
            <section>
              <h2>讣告风格</h2>
              <div className="nw-styles">
                {styles.map(([value, title]) => (
                  <button
                    key={value}
                    aria-label={title}
                    aria-pressed={n.template === value}
                    onClick={() => patch({ template: value })}
                  >
                    <span className={value}>
                      讣告
                      {n.template === value && (
                        <i>
                          <Check size={14} />
                        </i>
                      )}
                    </span>
                    {title}
                  </button>
                ))}
              </div>
              <MusicField id={n.musicId} open={()=>setMusicOpen(true)}/>
              {musicOpen && <Sheet title="背景音乐" close={()=>setMusicOpen(false)}>
                <MusicList id={n.musicId} choose={musicId=>{
                  change({...latest.current,musicId});
                  setMusicOpen(false);
                }}/>
              </Sheet>}
            </section>
            <section>
              <h2>
                生平与追思 <small>选填</small>
              </h2>
              <textarea
                aria-label="生平与追思"
                rows={3}
                maxLength={1000}
                placeholder="写下生前的经历、爱好，或家人最想说的话…"
                value={n.personNotes || ''}
                onChange={(e) => patch({ personNotes: e.target.value })}
              />
              <button className="nw-write" onClick={() => setSample(compose(n))}>
                <Sparkles size={17} />
                生成讣告正文
              </button>
              {sample && (
                <div className="nw-sample">
                  <strong>正文预览</strong>
                  <p>{sample}</p>
                  <button onClick={() => patch({ text: sample })} disabled={sample.length > 500}>
                    使用这份正文
                  </button>
                  {sample.length > 500 && <small role="alert">超过 500 字，请缩短追思内容。</small>}
                </div>
              )}
            </section>
            <section>
              <h2>
                <Feather size={18} />
                讣告正文 <small>{n.text.length} / 500</small>
              </h2>
              {n.text !== defaultNoticeText(n) && <small>请核对正文中的姓名、日期和地点。</small>}
              <textarea
                aria-label="讣告正文 *"
                rows={9}
                maxLength={500}
                value={n.text}
                onChange={(e) => patch({ text: e.target.value })}
              />
              {invalidText && <small role="alert">请补全正文，最多 500 字。</small>}
              {n.text !== defaultNoticeText(n) && (
                <button
                  onClick={() => {
                    if (confirm('替换现有正文，恢复为当前资料对应的标准正文？'))
                      patch({ text: defaultNoticeText(n) });
                  }}
                >
                  恢复标准正文
                </button>
              )}
            </section>
          </>
        ) : (
          <>
            <div className="geyou-app nw-paper">
              <MusicControl compact id={n.musicId}/>
              <NoticeTemplate
                notice={n}
                phone={p.phone}
                {...artDisplay(n.artPhotos)}
              />
            </div>
            {!p.phone && phone}
            <section>
              <label className="nw-confirm">
                <input
                  type="checkbox"
                  disabled={!p.phone}
                  checked={p.confirmed}
                  onChange={(e) => p.confirmContent(e.target.checked)}
                />
                已与家属确认讣告内容及照片
              </label>
              {n.customerId && <small>发布后，告别时间将同步至客户的服务安排。</small>}
            </section>
          </>
        )}
      </div>
      {!resume && (
        <div className="nw-bottom">
          {step === 0 ? (
            cache && <span role="status">{cache}</span>
          ) : (
            <button onClick={() => go(step - 1)}>{step === 1 ? '上一步' : '返回修改'}</button>
          )}
          <button
            className="nw-main agent-primary"
            disabled={p.busy || (step === 1 && invalidText) || (step === 2 && (!p.confirmed || !p.phone))}
            onClick={() => (step === 2 ? (task.job ? task.open("publish") : submit(true)) : go(step + 1))}
          >
            {['下一步，制作讣告', '预览讣告', '确认发布'][step]}
            {step !== 2 && <ChevronRight size={17} />}
          </button>
        </div>
      )}
    </div>
  );
}
