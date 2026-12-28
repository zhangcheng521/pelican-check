// The public export format never trusts imported scores or HTML.
;(function(root) {
'use strict'
const B=typeof module==='object'?require('./bench.js'):root.PelicanBench
const format='pelican-check/1'
const ids=B.make(42).map(x=>x.id)
const trials=['pelican','hex','timer','interview']
function assert(x,s='文件格式不正确'){ if(!x)throw Error(s) }
function str(x,max=160){
  assert(typeof x==='string'&&x.length<=max,'字段缺失或内容过长')
  return x.trim()
}
function common(r){
  assert(r&&typeof r==='object'&&typeof r.createdAt==='string'&&Number.isFinite(Date.parse(r.createdAt)),'记录时间无效')
  return {model:str(r.model)||'未命名模型',effort:str(r.effort||'')||'未记录',createdAt:new Date(r.createdAt).toISOString()}
}
function run(r){
  const info=common(r)
  assert(r.version===B.version,'题库版本不同，当前仅可导入 '+B.version)
  assert(Number.isInteger(r.seed)&&r.seed>=1&&r.seed<=999999,'试卷号超出范围')
  assert(['manual','api'].includes(r.source),'未知的答题方式')
  assert(r.answers&&typeof r.answers==='object'&&!Array.isArray(r.answers),'缺少答案')
  assert(Object.keys(r.answers).every(id=>ids.includes(id)),'存在无法识别的题号')
  const answers=Object.fromEntries(ids.map(id=>[id,str(r.answers[id]??'',4096)]))
  assert(Object.values(answers).some(Boolean),'没有可评分的答案')
  return {...info,version:r.version,seed:r.seed,source:r.source,answers}
}
function fingerprint(r){
  const info=common(r)
  assert(Number.isFinite(r.confidence)&&r.confidence>=0&&r.confidence<=100,'置信度必须在 0 到 100 之间')
  const match=str(r.match)
  assert(match,'请填写检测出的模型名')
  return {...info,match,confidence:r.confidence}
}
function observation(r){
  const info=common(r)
  assert(trials.includes(r.kind)&&Array.isArray(r.marks)&&r.marks.length===5&&r.marks.every(x=>x===0||x===1),'请检查五项观察结果')
  return {...info,kind:r.kind,marks:r.marks.slice(),note:str(r.note||'',400)}
}
const types={runs:run,observations:observation,fingerprints:fingerprint}
function normalize(data){
  assert(data?.format===format,'仅支持 Pelican Check 导出的 JSON 文件')
  const out={format}
  for(const [key,fn] of Object.entries(types)){
    const rows=data[key]??[]
    assert(Array.isArray(rows)&&rows.length<=500,'每类至多 500 条记录')
    out[key]=rows.map(fn)
  }
  return out
}
function merge(old,input){
  const a=normalize(old), b=normalize(input)
  for(const key of Object.keys(types)){
    const unique=new Map([...a[key],...b[key]].map(r=>[JSON.stringify(r),r]))
    assert(unique.size<=500,'本地此类记录超过 500 条，请先备份并清理部分旧记录')
    a[key]=[...unique.values()].sort((x,y)=>y.createdAt.localeCompare(x.createdAt))
  }
  return a
}
function score(r){
  const tasks=B.make(r.seed)
  const dims={}
  const items=tasks.map(task=>{
    const value=r.answers[task.id]||''
    const check=value?B.grade(task,value):{ok:false,feedback:'未作答'}
    const ok=check.ok===true
    dims[task.dim]=(dims[task.dim]||0)+Number(ok)
    return {task,value,ok,feedback:check.feedback}
  })
  return {items,dims,total:items.filter(i=>i.ok).length,missing:items.filter(i=>!i.value).length}
}
function compare(a,b){
  assert(a.version===B.version&&a.version===b.version&&a.seed===b.seed,'请选择题库版本和试卷号都相同的两次记录')
  const before=score(a),after=score(b)
  const changes=before.items.map((x,i)=>({id:x.task.id,title:x.task.title,delta:Number(after.items[i].ok)-Number(x.ok)})).filter(x=>x.delta)
  return {before,after,changes,delta:after.total-before.total,settingsDiffer:['source','effort','model'].some(k=>a[k]!==b[k])}
}
const api={format,normalize,merge,run,score,compare,observation,fingerprint}
if(typeof module==='object')module.exports=api
else root.PelicanRecords=api
})(globalThis)
