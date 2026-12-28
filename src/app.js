// Browser controller. All model answers are displayed as text, never as markup.
;(() => {
'use strict'
const B=PelicanBench, R=PelicanRecords, C=PelicanChallenges, $=s=>document.querySelector(s)
const KEY='pelican-check:1', CAP=4096
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
  right:'M5 12H19M12 5l7 7-7 7',back:'M19 12H5M12 5l-7 7 7 7',next:'M9 6l6 6-6 6',help:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M9 9a3 3 0 1 1 4 2.8Q12 12 12 14M12 17h.01',
  play:'M6 4l13 8-13 8z',pause:'M8 5v14M16 5v14',close:'M6 6l12 12M6 18L18 6',ok:'M4 12l5 5 11-11',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',shuffle:'M3 12A9 9 0 0 1 18.5 6L21 9M21 4v5h-5M21 12A9 9 0 0 1 5.5 18L3 15M3 20v-5h5',down:'M12 3v12M6 9l6 6 6-6M3 16v5h18v-5',up:'M12 15V3M6 9l6-6 6 6M3 16v5h18v-5',bin:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7',external:'M14 3h7v7M21 3L10 14M9 5H4v15h15v-6',
  book:'M12 6Q9 3 2.5 4v15Q8 18 12 21Q16 18 21.5 19V4Q15 3 12 6v15',
  logic:'M10 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M7 9v6q0 3 3 3h4M17 15V9q0-3-3-3h-1M13 3l-3 3 3 3',
  list:'M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12l1 1 2-2M14 12h2M8 17l1 1 2-2M14 17h2',
  cube:'M12 2L2.8 7.5v10L12 22l9.2-5V7.5L12 2M3 7.5l9 5 9-5M12 12.5V22M7.5 5l9 5',
  code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  search:'M12 21H4V3h11l4 4v3M14 3v5h5M8 9h3M8 13h2M19.5 15.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M18.5 18.5L22 22',
  atom:'M12 11.3a.7.7 0 1 1-.01 0M19 5C16 2 0 16 5 19S23 9 19 5M5 5C2 8 16 24 19 19S8 2 5 5',
  clock:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M12 6v6l4 2',compare:'M3 18h18M6 14V7M12 14V3M18 14v-4',
  fingerprint:'M4 6Q12-2 20 6M2 11C5 3 19 3 22 11M6 19c2-2 2-5 2-7 0-5 8-5 8 0q0 5-2 9M12 12q0 6-2 9M4 12q0 3-1 4M20 12q0 4-1 6',
  local:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
}
const ic=(n,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n==='pause'?3:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`
const logo=`<svg width="47" height="47" viewBox="0 0 52 52" aria-hidden="true" stroke="#163c40" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.3"><path fill="#fffdf2" d="M10 21Q6 16 17 10Q29 1 35 21L33 32L23 36L27 44Q16 49 4 37L12 28L6 29Z"/><path fill="#fa913a" d="M26 25Q28 44 49 30L30 23Z"/><path fill="#ffca46" d="M26 25Q28 19 49 28L49 30Q40 30 26 25Z"/><path fill="#00ac96" d="M5 19C5 2 30-1 35 14L40 16Q27 16 19 20T5 19Z"/><path stroke="#fff2b7" d="M20 7Q26 9 27 14"/><circle cx="21" cy="25" r="1.5"/><path fill="#f26041" d="M8 33L24 37L26 42L6 38Z"/></svg>`
const names=['逻辑推理','指令遵循','数理空间','代码推演','信息提取','物理直觉'], icons=['logic','list','cube','code','search','atom']
const descr=['从多个条件中推出唯一结论','同时满足格式和内容要求','推算位置、方向和几何关系','读懂程序，追踪变量变化','从杂乱记录中找出关键信息','用运动规律判断实际结果']
const navs=[['home','评测台'],['lab','开放挑战'],['history','历史对比'],['finger','模型指纹']]
const btn=(act,txt,cl='btn',v='',attr='')=>`<button type="button" class="${cl}" data-act="${act}" data-v="${esc(v)}" ${attr}>${txt}</button>`
const iconbtn=(act,name,txt,v='')=>btn(act,ic(name),'iconbtn',v,`title="${txt}" aria-label="${txt}"`)
const plate=s=>'#'+String(s).padStart(4,'0')
const date=s=>new Date(s).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
const stamp=()=>new Date().toISOString(), pretty=r=>esc(r.model)+' · '+esc(r.effort)
const tag=(text,cls='')=>`<span class="tag ${cls}">${text}</span>`
const title=(t,desc,actions='')=>`<div class="section-title page-title"><div><h1>${t}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`
const dialog=$('#dialog'),root=$('#app')
let messageTimer,anim=null,view='home',mode=0,seed=42,exam=B.make(seed),db=R.normalize({format:R.format}),persist=true
let draft='',edit=null,lastName='',lastEffort='',shown=null,showingDemo=false,paused=false,refURL='',compareA=0,compareB=0
let marks=[],obsName='',obsEffort='',obsNote='',focusIndex=-1
let syncSnapshot=''
try{
 syncSnapshot=localStorage.getItem(KEY)||''
 if(syncSnapshot)db=R.normalize(JSON.parse(syncSnapshot))
 localStorage.setItem(KEY+'.probe','1');localStorage.removeItem(KEY+'.probe')
}catch{persist=false}
function disk(){
 $('#disk').textContent=persist?'记录保存在当前浏览器':'仅本页有效，请导出备份'
 $('#volatile').hidden=persist
}
function saved(message){
 notify(persist?message:'本地存储不可用，修改仅本页生效。请在「历史对比」中导出备份。')
}
function notify(s){const el=$('#toast');el.textContent=s;el.classList.add('on');clearTimeout(messageTimer);messageTimer=setTimeout(()=>el.classList.remove('on'),3100)}
function save(data){
 const value=JSON.stringify(data)
 if(persist){
   try{
     if((localStorage.getItem(KEY)||'')!==syncSnapshot)throw Error('另一标签页已更新历史。先导出备份，再刷新页面。')
     localStorage.setItem(KEY,value);syncSnapshot=value
   }catch(err){
     if(err.message.startsWith('另一'))throw err
     persist=false
   }
 }
 db=data;disk()
}
function add(key,r){save(R.merge(db,{format:R.format,[key]:[r]}))}
function modal(t,body){
 dialog.innerHTML=`<div class="section-title"><h2>${t}</h2>${iconbtn('close','close','关闭')}</div>${body}`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function warn(t,body,yes,v='',label='确认'){
 modal(t,`<p>${esc(body)}</p><div class="actions end">${btn('close','取消')+btn(yes,label,'btn primary',v)}</div>`)
}
function download(name,content,type='application/json'){
 const url=URL.createObjectURL(new Blob([content],{type}))
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function fileName(prefix){return prefix+'-'+stamp().replace(/[-:T.Z]/g,'').slice(0,17)}
function copy(s){
 const fallback=()=>{
   const a=document.createElement('textarea');a.value=s;(dialog.open?dialog:document.body).append(a);a.select()
   let ok=false;try{ok=document.execCommand('copy')}catch{}
   a.remove()
   if(ok)notify('已复制到剪贴板')
   else {modal('请手动复制',`<textarea readonly id="fallback">${esc(s)}</textarea>`);$('#fallback').select()}
 }
 if(!navigator.clipboard)return fallback()
 navigator.clipboard.writeText(s).then(()=>notify('已复制到剪贴板'),fallback)
}
function go(next){
 if(dialog.open)dialog.close()
 if(anim){anim.destroy();anim=null}
 if(refURL){URL.revokeObjectURL(refURL);refURL=''}
 paused=false;view=next
 const active=['quiz','report'].includes(view)?'home':view
 $('#top').innerHTML=`<div class="wrap navwrap">${btn('go',logo+'<b>鹈鹕评测</b>','brand','home')}<nav>${navs.map(([key,s])=>btn('go',s,active===key?'navlink selected':'navlink',key,active===key?'aria-current="page"':'')).join('')}</nav>${btn('help',ic('help')+'使用指南','quiet help')}</div>`
 root.innerHTML=({home,quiz,report,history:historyView,lab,finger}[next])()
 if(next==='home')mount(0)
 if(next==='quiz')readDraft()
 if(next==='lab')mount(mode)
 if(next==='history')drawComparison()
 disk();window.scrollTo(0,0)
}
function mount(index){
 const stage=$('#stage')
 if(!stage)return
 if(index===0){
   stage.append($('#pelican').content.cloneNode(true))
   const s=stage.querySelector('svg')
   if(view==='home')s.setAttribute('preserveAspectRatio','xMidYMid slice')
   anim={play:()=>s.unpauseAnimations(),pause:()=>s.pauseAnimations(),reset:()=>s.setCurrentTime(0),destroy:()=>s.remove()}
 }else if(index===1)anim=PelicanLab.mount(stage)
 else if(index===2)anim=C.timer(stage)
 if(index<=1&&matchMedia('(prefers-reduced-motion: reduce)').matches)toggle()
}
function toggle(){
 if(!anim)return
 if(paused)anim.play();else anim.pause()
 paused=!paused
 const b=$('[data-act="pause"]')
 if(b){b.innerHTML=ic(paused?'play':'pause');b.setAttribute('aria-label',paused?'播放':'暂停');b.title=paused?'播放':'暂停'}
}
function home(){
 const last=db.runs[0]
 return `<section class="hero">
 <div id="stage" class="hero-art"></div>
 <div class="hero-copy">
 <div class="kicker"><i></i> PELICAN CHECK <span></span> AI 能力评测</div>
 <h1>你的 AI 还在<span>状态<svg viewBox="0 0 118 12" aria-hidden="true"><path d="M3 9Q50 -1 114 6" stroke="#ffb539" stroke-width="5" stroke-linecap="round" fill="none"/></svg></span>吗？</h1>
 <p>把 12 道题一次发给 AI，贴回回答就能评分。<br>用同一份试卷复测，看看哪些能力有变化。</p>
 <div class="actions">${btn('go',(draft?'继续评测':'开始评测')+ic('right',20),'btn primary big','quiz')}${btn('demo',ic('compare',19)+'示例报告','btn ghost big')}</div>
 </div>
 ${btn('pause',ic('pause'),'float-play','','aria-label="暂停" title="暂停"')}
 </section>
 <div class="section-title feature-title"><div class="actions"><h2>本次试卷</h2>${tag(plate(seed),'sheet')}</div><div class="actions"><span class="sub">6 项能力 · 每项 2 题</span>${btn('paper',ic('shuffle',16)+'换一卷','quiet accent')}</div></div>
 <div class="features">${names.map((n,i)=>btn('peek',`<span class="symbol s${i}">${ic(icons[i],25)}</span><span class="feat-text"><b>${n}</b><small>${descr[i]}</small></span>${ic('next',17)}`,'feature',i)).join('')}</div>
 <div class="section-title feature-title"><h2>开放挑战</h2>${btn('go','查看全部'+ic('right'),'quiet accent','lab')}</div>
 <div class="teasers">${C.items.map((x,i)=>btn('lab',`<span class="preview p${i}">${x.art}</span><span class="label">${x.title}${ic('next',15)}</span>`,'teaser',i)).join('')}</div>
 ${last?`<div class="recent panel section-title"><div><small>最近一次评测　${date(last.createdAt)}</small><h3>${pretty(last)}　${R.score(last).total} / 12</h3></div>${btn('go','历史对比'+ic('right'),'btn','history')}</div>`:''}`
}
function peek(i){
 const tasks=exam.slice(i*2,i*2+2)
 modal(names[i]+' · '+plate(seed),tasks.map(x=>`<article class="question"><div class="section-title"><b>${x.id}　${esc(x.title)}</b>${iconbtn('copyQ','copy','复制单题',x.id)}</div><p class="preline">${esc(x.prompt)}</p></article>`).join('')+`<div class="actions end">${btn('go','开始整卷评测'+ic('right'),'btn primary','quiz')}</div>`)
}
function paper(){
 modal('选择试卷',`<p>同一题库版本和试卷号会生成相同的题目。选择新号码可以换一组参数。${draft?' 换卷会清空当前未评分的回答。':''}</p>
 <label>试卷号（1 至 999999）<input id="seed" type="number" min="1" max="999999" value="${seed}"></label>
 <div class="actions end">${btn('random',ic('shuffle')+'随机号码')+btn('confirmPaper','使用这份试卷','btn primary')}</div>`)
}
function setSeed(n){
 if(!Number.isInteger(n)||n<1||n>999999)throw Error('请输入 1 至 999999 之间的整数')
 if(seed!==n){seed=n;exam=B.make(seed);draft='';edit=null}
}
function fields(name='',effort=''){
 return `<div class="form-grid"><label>模型名称<input id="model" maxlength="160" placeholder="例如 GPT、Qwen、小模型 A" value="${esc(name)}"></label>
 <label>推理档位<input id="effort" list="efforts" maxlength="160" placeholder="可选，例如 高" value="${esc(effort)}"></label><datalist id="efforts"><option>默认</option><option>即时</option><option>低</option><option>中</option><option>高</option><option>极高</option></datalist></div>`
}
function quiz(){
 return `${title('整卷评测','试卷 '+plate(seed)+'　·　12 题　·　每题 1 分',btn('go',ic('back')+'返回评测台','btn','home'))}
 <div class="cols"><aside class="panel"><h2><span class="number">1</span>把试卷发给 AI</h2>
 <p>在要测的模型里新建对话，固定模型和推理档位。一次发送整卷，尽量保持工具设置一致。</p>
 <div class="actions">${btn('copy',ic('copy')+'复制 12 道题','btn primary stretch')+iconbtn('promptFile','down','下载试卷文本')}</div>
 <details><summary>预览完整提示词</summary><div class="prompt preline">${esc(B.bundle(exam))}</div></details>
 <div class="aside-note">${ic('local')}<span>网页在本地评分。只需复制试卷，不用提供账号、密钥或聊天链接。</span></div></aside>
 <section class="panel"><h2><span class="number">2</span>贴回模型的回答</h2>
 ${fields(lastName,lastEffort)}
 <label>完整回答<textarea id="answer" maxlength="65000" placeholder="粘贴模型的 12 行回答，例如&#10;Q01: …&#10;Q02: …&#10;Q03: …">${esc(draft)}</textarea></label>
 <div class="section-title smallrow"><span id="status" role="status"></span>${btn('revise','核对识别结果','quiet accent')}</div>
 <div id="warnings"></div>
 <div class="actions end">${btn('grade','评分并保存'+ic('right'),'btn primary big','','id="submit"')}</div>
 </section></div>`
}
function parsed(){
 if(edit)return {answers:edit,warnings:[]}
 return B.split(draft,exam)
}
function readDraft(){
 const {answers,warnings}=parsed()
 const n=exam.filter(x=>answers[x.id]?.trim()).length
 $('#status').textContent=(edit?'已核对 ':'已识别 ')+n+' / 12 题'
 $('#warnings').innerHTML=(draft.trim()&&(warnings.length||n!==12))?`<div class="hint">${esc(warnings.slice(0,3).join(' '))} ${n!==12?'未识别的题会按未作答处理，请先核对。':''}</div>`:''
 $('#submit').disabled=!n
}
function review(){
 const {answers}=parsed()
 modal('核对识别结果',`<p>可按原回复修正识别错位。修改原文后将重新识别。</p><div class="review">${exam.map(x=>`<label>${x.id} · ${esc(x.title)}<input maxlength="4096" id="fix${x.id}" value="${esc(answers[x.id]||'')}"></label>`).join('')}</div><div class="actions end">${btn('fix','确认核对','btn primary')}</div>`)
}
function grade(confirmed){
 const {answers,warnings}=parsed()
 const miss=exam.filter(x=>!answers[x.id]?.trim()).length
 if(!confirmed&&(miss||warnings.length))return warn('要按当前结果评分吗？',miss?'还有 '+miss+' 题未识别，会按未作答计零分。':'存在识别提示，建议先核对答案。','doGrade','','按当前结果评分')
 if(Object.values(answers).some(x=>x.length>CAP))throw Error('单题回答过长，请先核对识别结果')
 shown=R.run({seed,version:B.version,source:'manual',model:lastName,effort:lastEffort,createdAt:stamp(),answers})
 add('runs',shown);showingDemo=false;draft='';edit=null;go('report')
 if(!persist)saved()
}

function demo(){
 const answers=B.split(B.example(exam),exam).answers
 answers.Q02=answers.Q02==='AB'?'CF':'AB';answers.Q07='10,4,3,2,1';answers.Q12='0,0,0,0'
 shown=R.run({seed,model:'示例模型',effort:'演示',source:'manual',version:B.version,createdAt:stamp(),answers})
 showingDemo=true;go('report')
}
function scoreBars(s,prev){
 return names.map((n,i)=>`<div class="barrow"><span>${ic(icons[i])}${n}</span><div class="segments">${[0,1].map(j=>`<i class="${s.dims[n]>j?'fill':''}"></i>`).join('')}</div><b>${prev?prev.dims[n]+' → ':''}${s.dims[n]} / 2</b></div>`).join('')
}
function report(){
 const s=R.score(shown)
 return title(showingDemo?'示例报告':'评测报告',`${pretty(shown)}　·　试卷 ${plate(shown.seed)}　·　${showingDemo?'模拟数据，未写入历史':(shown.source==='api'?'API':'手动')+'　·　'+date(shown.createdAt)}`,btn('poster',ic('down')+'保存成绩图')+btn('again',showingDemo?'开始评测':'同卷复测','btn primary'))+
 `<section class="panel scoreboard"><div class="score-ring" style="--ratio:${s.total*30}deg"><div><strong>${s.total}</strong><span>/ 12</span><small>答对题数</small></div></div><div class="bars">${scoreBars(s)}</div>
 <div class="insight"><h3>这次答得怎么样？</h3><p>${s.total===12?'这份试卷全部答对。可以换一卷，检查遇到新参数时的表现。':'建议先看 '+names.filter(n=>s.dims[n]<2).join('、')+'，展开下方题目可核对每一步。'}${s.missing?' 有 '+s.missing+' 题未作答，计零分。':''}</p><small>单次命中数不能换算为 IQ，也不能证明账号是否受限。</small></div></section>
 <div class="section-title feature-title"><h2>逐题复盘</h2>${btn('go','历史对比'+ic('right'),'quiet accent','history')}</div>
 <section class="panel checks">${s.items.map(({task:x,value,ok,feedback})=>`<details><summary><span class="verdict ${ok?'yes':'no'}">${ic(ok?'ok':'close',15)}</span><span class="mono">${x.id}</span><b>${esc(x.title)}</b><span class="dim">${x.dim}</span></summary>
 <p class="preline">${esc(x.prompt)}</p><div class="two"><div><small>模型答案</small><code>${esc(value||'未作答')}</code></div><div><small>参考答案</small><code>${esc(x.answer)}</code></div></div><p class="notice">${esc(feedback)}　${esc(x.explain)}</p></details>`).join('')}</section>
 <div class="actions end">${btn('go','返回评测台','btn','home')+(!showingDemo?btn('one',ic('down')+'导出这次答卷'):'')}</div>`
}
const removeBtn=(type,i)=>iconbtn('remove','bin','移除记录',type+':'+i)
const full=()=>db.runs.length+db.observations.length+db.fingerprints.length
function historyView(){
 return title('历史对比','选择同一份试卷的两次作答，查看哪些题目发生了变化。',btn('load',ic('up')+'导入记录')+btn('export',ic('down')+'导出全部','btn primary','',full()?'':'disabled'))+
 `<input id="json" type="file" accept=".json,application/json" hidden>
 <section id="comparison" class="panel"></section>
 <div class="section-title feature-title"><h2>客观题记录　${tag(db.runs.length+' 次')}</h2>${btn('go','新建评测'+ic('right'),'quiet accent','quiz')}</div>
 ${db.runs.length?`<div class="panel records">${db.runs.map((a,i)=>`<article><div class="grow"><h3>${esc(a.model)}　${tag(a.source==='api'?'API':'手动')}</h3><small>${date(a.createdAt)}　·　${plate(a.seed)}　·　${esc(a.effort)}</small></div><b class="stat">${R.score(a).total} / 12</b><div class="actions">${btn('result','报告','btn mini',i)+btn('retry','复测','btn mini',i)+removeBtn('runs',i)}</div></article>`).join('')}</div>`:'<p class="dim">暂无客观题记录。命令行导出的 JSON 也可在这里导入。</p>'}
 <div class="section-title feature-title"><h2>开放挑战记录　${tag(db.observations.length+' 次')}</h2>${btn('go','去挑战'+ic('right'),'quiet accent','lab')}</div>
 ${notesList()}<div class="section-title feature-title"><h2>模型指纹　${tag(db.fingerprints.length+' 条')}</h2>${btn('go','记录指纹'+ic('right'),'quiet accent','finger')}</div>
 ${fingerList()}<p class="fine">导出文件包含作答内容、模型名和备注。分享给他人前请检查隐私信息。</p>`
}
function notesList(){
 if(!db.observations.length)return '<p class="dim">暂无人工检查记录。</p>'
 return `<div class="records panel">${db.observations.map((x,i)=>{
 const task=C.items.find(t=>t.kind===x.kind)
 return `<article><div class="grow"><h3>${task.title} · ${pretty(x)}</h3><small>${date(x.createdAt)}　·　人工检查</small><details><summary>查看检查项</summary>${task.criteria.map((s,j)=>`<p>${x.marks[j]?'✓':'×'}　${esc(s)}</p>`).join('')}<p>${esc(x.note)}</p></details></div><b class="stat">${x.marks.reduce((a,b)=>a+b,0)} / 5</b>${removeBtn('observations',i)}</article>`
 }).join('')}</div>`
}
function recentTrend(series){
 if(series.length<3)return ''
 const recent=series.slice(0,10).reverse()
 const missed=recent[0].score.items.map(({task},i)=>({
   id:task.id, title:task.title,
   count:recent.filter(r=>!r.score.items[i].ok).length
 })).filter(x=>x.count>=2).sort((a,b)=>b.count-a.count)
 const columns=recent.map(({record,score})=>`<li title="${date(record.createdAt)} · ${score.total}/12"><b>${score.total}</b><div><i style="height:${score.total/12*100}%"></i></div></li>`).join('')
 const summary=missed.length?'多次失分（含漏答）　'+missed.slice(0,3).map(x=>esc(x.id+' '+x.title)+' × '+x.count).join('　·　'):'每道题最多只错过一次。'
 return `<section class="trend"><div class="section-title"><h3>近期同卷成绩</h3><small>最近 ${recent.length} 次 · 从早到晚 · 满分 12</small></div><ol aria-label="按时间排列的答对题数">${columns}</ol><p>${summary}</p></section>`
}
function drawComparison(changed=false){
 const rows=db.runs,box=$('#comparison')
 if(!rows.length){box.innerHTML=`<div class="empty">${ic('compare',37)}<h3>从第一份答卷开始</h3><p>保存评测后，这里会显示按试卷号分组的对比。</p>${btn('go','开始评测','btn primary','quiz')}</div>`;return}
 if(!changed){
  const candidate=rows.findIndex((r,i)=>rows.some((b,j)=>j>i&&r.seed===b.seed))
  compareB=Math.max(0,candidate)
  compareA=candidate<0?0:rows.findIndex((r,i)=>i>candidate&&r.seed===rows[candidate].seed)
 }
 const a=rows[compareA],options=rows.map((x,i)=>({x,i})).filter(({x,i})=>x.seed===a.seed&&i!==compareA)
 if(!options.some(o=>o.i===compareB))compareB=options[0]?.i??-1
 const b=rows[compareB], option=(x,i,n)=>`<option value="${i}" ${i===n?'selected':''}>${plate(x.seed)} · ${pretty(x)} · ${date(x.createdAt)} · ${x.source==='api'?'API':'手动'}</option>`
 let out=`<div class="form-grid"><label>基准记录<select id="baseline">${rows.map((x,i)=>option(x,i,compareA)).join('')}</select></label><label>对比记录<select id="later" ${b?'':'disabled'}>${b?options.map(({x,i})=>option(x,i,compareB)).join(''):'<option>暂无同卷记录</option>'}</select></label></div>`
 if(!b)out+=`<div class="section-title"><p>再做一次 ${plate(a.seed)}，就能逐题对比。</p>${btn('retry','同卷复测'+ic('right'),'btn primary',compareA)}</div>`
 else {
  const s=R.compare(a,b)
  const series=rows.filter(x=>x.seed===b.seed&&x.model===b.model&&x.source===b.source&&x.effort===b.effort).map(record=>({record,score:R.score(record)}))
  const same=series.map(r=>r.score.total).sort((x,y)=>x-y)
  const median=(same[Math.floor((same.length-1)/2)]+same[Math.floor(same.length/2)])/2
  out+=`<div class="duel"><div><div class="bigscore">${s.before.total} → ${s.after.total} ${tag(s.delta===0?'持平':(s.delta>0?'+':'')+s.delta+' 题',s.delta<0?'orange':'')}</div>
    <p>${s.changes.length?s.changes.map(z=>esc(z.title)+'（'+(z.delta>0?'转对':'转错')+'）').join('、'):'各题对错一致。'}</p>
    <small>对比模型在同卷、同档、同来源下共测 ${same.length} 次，中位数 ${median}/12，范围 ${same[0]}–${same.at(-1)}。</small></div>
    <div class="bars">${scoreBars(s.after,s.before)}</div></div>
    ${recentTrend(series)}
    <div class="hint">${s.settingsDiffer?'两次的模型、档位或来源有差异，不能据此推断同一模型的变化。':'建议在相同设置下新建对话复测至少三次，同时检查工具开关和漏答。'}${s.before.missing+s.after.missing?' 存在未作答题，请先核对识别结果。':''}</div>`
 }
 box.innerHTML=out
}
function fingerList(){
 return db.fingerprints.length?`<div class="panel records">${db.fingerprints.map((x,i)=>`<article><div class="grow"><h3>${pretty(x)} → ${esc(x.match)}</h3><small>${date(x.createdAt)}　·　手动录入</small></div><b class="stat">${x.confidence}%</b>${removeBtn('fingerprints',i)}</article>`).join('')}</div>`:'<p class="dim">暂无指纹记录。</p>'
}
function finger(){
 return title('模型指纹','记录外部测试的匹配结果，单独查看，不计入能力分。')+
 `<div class="cols"><aside class="panel"><span class="symbol s2">${ic('fingerprint',27)}</span><h2>如何检测？</h2>
 <p>用 Dubias 的手动模式。将三条提示词分别发送到三个新对话，固定模型和推理档位，让模型直接作答，再把数字贴回检测网站。</p>
 <p>记录排名第一的模型及置信度。这个百分比只描述它在参考库里的匹配程度，不等于账号正常的概率。</p>
 <a href="https://lm.ikale.io/" target="_blank" rel="noreferrer noopener" class="btn">打开 Dubias ${ic('external',16)}</a>
 <div class="aside-note">${ic('local')}<span>外部网站需联网。手动测试无需交出 API Key、Cookie 或其他凭据。</span></div></aside>
 <section class="panel"><h2>添加一条记录</h2>${fields(lastName,lastEffort)}
 <label>首位匹配模型<input id="match" maxlength="160" placeholder="填写检测页面的首位候选名称"></label>
 <label>置信度（%）<input id="confidence" type="number" min="0" max="100" step="any" placeholder="0–100"></label>
 <div class="actions end">${btn('saveFinger','保存记录','btn primary')}</div></section></div>
 <h2 class="feature-title">指纹历史</h2>${fingerList()}`
}

function lab(){
 const item=C.items[mode]
 return title('开放挑战','把题目发给模型，再按下面的标准逐项检查。每项独立记录，不与客观题相加。')+
 `<div class="tabs">${C.items.map((x,i)=>btn('lab',x.title,'btn '+(mode===i?'primary':''),i)).join('')}</div>
 <section class="labgrid"><div><div class="panel brief"><div class="section-title"><h2>${item.title}</h2>${btn('copyChallenge',ic('copy')+'复制题目','btn primary')}</div>
 <details ${mode===3?'':'open'}><summary>任务要求${mode===3?' · 模拟访谈约 '+Math.round(item.prompt.length/1000)+' 千字':''}</summary><p class="prompt preline">${esc(item.prompt)}</p></details></div>
 <div class="panel reference"><div class="section-title"><h3>参考作品</h3>
 <div class="actions">${mode===0?iconbtn('svg','down','保存鹈鹕 SVG'):''}${mode<2?iconbtn('reset','shuffle','复位')+iconbtn('pause','pause','暂停'):''}</div></div>
 ${mode===3?`<details><summary>展开参考答案和对应证据</summary><p class="preline">${esc(PelicanInterview.reference)}</p></details>`:'<div id="stage" class="example"></div>'}
 ${mode===0?`<div class="upload"><label class="btn">${ic('up')}对照本地 SVG<input hidden id="userSvg" type="file" accept=".svg,image/svg+xml"></label><small>仅以图片方式显示</small></div><div id="userPic"></div>`:''}
 </div></div>
 <aside class="panel judge"><h2>人工检查</h2><p>逐项标记待测作品的表现。可用其他画风，只核对要求是否满足。</p>
 ${item.criteria.map((s,i)=>`<div class="criterion"><span>${i+1}. ${esc(s)}</span><div class="actions">${[1,0].map(n=>btn('mark',n?'通过':'未通过','choice',i+':'+n,'aria-pressed="false"')).join('')}</div></div>`).join('')}
 ${fields(obsName,obsEffort)}
 <label>备注（可选）<textarea id="note" maxlength="400" placeholder="例如右脚在踏板最高点时脱离了踏板"></textarea></label>
 <div class="section-title"><small id="tally">已检查 0 / 5</small>${btn('saveObs','保存检查','btn primary','','id="saveObs" disabled')}</div>
 <p class="fine">请在可信的隔离环境里检查生成的代码。这里不运行模型返回的脚本。</p></aside></section>`
}
function chooseLab(i){
 if(view==='lab'&&mode===i)return
 if(view==='lab'&&(marks.some(x=>x!=null)||obsNote))return warn('切换挑战？','切换会清空本次未保存的检查项和备注。','switchLab',i,'继续切换')
 switchLab(i)
}
function switchLab(i){
 mode=i;marks=Array(5).fill(null);obsNote='';go('lab')
}
function mark(v){
 const [i,n]=v.split(':').map(Number);marks[i]=n
 document.querySelectorAll('[data-act="mark"]').forEach(b=>{
  const [j,x]=b.dataset.v.split(':').map(Number)
  b.setAttribute('aria-pressed',String(marks[j]===x))
 })
 const count=marks.filter(x=>x!=null).length
 $('#tally').textContent='已检查 '+count+' / 5　·　通过 '+marks.filter(Boolean).length+' 项'
 $('#saveObs').disabled=count!==5
}
function help(){
 modal('使用指南',`<h3>先做一次基准评测</h3><p>在评测台选择试卷，复制整卷到新的 AI 对话。原样粘贴回答，核对 12 个题号再评分。每题 1 分，缺答计零分。用「示例报告」可以先看效果。</p>
 <h3>怎样看变化？</h3><p>保持卷号、模型、推理档位和工具设置一致，每次使用新对话。建议至少测三次，先看中位数，再看哪些题反复答错。试卷是小样本，不提供人类 IQ 或账号风控结论。</p>
 <h3>动画、编程和长文本</h3><p>开放挑战由你按五项标准检查，只保存判断和备注。模型指纹由外部工具给出，页面只记录你手动填写的结果。两类都不参与 12 分计分。</p>
 <h3>离线与备份</h3><p>此网页不调用模型或上传回答，也不需要密钥。历史记录仅在当前浏览器内保存，移动文件或清理浏览器数据前请导出 JSON。公开源代码里附有可选的批量复测工具。</p>`)
}
function retry(r,ok=false){
 if(draft&&!ok){focusIndex=db.runs.indexOf(r);return warn('开始同卷复测？','未评分的回答将被清空。','retryOK','','继续复测')}
 setSeed(r.seed);draft='';edit=null;lastName=r.model==='未命名模型'?'':r.model;lastEffort=r.effort==='未记录'?'':r.effort;go('quiz')
}
function updateFields(){
 lastName=$('#model').value.trim();lastEffort=$('#effort').value.trim()
}
function importFile(file){
 if(!file)return
 if(file.size>12*1024*1024)throw Error('导入文件过大，请使用 12 MB 以内的 JSON')
 return file.text().then(raw=>{
   let input
   try{input=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{throw Error('无法解析 JSON，请使用原始导出文件')}
   const before=full(),next=R.merge(db,input)
   save(next);go('history');saved('已新增 '+(full()-before)+' 条记录，重复项自动跳过')
 })
}
function picture(file){
 if(!file)return
 if(!/\.svg$/i.test(file.name)||file.size>3000000)throw Error('请选择小于 3 MB 的 SVG 文件')
 if(refURL)URL.revokeObjectURL(refURL)
 const img=new Image();img.alt='本地对照作品'
 refURL=URL.createObjectURL(new Blob([file],{type:'image/svg+xml'}))
 img.onerror=()=>notify('图片无法解析，请检查 SVG 格式')
 img.src=refURL
 $('#userPic').replaceChildren(img)
}
function exportData(data){download(fileName('pelican')+'.json',JSON.stringify(data,null,2))}
const actions={
 go:v=>{
   if(v==='lab')return chooseLab(0)
   if(view==='lab'&&(marks.some(x=>x!=null)||obsNote))return warn('离开挑战？','当前检查尚未保存，离开会丢失未保存的标记和备注。','leave',v,'离开')
   go(v)
 },
 leave:v=>go(v),help,close:()=>dialog.close(),demo,peek:v=>peek(+v),paper,
 random:()=>{$('#seed').value=1+Math.floor(Math.random()*999999)},
 confirmPaper:()=>{setSeed(Number($('#seed').value));go('home')},
 copyQ:v=>copy(exam.find(x=>x.id===v).prompt),copy:()=>copy(B.bundle(exam)),
 promptFile:()=>download('Pelican-'+seed+'.txt',B.bundle(exam),'text/plain;charset=utf-8'),
 revise:review,fix:()=>{edit=Object.fromEntries(exam.map(x=>[x.id,$('#fix'+x.id).value.trim()]));dialog.close();readDraft()},
 grade:()=>{updateFields();grade(false)},doGrade:()=>grade(true),result:v=>{shown=db.runs[+v];showingDemo=false;go('report')},
 poster:()=>PelicanPoster.download(shown,R.score(shown),B.version,showingDemo),one:()=>exportData({format:R.format,runs:[shown]}),
 again:()=>showingDemo?go('quiz'):retry(shown),retry:v=>retry(db.runs[+v]),retryOK:()=>retry(focusIndex<0?shown:db.runs[focusIndex],true),
 load:()=>$('#json').click(),export:()=>exportData(db),
 remove:v=>warn('移除这条记录？',persist?'将从此浏览器的历史中移除，其他记录不变。可以先导出备份。':'当前只能从本页移除，重新打开后旧记录可能还在。','confirmRemove',v,'确认移除'),
 confirmRemove:v=>{const [key,i]=v.split(':');save({...db,[key]:db[key].filter((_,j)=>j!==Number(i))});go(view);saved('记录已移除')},
 lab:v=>chooseLab(Number(v)),switchLab:v=>switchLab(Number(v)),pause:toggle,reset:()=>anim.reset(),mark,
 copyChallenge:()=>copy(C.items[mode].prompt),svg:()=>download('鹈鹕骑行.svg',new XMLSerializer().serializeToString($('#stage svg')),'image/svg+xml'),
 saveObs:()=>{obsName=$('#model').value.trim();obsEffort=$('#effort').value.trim();add('observations',{kind:C.items[mode].kind,model:obsName,effort:obsEffort,marks,note:obsNote,createdAt:stamp()});marks=[];obsNote='';go('history');saved('检查结果已记录')},
 saveFinger:()=>{
   const confidence=$('#confidence').value
   if(!confidence||!$('#model').value.trim())throw Error('请填写所选模型与置信度')
   add('fingerprints',{createdAt:stamp(),model:$('#model').value,effort:$('#effort').value,match:$('#match').value,confidence:Number(confidence)})
   go('finger');saved('指纹已记录，不参与能力计分')
 }
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('button[data-act]')
 if(!b||b.disabled)return
 try{await actions[b.dataset.act](b.dataset.v)}catch(e){notify(e.message);if(dialog.open){let err=dialog.querySelector('.error');if(!err){err=document.createElement('p');err.className='error';dialog.append(err)}err.textContent=e.message}}
})
document.addEventListener('input',e=>{
 switch(e.target.id){
 case 'answer':draft=e.target.value;edit=null;readDraft();break
 case 'model':case 'effort':if(view==='quiz')updateFields();break
 case 'note':obsNote=e.target.value;break
 }
})
document.addEventListener('change',async e=>{
 try{
   if(e.target.id==='json'){const f=e.target.files[0];e.target.value='';await importFile(f)}
   if(e.target.id==='userSvg')picture(e.target.files[0])
   if(e.target.id==='baseline'){compareA=Number(e.target.value);drawComparison(true)}
   if(e.target.id==='later'){compareB=Number(e.target.value);drawComparison(true)}
 }catch(err){notify(err.message)}
})
go('home')
})()
