'use strict';
const $=id=>document.getElementById(id);
function el(tag,txt='',cls=''){const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n}
function link(txt,href,cls=''){const a=el('a',txt,cls);a.href=href;if(/^https:/.test(href)){a.target='_blank';a.rel='noopener noreferrer'}return a}
function button(txt,fn,cls){const b=el('button',txt,cls);b.type='button';b.onclick=fn;return b}
function hash(obj){const p=new URLSearchParams();for(const [k,v] of Object.entries(obj))if(v)p.set(k,v);return '#'+p.toString()}
function params(){return Object.fromEntries(new URLSearchParams(location.hash.slice(1)))}
const normalize=s=>Array.from(s.normalize('NFKC').toLowerCase(),c=>VARIANTS[c]||c).join('').replace(/[祕秘]/g,'秘').replace(/[台臺]/g,'台').replace(/[綫線]/g,'線').replace(/[裏裡]/g,'里').replace(/[苧薴]/g,'薴').replace(/[蝎蠍]/g,'蠍').replace(/[蹤踪]/g,'蹤').replace(/[歸帰]/g,'歸');
const wikiOrigin='https://yijianwiki.cn';
const wikiURL=p=>wikiOrigin+'/index.php/'+p.split('/').map(encodeURIComponent).join('/');
const all=[...GUIDES,...CATALOG.map(([cat,name,path,info],i)=>({id:'d'+i,kind:'d',cat,name,path,info,scope:'v1.24.32',grade:'遊戲資料索引',steps:[],tags:''}))];
const byID=new Map(all.map(x=>[x.id,x]));
const index=new Map(all.map(x=>[x.id,normalize([x.name,x.cat,x.info||'',x.tags,x.scope,...x.steps].join(' '))]));
const labels={guide:'實戰攻略',data:'遊戲圖鑑',route:'全流程',sources:'版本與出處',search:'搜尋結果'};
const kinds={guide:'g',data:'d',route:'r'};
const excerpts={guide:'從入隊、取得方式或不可逆的選擇查起。每則攻略附版本依據，可回查原始流程。',data:'依遊戲資料查武學、道具、兵器、任務與技藝。點選條目可在本站展開來源、數值或任務階段。',route:'先看 v1.24.32 的 10 個進度重點，或依門派階段查 54 篇分章筆記。東海與武家可穿插進行。',sources:'Steam PC 資料核對於 2026 年 12 月 7 日。攻略、遊戲資料與官方公告的用途各有不同。'};
function nav(view){for(const a of document.querySelectorAll('#tabs a')){const on=a.dataset.view===view;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
function search(q){q=q.trim();location.hash=hash(q?{v:'search',q}:{v:'guide'})}
$('searchform').onsubmit=e=>{e.preventDefault();search($('q').value)};
for(const b of document.querySelectorAll('.suggest button'))b.onclick=()=>search(b.textContent);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('q').focus()}});
function sourceLinks(refs){const d=el('div','','links');for(const k of refs||[]){const s=SOURCES[k];if(s)d.append(link(s[0]+' ↗',s[1]))}return d}
function accessibleSummary(x){if(x.kind==='g')return x.steps[0];if(x.kind==='r')return x.steps[0];return x.info||({武學:'招式、效果及關聯資料',主線任務:'查看主線的階段、目標與關聯任務',支線任務:'查看支線的階段、目標與關聯任務',煉丹:'查配方、材料及產出',烹飪:'查食材、配方及產出',魚種:'查看魚種與關聯資料'}[x.cat]||'查看遊戲資料與關聯條目')}
function card(x,state){const a=link('',hash({...state,id:x.id}),'card');const top=el('div','','meta');top.append(el('span',x.kind==='r'?x.scope:x.cat,'kind'),el('span',x.kind==='r'?x.cat:x.scope));a.append(top,el('h3',x.name));const s=accessibleSummary(x);a.append(el('p',s.length>105?s.slice(0,104)+'…':s));return a}
function chips(title,opts,active,change){const d=el('div','','filters');d.setAttribute('role','group');d.setAttribute('aria-label',title);for(const [value,text] of opts){const b=button(text,()=>change(value),'chip');b.setAttribute('aria-pressed',String(value===active));d.append(b)}return d}
function renderSources(){const root=$('results');const primary=el('div','','source');primary.append(el('h3','版本怎麼判讀'),el('p','官方更新用來判斷已修正的機制與 DLC 時窗。3,779 筆圖鑑索引取自 v1.24.32 資料庫，包含 NPC 專用招式、重名裝備及內部項目，能查到的資料範圍大於玩家實際能取得的物品。'),el('p','同版導覽另設 10 個進度重點；全流程的 54 篇分章以原作者標示 v1.24.25 的路線作導航；遇到數值或分支差異，先看同版全流程上、下篇及更新公告。本攻略未逐條在遊戲內重跑。'));root.append(primary);const blocks=[['官方公告與版本',['P','P31','P26','D','STORE']],['同版流程及專題',['U','L','ART','COL','B','S','M','DL','NL','A','E','T']],['索引與再利用',['W','AC']]];for(const [title,keys] of blocks){const s=el('section','','section');s.append(el('h3',title));const grid=el('div','','grid');for(const k of keys){const a=link('',SOURCES[k][1],'card');a.append(el('strong',SOURCES[k][0]+' ↗'),el('p',SOURCES[k][2]));grid.append(a)}s.append(grid);root.append(s)}const lic=el('p','遊戲資料索引由《逸劍風雲決 Wiki》整理；本站轉為中文搜尋索引並調整欄位、轉換繁體。索引及展開的 Wiki 內容依 ','note');lic.append(link('CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'),' 授權。遊民星空 54 篇原作者為「力拔山兮氣蓋世吶」，各章連結見全流程。');root.append(lic)}
const liveCache=new Map();
function richText(text){return Array.from(text,c=>VARIANTS[c]||c).join('')}
function sourceReader(html,path){
 const tpl=document.createElement('template');tpl.innerHTML=html;const doc=tpl.content;
 const start=doc.querySelector('.mw-parser-output')||doc;
 start.querySelectorAll('script,style,iframe,form,button,.mw-editsection,.navbox,.mw-empty-elt,.toc,#toc,.noprint,figure').forEach(n=>n.remove());
 const frag=el('div');let group=frag;let count=0;
 function inline(parent,out){for(const n of parent.childNodes){if(n.nodeType===3){out.append(document.createTextNode(richText(n.textContent)));continue}if(n.nodeType!==1)continue;if(n.tagName==='BR'){out.append(el('br'));continue}if(n.tagName==='IMG')continue;if(n.tagName==='A'){const label=richText(n.textContent.trim());if(!label)continue;let u;try{u=new URL(n.getAttribute('href')||'',wikiOrigin)}catch{continue}if(u.origin===wikiOrigin&&u.pathname.startsWith('/index.php/'))out.append(link(label,u.href));else out.append(document.createTextNode(label));continue}inline(n,out)}}
 function visit(n){if(n.nodeType!==1)return;const tag=n.tagName;const tx=n.textContent.trim();if(!tx)return;
 if(/^H[1-6]$/.test(tag)){const title=richText(tx);const detail=el('details');detail.open=/獲取|取得|來源|入隊|任務階段|材料|配方|如何|前置|解鎖|步驟|產出|掉落/.test(title);detail.append(el('summary',title));frag.append(detail);group=detail;return}
 if(tag==='TABLE'){if(/首页\s*NPC\s*武学|首页\s*\|\s*NPC|关于本站.{0,10}数据说明|首页\s*武学\s*武器/.test(tx)||tx.startsWith('逸剑风云决 Wiki'))return;const box=el('div','','tablescroll'),t=el('table');for(const r of n.rows){const tr=el('tr');for(const c of r.cells){const td=el(c.tagName.toLowerCase());inline(c,td);tr.append(td)}if(tr.textContent.trim())t.append(tr)}if(t.rows.length){box.append(t);group.append(box);count++}return}
 if(['P','UL','OL','DL'].includes(tag)){if(/关于本站.{0,10}数据说明|检索自|^首页\s*·/.test(tx))return;const o=el(tag==='DL'?'div':tag.toLowerCase());if(tag==='UL'||tag==='OL'){for(const li of n.children){const it=el('li');inline(li,it);if(it.textContent.trim())o.append(it)}}else inline(n,o);if(o.textContent.trim()){group.append(o);count++}return}
 for(const child of n.children)visit(child)}
 for(const n of start.children)visit(n);if(!count)throw Error('empty');return frag
}
async function live(x,host){host.replaceChildren(el('p','正在讀取此條目的遊戲資料…'));const fallback=link('到 Wiki 查看原始條目 ↗',wikiURL(x.path));try{let html=liveCache.get(x.path);if(!html){const url=new URL('/api.php',wikiOrigin);url.search=new URLSearchParams({action:'parse',page:x.path,prop:'text',format:'json',formatversion:'2',redirects:'1',variant:'zh-tw',origin:'*'});const res=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(14000)});if(!res.ok)throw Error();html=(await res.json()).parse?.text;if(!html)throw Error();if(liveCache.size>=24)liveCache.delete(liveCache.keys().next().value);liveCache.set(x.path,html)}
 const content=sourceReader(html,x.path);const closed=[...content.querySelectorAll('details')];if(closed.length&&!closed.some(d=>d.open))closed[0].open=true;
 host.replaceChildren(el('h3','條目詳情','livehead'),content,fallback)
 }catch{host.replaceChildren(el('p','目前無法在站內載入詳細資料。可重試，或直接開啟原始條目查看。'),button('重新讀取',()=>live(x,host),'alt'),' ',fallback)}}
