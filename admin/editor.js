/* IDMCR editor. Only GitHub authorizes writes; credentials never leave this tab
 * except for authenticated requests to api.github.com. No password database,
 * persistent tokens, third-party scripts, or client-side "secret" bypass.
 */
'use strict';
const $ = id => document.getElementById(id);
const API = 'https://api.github.com';
const REPO = '/repos/KHYTV/idmcr';
const MAX_IMAGE = 10 * 1024 * 1024;
const state = { token:'', branch:'', head:'', tree:'', files:null, kind:'news', view:'news', id:null, image:'', upload:null, previewUrl:'', busy:false, dirty:false, generation:0 };
const datestr = () => new Date().toLocaleDateString('sv-SE', {timeZone:'Asia/Seoul'});
const escPath = p => p.split('/').map(encodeURIComponent).join('/');
const clone = o => structuredClone(o);
const make = (tag, attrs={}, ...children) => {
  const el=document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)) { if(v !== undefined && v !== null) el[k]=v; }
  for (const c of children) el.append(c instanceof Node?c:document.createTextNode(String(c)));
  return el;
};
function message(text, error=false, href=null) {
  const box=$('message'); box.replaceChildren(document.createTextNode(text));box.hidden=false;box.dataset.error=String(error);
  if(href)box.append(make('a',{href,target:'_blank',rel:'noopener noreferrer'},'GitHub에서 확인 →'));
}
function clearMessage() { $('message').hidden=true; }
function busy(flag) {
  state.busy=flag;
  for(const id of ['login','logout','write-notice','write-news','write-project','new','reload','collection','search','save','preview','image-file','remove-image','placeholder','image-alt-ko','image-alt-en']) $(id).disabled=flag;
  $('records').querySelectorAll('button').forEach(x=>x.disabled=flag);
  $('fields').querySelectorAll('input,select,textarea').forEach(x=>x.disabled=flag || x.dataset.locked==='true');
  $('edit-form').querySelectorAll('input[name=destination]').forEach(x=>x.disabled=flag);
}
async function api(path, method='GET', data) {
  if(!state.token)throw new Error('다시 로그인해 주세요.');
  const res=await fetch(API+path,{method,headers:{Authorization:'Bearer '+state.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,cache:'no-store',credentials:'omit',redirect:'error'});
  if(!res.ok){
    if(res.status===401)throw new Error('토큰이 만료되었거나 올바르지 않습니다. 다시 발급하여 로그인하세요.');
    if(res.status===403||res.status===404)throw new Error('저장소 접근 권한이 없거나 요청이 제한되었습니다. 토큰의 저장소와 Contents/Pull requests 권한을 확인하세요.');
    if(res.status===409||res.status===422)throw new Error('GitHub에서 변경을 거부했습니다. 최신 데이터를 불러오거나 브랜치 보호 설정을 확인하세요.');
    throw new Error('GitHub 요청 실패 ('+res.status+'). 잠시 후 다시 시도하세요.');
  }
  return res.json();
}
function base64(bytes) {
  let binary='';
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(binary);
}
function decode(content) {
  return Uint8Array.from(atob(content.replace(/\s/g,'')), c=>c.charCodeAt(0));
}
async function getHead() {
  const ref=await api(REPO+'/git/ref/heads/'+escPath(state.branch));
  return ref.object.sha;
}
async function load() {
  const head=await getHead(),commit=await api(REPO+'/git/commits/'+head);
  const files=await Promise.all(DCLValidate.FILES.map(async name=>{
    const f=await api(REPO+'/contents/data/'+name+'.json?ref='+encodeURIComponent(head));
    if(f.encoding!=='base64'||!f.content)throw new Error(name+'.json을 불러올 수 없습니다.');
    return [name,new TextDecoder().decode(decode(f.content))];
  }));
  state.head=head;state.tree=commit.tree.sha;state.files=Object.fromEntries(files);
}
const data = name=>JSON.parse(state.files[name]);
function normalItems() {
  const items = data(state.kind).items;
  return state.kind==='projects' ? items : items.filter(n => state.view==='notice' ? n.category==='notice' : n.category!=='notice');
}
const VIEW_LABELS = {notice:'공지사항',news:'연구소 소식',projects:'연구 프로젝트'};
const requestedWrite = new URLSearchParams(location.search).get('write');
const writeIntent = Object.hasOwn(VIEW_LABELS, requestedWrite) ? requestedWrite : null;
if(writeIntent){$('login-intent').textContent=VIEW_LABELS[writeIntent]+' 작성: 로그인하면 작성 화면이 열립니다.';$('login-intent').hidden=false;}
function selectView(view) {
  if(!Object.hasOwn(VIEW_LABELS,view))view='news';
  state.view=view; state.kind=view==='projects'?'projects':'news';
  $('collection').value=view; $('new').textContent='+ '+VIEW_LABELS[view]+' 작성'; $('search').value='';
  resetEditor();renderList();
}
function startNew(view){
  if(state.busy||!allowDiscard())return;
  selectView(view);edit(null);$('title-ko').focus({preventScroll:true});
  // On phones, place the editor at the top of the viewport after a write shortcut.
  if(matchMedia('(max-width:780px)').matches)$('edit-title').scrollIntoView({block:'start'});
}
function updateSaveLabel(){
  $('save').textContent=document.querySelector('input[name=destination]:checked').value==='direct'?'게시하기':'검토 요청 저장';
}
function allowDiscard() {return !state.dirty||confirm('저장하지 않은 변경 사항을 버리시겠습니까?');}
function markDirty(){state.dirty=true;$('post-preview').hidden=true;}
function resetPreviewUrl(){if(state.previewUrl)URL.revokeObjectURL(state.previewUrl);state.previewUrl='';}
function resetEditor() {
  resetPreviewUrl();state.id=null;state.image='';state.upload=null;state.dirty=false;state.generation++;
  $('edit-form').hidden=true;$('post-preview').hidden=true;$('fields').replaceChildren();$('record-note').textContent='목록에서 게시물을 선택하거나 새 게시물을 작성하세요.';
}
function renderList() {
  const q=$('search').value.toLowerCase().trim();
  const items=normalItems().filter(r=>[r.title?.ko,r.title?.en,r.id].join(' ').toLowerCase().includes(q)).sort((a,b)=>String(b.date||b.start).localeCompare(String(a.date||a.start)));
  $('records').replaceChildren(...items.map(item=>{
    const button=make('button',{type:'button',className:'admin-record',disabled:state.busy},item.title.ko || item.title.en || item.id,
      make('span',{},[item.date||item.start,item.placeholder?'예시':'',item.id].filter(Boolean).join(' · ')));
    button.setAttribute('aria-current',String(item.id===state.id));button.addEventListener('click',()=>{if(allowDiscard())edit(item);});return button;
  }));
  if(!items.length)$('records').append(make('p',{className:'muted'},'해당 게시물이 없습니다.'));
}
const blankL = ()=>({ko:'',en:''});
function blank() {
  const id=datestr()+'-'+(state.view==='projects'?'project':state.view)+'-'+crypto.randomUUID().slice(0,8);
  if(state.kind==='news')return {id,category:state.view==='notice'?'notice':'news',date:datestr(),pinned:false,title:blankL(),summary:blankL(),body:{ko:[],en:[]},author:null,event:null,externalUrl:'',outlet:null,image:'',imageAlt:null,links:[],people:[],projects:[],publications:[],areas:[],placeholder:false};
  return {id,title:blankL(),summary:blankL(),question:blankL(),method:blankL(),description:{ko:[],en:[]},status:'active',start:datestr().slice(0,7),end:null,areas:[],lead:[],members:[],funding:null,publications:[],tools:[],news:[],figure:null,links:[],tags:[],image:'',imageAlt:null,placeholder:false};
}
let original=null;
function field(id, label, value='', opts={}) {
  let el;
  if(opts.options){
    el=make('select',{id,multiple:!!opts.multiple,required:!!opts.required});
    for(const [val,title] of opts.options){const o=make('option',{value:val,textContent:title});o.selected=opts.multiple?(value||[]).includes(val):String(value??'')===val;el.append(o);}
  }else if(opts.long){el=make('textarea',{id,value:value??'',rows:opts.rows||4,required:!!opts.required});}
  else{el=make('input',{id,type:opts.type||'text',value:value??'',required:!!opts.required,placeholder:opts.placeholder||'',pattern:opts.pattern,maxLength:opts.maxLength||524288});}
  if(opts.locked){el.disabled=true;el.dataset.locked='true';}
  return make('label',{},label,el);
}
function grid(...nodes){return make('div',{className:'admin-grid'},...nodes);}
function bilingual(key,label,v,opts={}) {
  const val = lang => Array.isArray(v?.[lang]) ? v[lang].join('\n\n') : v?.[lang] || '';
  return grid(field(key+'-ko',label+' (한글)',val('ko'),{...opts,required:opts.required!==false}),field(key+'-en',label+' (English)',val('en'),{...opts,required:false}));
}
function options(name,fieldName='name'){return data(name).items.map(x=>[x.id,x[fieldName]?.ko||x[fieldName]?.en||x.id]);}
function check(id,label,checked){return make('label',{className:'admin-check'},make('input',{type:'checkbox',id,checked:!!checked}),label);}
function edit(item) {
  resetPreviewUrl();state.generation++;state.id=item?.id||null;original=clone(item||blank());state.image=original.image||'';state.upload=null;state.dirty=false;
  const n=original, f=$('fields');f.replaceChildren();
  $('edit-title').textContent=(state.kind==='projects'?'연구 프로젝트':n.category==='notice'?'공지사항':'연구소 소식')+(state.id?' 수정':' 작성');
  $('record-note').textContent=state.id?'ID는 기존 상세 페이지 주소를 유지하기 위해 수정할 수 없습니다.':'고유 ID가 자동 생성되었습니다. 제목과 본문을 입력해 게시하세요.';
  f.append(grid(field('id','고유 ID',n.id,{required:true,locked:!!state.id,pattern:'[a-z0-9]+(?:-[a-z0-9]+)*',maxLength:100,placeholder:'2027-01-01-new-research'}),
    state.kind==='news'?field('date','게시일',n.date,{required:true,type:'date'}):field('status','진행 상태',n.status,{options:[['active','진행 중'],['planned','예정'],['completed','완료']]})));
  if(state.kind==='news'){
    f.append(grid(field('category','분류',n.category,{options:[['notice','공지사항'],['news','연구소 소식'],['event','행사'],['media','언론 보도'],['award','수상']]}),field('author','작성자',n.author||'',{options:[['','선택 안 함'],...options('people')]})),
      check('pinned','메인 슬라이드에 우선 노출 (다른 고정 글 해제)',n.pinned));
  }else{
    f.append(grid(field('start','시작일 (YYYY-MM 또는 YYYY-MM-DD)',n.start,{required:true,pattern:'[0-9]{4}-[0-9]{2}(-[0-9]{2})?'}),
      field('end','종료일 (선택)',n.end,{pattern:'[0-9]{4}-[0-9]{2}(-[0-9]{2})?'})));
  }
  f.append(bilingual('title','제목',n.title),bilingual('summary',state.kind==='news'?'요약 (선택, 비우면 본문에서 자동 생성)':'요약',n.summary,{long:true,rows:3,required:state.kind!=='news'}));
  if(state.kind==='news'){
    f.append(bilingual('body','본문 (빈 줄로 문단 구분)',n.body,{long:true,rows:8}),
      grid(field('externalUrl','외부 기사 URL (선택)',n.externalUrl,{type:'url'}),field('relatedProjects','관련 프로젝트',n.projects||[],{options:options('projects','title'),multiple:true})),
      bilingual('outlet','언론사 (선택)',n.outlet,{required:false}));
    const ev=n.event||{},eventBox=make('fieldset',{id:'event-box'},make('legend',{},'행사 정보'),
      grid(field('event-start','시작',ev.start||'',{type:'datetime-local'}),field('event-end','종료',ev.end||'',{type:'datetime-local'})),
      bilingual('event-location','장소',ev.location,{required:false}),check('event-online','온라인 참여 가능',ev.online),
      grid(field('event-url','참가 신청 URL',ev.registerUrl||'',{type:'url'})));
    f.append(eventBox);
    function updateEvent(){const event=$('category').value==='event';eventBox.hidden=!event;$('event-start').required=event;$('event-location-ko').required=event;}
    $('category').addEventListener('change',updateEvent);updateEvent();
  }else{
    f.append(bilingual('question','연구 질문 (선택)',n.question,{required:false}),bilingual('method','연구 방법 (선택)',n.method,{required:false}),bilingual('description','상세 설명 (빈 줄로 문단 구분)',n.description,{long:true,rows:8}),
      grid(field('lead','연구 책임자',n.lead,{options:options('people'),multiple:true}),field('members','연구 참여자',n.members,{options:options('people'),multiple:true})),
      bilingual('funding','연구비 지원 (선택)',n.funding,{required:false}));
  }
  f.append(grid(field('areas','연구 분야 (복수 선택 가능)',n.areas||[],{options:options('areas'),multiple:true})));
  $('image-alt-ko').value=n.imageAlt?.ko||'';$('image-alt-en').value=n.imageAlt?.en||'';
  $('image-file').value='';$('placeholder').checked=!!n.placeholder;$('post-preview').hidden=true;$('edit-form').hidden=false;
  showImage();renderList();clearMessage();
}
function showImage() {
  const image=$('image-preview');image.hidden=true;$('image-path').textContent=state.upload?'새 이미지 (저장 시 업로드)':state.image||'등록된 이미지 없음';
  if(state.upload&&state.previewUrl){image.src=state.previewUrl;image.hidden=false;}
  else if(/^assets\/img\/[A-Za-z0-9_./-]+$/.test(state.image)&&!state.image.includes('..')) { image.src='../'+state.image;image.hidden=false; }
}
async function prepareImage(file) {
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>MAX_IMAGE)throw new Error('JPG, PNG, WebP 형식의 10MB 이하 이미지가 필요합니다.');
  const bitmap=await createImageBitmap(file);
  try{
    const factor=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.89));
    if(!blob||blob.type!=='image/webp')throw new Error('이미지 변환에 실패했습니다.');
    return blob;
  }finally{bitmap.close();}
}
const val=id=>$(id).value.trim();
const multi=id=>Array.from($(id).selectedOptions,o=>o.value);
const localized=key=>({ko:val(key+'-ko'),en:val(key+'-en')});
const paragraphs=key=>{const x=localized(key);return {ko:x.ko.split(/\n\s*\n|\n/).map(s=>s.trim()).filter(Boolean),en:x.en.split(/\n\s*\n|\n/).map(s=>s.trim()).filter(Boolean)};};
function httpsOnly(value) { if(!value)return '';const u=new URL(value);if(u.protocol!=='https:')throw new Error('외부 링크는 https:// 주소만 허용됩니다.');return u.href;}
function record(imagePath) {
  const n=clone(original);n.id=val('id');n.title=localized('title');n.summary=localized('summary');n.areas=multi('areas');n.placeholder=$('placeholder').checked;
  if(!n.placeholder && [n.title.ko,n.title.en].some(title=>/^(\[예시\]|\[Example\])/i.test(title)))throw new Error('실제 게시물로 저장하려면 제목에서 예시 문구를 제거하세요.');
  n.image=imagePath;n.imageAlt=imagePath?{ko:val('image-alt-ko'),en:val('image-alt-en')}:null;
  if(imagePath&&!n.imageAlt.ko)throw new Error('이미지의 한글 대체 설명을 입력하세요.');
  if(state.kind==='news'){
    n.date=val('date');n.category=val('category');n.pinned=$('pinned').checked;n.author=val('author')||null;n.body=paragraphs('body');
    if(!n.summary.ko)n.summary.ko=n.body.ko.join(' ').slice(0,160);
    if(!n.summary.en)n.summary.en=n.body.en.join(' ').slice(0,160);
    n.projects=multi('relatedProjects');
    n.externalUrl=httpsOnly(val('externalUrl'));const o=localized('outlet');n.outlet=o.ko||o.en?o:null;
    n.event=n.category==='event'?{start:val('event-start'),end:val('event-end')||null,location:localized('event-location'),online:$('event-online').checked,registerUrl:httpsOnly(val('event-url'))||null}:null;
    if(n.event?.end&&n.event.end<n.event.start)throw new Error('행사 종료 시각은 시작 시각 이후여야 합니다.');
  }else{
    n.status=val('status');n.start=val('start');n.end=val('end')||null;for(const k of ['question','method']){const x=localized(k);n[k]=x.ko||x.en?x:null;}n.description=paragraphs('description');n.lead=multi('lead');n.members=multi('members');
    const funding=localized('funding');n.funding=funding.ko||funding.en?funding:null;
    if(n.end&&n.end<n.start)throw new Error('종료일은 시작일 이후여야 합니다.');
  }
  return n;
}
function editedFiles(n) {
  const d=data(state.kind);
  if(!state.id&&d.items.some(p=>p.id===n.id))throw new Error('이미 존재하는 ID입니다. 다른 ID를 입력하세요.');
  if(state.id)d.items=d.items.map(p=>p.id===state.id?n:p);else d.items.unshift(n);
  if(n.pinned&&state.kind==='news')d.items.forEach(p=>{if(p.id!==n.id)p.pinned=false;});
  const files={...state.files,[state.kind]:JSON.stringify(d,null,2)+'\n'};
  const result=DCLValidate.validate(files);
  if(result.errors.length)throw new Error('데이터 검증 오류:\n'+result.errors.slice(0,8).map(DCLValidate.format).join('\n'));
  return {files,result};
}
async function createBlob(bytes){return (await api(REPO+'/git/blobs','POST',{content:base64(bytes),encoding:'base64'})).sha;}
async function save() {
  if(state.busy||!$('edit-form').reportValidity())return;
  clearMessage();
  try{
    const direct=document.querySelector('input[name=destination]:checked').value==='direct';
    const newImage=state.upload?'assets/img/uploads/'+val('id')+'-'+crypto.randomUUID().slice(0,12)+'.webp':state.image;
    const n=record(newImage),{files,result}=editedFiles(n);
    const warn=result.warnings.filter(w=>w.id===n.id);
    if(warn.length&&!confirm('다음 항목을 확인해 주세요.\n'+warn.map(DCLValidate.format).join('\n')+'\n계속 저장하시겠습니까?'))return;
    if(direct&&!confirm('실제 웹사이트에 게시하시겠습니까? 이 변경은 '+state.branch+' 브랜치에 반영됩니다.'))return;
    busy(true);message('최신 저장소 상태 확인 및 저장 중…');
    if(await getHead()!==state.head)throw new Error('다른 변경이 먼저 게시되었습니다. 최신 데이터로 새로고침한 뒤 다시 작성하세요.');
    const entries=[];
    if(state.upload)entries.push({path:newImage,mode:'100644',type:'blob',sha:await createBlob(new Uint8Array(await state.upload.arrayBuffer()))});
    entries.push({path:'data/'+state.kind+'.json',mode:'100644',type:'blob',sha:await createBlob(new TextEncoder().encode(files[state.kind]))});
    const tree=await api(REPO+'/git/trees','POST',{base_tree:state.tree,tree:entries});
    const msg=(state.id?'Update ':'Create ')+state.kind+' '+n.id;
    const commit=await api(REPO+'/git/commits','POST',{message:msg,tree:tree.sha,parents:[state.head]});
    if(direct){
      await api(REPO+'/git/refs/heads/'+escPath(state.branch),'PATCH',{sha:commit.sha,force:false});
      state.dirty=false;state.head=commit.sha;state.tree=tree.sha;state.files=files;selectView(state.kind==='projects'?'projects':n.category==='notice'?'notice':'news');edit(n);
      message('저장 완료. GitHub Pages가 새 커밋을 배포합니다. 반영까지 시간이 걸릴 수 있습니다.',false,'https://github.com/KHYTV/idmcr/commit/'+commit.sha);
    }else{
      const branch='content-'+n.id.slice(0,48)+'-'+crypto.randomUUID().slice(0,8);
      await api(REPO+'/git/refs','POST',{ref:'refs/heads/'+branch,sha:commit.sha});
      try{
        const pr=await api(REPO+'/pulls','POST',{title:msg,head:branch,base:state.branch,body:'IDMCR 관리자 페이지에서 작성한 게시물입니다. 데이터 검증을 통과했습니다.'});
        state.dirty=false;resetEditor();renderList();message('검토 요청을 만들었습니다. GitHub에서 확인하고 병합하면 웹사이트에 게시됩니다.',false,pr.html_url);
      }catch(e){
        state.dirty=false;message('내용은 GitHub 브랜치에 저장됐지만 검토 요청 생성에 실패했습니다. 아래 링크에서 직접 검토 요청을 만들어 주세요.',true,'https://github.com/KHYTV/idmcr/compare/'+encodeURIComponent(state.branch)+'...'+branch);
      }
    }
  }catch(e){message(e.message,true);}finally{busy(false);}
}
$('login-form').addEventListener('submit',async e=>{
  e.preventDefault();if(state.busy)return;state.token=$('token').value.trim();$('token').value='';busy(true);clearMessage();
  try{
    if(!state.token.startsWith('github_pat_'))throw new Error('Fine-grained personal access token을 입력하세요 (github_pat_…).');
    const [user,repo]=await Promise.all([api('/user'),api(REPO)]);
    if(repo.full_name.toLowerCase()!=='khytv/idmcr'||(!repo.permissions?.push&&user.login.toLowerCase()!=='khytv'))throw new Error('이 저장소에 쓰기 권한이 있는 GitHub 계정만 로그인할 수 있습니다.');
    state.branch=repo.default_branch;await load();$('login-panel').hidden=true;$('dashboard').hidden=false;
    $('identity').textContent=user.login+' · KHYTV/idmcr · '+state.branch;selectView(writeIntent||'news');if(writeIntent)edit(null);
  }catch(e){state.token='';message(e.message,true);}finally{busy(false);}
});
$('logout').addEventListener('click',()=>{if(state.busy||!allowDiscard())return;state.token='';state.files=null;original=null;resetEditor();$('records').replaceChildren();$('dashboard').hidden=true;$('login-panel').hidden=false;clearMessage();});
$('new').addEventListener('click',()=>startNew(state.view));
document.querySelectorAll('[data-write]').forEach(b=>b.addEventListener('click',()=>startNew(b.dataset.write)));
$('collection').addEventListener('change',()=>{if(!allowDiscard()){$('collection').value=state.view;return;}selectView($('collection').value);});
document.querySelectorAll('input[name=destination]').forEach(r=>r.addEventListener('change',updateSaveLabel));
updateSaveLabel();
$('search').addEventListener('input',renderList);
$('reload').addEventListener('click',async()=>{if(!allowDiscard())return;busy(true);try{await load();resetEditor();renderList();message('최신 데이터를 불러왔습니다.');}catch(e){message(e.message,true);}finally{busy(false);}});
$('edit-form').addEventListener('input',markDirty);
$('image-file').addEventListener('change',async()=>{
  const file=$('image-file').files[0],generation=state.generation;if(!file)return;
  busy(true);
  try{const blob=await prepareImage(file);if(generation!==state.generation)return;resetPreviewUrl();state.upload=blob;state.previewUrl=URL.createObjectURL(blob);showImage();markDirty();clearMessage();}catch(e){message(e.message,true);}finally{busy(false);}
});
$('remove-image').addEventListener('click',()=>{resetPreviewUrl();state.image='';state.upload=null;$('image-file').value='';showImage();markDirty();});
$('preview').addEventListener('click',()=>{
  try{
    if(!$('edit-form').reportValidity())return;
    const n=record(state.upload?'assets/img/uploads/preview.webp':state.image);editedFiles(n);
    const p=$('post-preview');p.replaceChildren(make('h3',{},n.title.ko),make('p',{className:'muted'},n.title.en),make('p',{},n.summary.ko));
    if(state.upload&&state.previewUrl)p.append(make('img',{src:state.previewUrl,alt:n.imageAlt?.ko||''}));
    else if(!$('image-preview').hidden)p.append(make('img',{src:$('image-preview').src,alt:n.imageAlt?.ko||''}));
    for(const text of (n.body||n.description).ko)p.append(make('p',{},text));
    p.hidden=false;p.scrollIntoView({block:'nearest'});clearMessage();
  }catch(e){message(e.message,true);}
});
$('edit-form').addEventListener('submit',e=>{e.preventDefault();save();});
window.addEventListener('beforeunload',e=>{if(state.dirty){e.preventDefault();e.returnValue='';}});