function showDetail(x,state){const root=$('results');root.append(link('← 返回'+(state.q?'搜尋結果':labels[state.v]||'攻略'),hash(state),'back'));const a=el('article','','article');const md=el('div','','meta');md.append(el('span',x.cat,'kind'),el('span',x.scope,'tag'),el('span',x.grade));a.append(md,el('h2',x.name));if(x.kind==='d'){if(x.info)a.append(el('p',x.info));if(x.cat==='隊友條件')a.append(el('p','以下是不同任務階段或角色模板的遊戲欄位；完整招募順序可對照站內實戰攻略。','note'));
 const suggestions=GUIDES.filter(g=>g.kind==='g'&&x.name.length>=2&&normalize([g.name,...g.steps].join(' ')).includes(normalize(x.name.replace(/^【[^】]+】/,'')))).slice(0,5);if(suggestions.length){a.append(el('h3','相關攻略'));const d=el('div','','links');suggestions.forEach(g=>d.append(link(g.name,hash({...state,id:g.id}))));a.append(d)}
 a.append(link('逸劍風雲決 Wiki 原始條目 ↗',wikiURL(x.path)));const host=el('div','','wiki');a.append(host);live(x,host);
 }else{const o=el('ol');for(const step of x.steps)o.append(el('li',step));a.append(o);if(x.tags){a.append(el('h3','本段任務'));const d=el('div','','links');for(const tag of x.tags.split('、'))d.append(link(tag,hash({v:'search',q:tag})));a.append(d)}
 const refs=el('div','','refs');refs.append(el('strong','攻略出處'),sourceLinks(x.refs));if(x.kind==='r'){if(x.cat!=='同版進度導覽')refs.append(el('p','此路線原作基於 v1.24.25。核對新版異動可參考下列同版攻略。'),sourceLinks(['U','L']));const rr=GUIDES.filter(e=>e.kind==='r'),j=rr.indexOf(x),next=el('div','','links');for(const [k,t] of [[j-1,'上一段'],[j+1,'下一段']])if(rr[k])next.append(link(t+'・'+rr[k].name,hash({...state,id:rr[k].id})));refs.append(next)}a.append(refs)}
 root.append(a)}
function render(){
 const p=params(),v=Object.hasOwn(labels,p.v)?p.v:'guide';const state={v,q:p.q||'',cat:p.cat||'',type:p.type||''};nav(v);$('q').value=state.q;
 for(const id of ['intro','filters','results','more'])$(id).replaceChildren();
 const x=byID.get(p.id);document.title=(x?x.name:labels[v])+'｜逸劍風雲決攻略';if(x){showDetail(x,state);return}
 $('intro').append(el('h2',v==='search'?'「'+state.q+'」搜尋結果':labels[v]),el('p',excerpts[v]||'搜尋範圍包含攻略內文、物品、NPC 及流程地點。','lead'));
 if(v==='sources'){renderSources();return}
 let res=all.filter(x=>v==='search'||x.kind===kinds[v]);
 if(v==='search'){let terms=normalize(state.q).trim().split(/\s+/).filter(Boolean);const pool=res;const match=words=>pool.filter(x=>words.every(t=>index.get(x.id).includes(t)));res=match(terms);if(!res.length){const core=normalize(state.q).replace(/怎麼取得|如何取得|取得方法|獲得方法|入隊條件|招募條件|專屬劇情|怎麼加入|怎麼入隊|如何入隊|哪裡取得|哪裡買|怎麼拿|在哪裡|怎麼練|怎麼刷|取得|入隊|[？?]/g,' ').trim().split(/\s+/).filter(Boolean);if(core.length){terms=core;res=match(core)}}const rank=x=>(normalize(x.name)===normalize(state.q)?150:0)+(terms.every(t=>normalize(x.name).includes(t))?80:0)+(x.kind==='g'?36:x.kind==='r'?10:0);res.sort((a,b)=>rank(b)-rank(a))}
 function change(key,val){location.hash=hash({...state,[key]:val,cat:key==='type'?'':(key==='cat'?val:state.cat)})}
 if(v==='search'){const opt=[['','全部內容'],['g','實戰攻略'],['d','遊戲圖鑑'],['r','全流程']];$('filters').append(chips('內容類別',opt,state.type,v=>change('type',v)));if(state.type)res=res.filter(x=>x.kind===state.type)}
 const cats=[...new Set(res.map(x=>x.cat))];if(v!=='search'||state.type){$('filters').append(chips('分類',[['','全部'],...cats.map(c=>[c,c])],state.cat,c=>change('cat',c)));if(state.cat)res=res.filter(x=>x.cat===state.cat)}
 $('results').append(el('p',res.length.toLocaleString('zh-TW')+' 筆'+(state.cat?'・'+state.cat:''),'count'));
 if(!res.length){$('results').append(el('p','找不到符合的條目。可試招式簡稱、地點或人物姓名，也可清除篩選。','empty'),link('清除篩選',hash({v:'guide'}),'back'));return}
 const grid=el('div','','grid');$('results').append(grid);let shown=0;function add(){res.slice(shown,shown+24).forEach(x=>grid.append(card(x,state)));shown+=24;$('more').replaceChildren();if(shown<res.length)$('more').append(button('再顯示 '+Math.min(24,res.length-shown)+' 筆',add,'action'))}add()
}
window.addEventListener('hashchange',()=>{render();if(location.hash)document.querySelector('#tabs').scrollIntoView({block:'start'})});render();

