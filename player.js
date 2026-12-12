'use strict';
const $=id=>document.getElementById(id);
const E=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const tr=s=>Array.from(String(s??''),c=>VARIANTS[c]||c).join('').replaceAll('葶苧','葶薴');
const norm=s=>tr(s).normalize('NFKC').toLowerCase().replace(/[祕秘]/g,'秘').replace(/[臺台]/g,'台').replace(/[苧薴]/g,'薴').replace(/[裏裡里]/g,'里').replace(/[\s·・]/g,'').replace(/[蹤踪]/g,'蹤');
const bare=s=>String(s||'').replace(/^【[^】]+】\s*/,'').replace(/^〖[^〗]+〗\s*/,'').replace(/\(\d+\)$/,'');
const idOf=s=>String(s||'').match(/\((\d+)\)$/)?.[1];
const titleOf=s=>bare(tr(String(s).split('/').pop()));
const wiki=p=>'https://yijianwiki.cn/index.php/'+p.split('/').map(encodeURIComponent).join('/');
const hash=p=>'#'+new URLSearchParams(Object.entries(p).filter(([,v])=>v!==undefined&&v!==''&&v!==null)).toString();
function A(text,p,cls=''){const a=E('a',text,cls);a.href=typeof p==='string'?p:hash(p);if(a.href.startsWith('https:')&&!a.href.startsWith(location.origin)){a.target='_blank';a.rel='noopener noreferrer'}return a}
function B(text,fn,cls='btn'){const b=E('button',text,cls);b.type='button';b.onclick=fn;return b}
function panel(parent,title){const p=E('section','','panel');if(title)p.append(E('h2',title));parent.append(p);return p}
function P(parent,text,cls=''){const p=E('p',tr(text),cls);parent.append(p);return p}
function badge(text){const style=text==='主線'?'main':/時限|分歧|截止|互斥/.test(text)?'warn':/取得|探索|寶箱/.test(text)?'get':text==='招募'?'party':'';return E('span',text,'badge '+style)}
function warn(parent,text){if(text)parent.append(E('div',tr(text),'warning'))}
function gain(parent,text){if(!text)return;const d=E('div','','result');d.append(E('strong','獎勵／成果'),tr(text));parent.append(d)}
function readSaved(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const done=new Set(readSaved('ws-guide-v2-done',[]));
let lastChapter=Number(readSaved('ws-guide-v2-chapter',1))||1,hideDone=false;
const categories=[['route','照著玩'],['quests','任務攻略'],['achievements','成就攻略'],['timing','支線時限'],['skills','武學取得'],['items','物品／裝備'],['party','夥伴與劇情'],['tips','練功與技巧'],['other','地圖與圖鑑'],['sources','資料來源']];
const routeOrder=PLAY_ROUTE.map((_,i)=>i+1);
[routeOrder[30],routeOrder[31]]=[32,31];
const skillForms=['普攻','二式','三式','絕式','心法','輕功','未分類'];
const skillFamilies=[['劍','劍法'],['刀','刀法'],['拳','拳掌'],['棍','槍棍'],['暗器','暗器'],['扇','扇法'],['心法','心法'],['輕功','輕功']];
const skillQualities=['白','綠','藍','金','暗金','紅'];
const qualityColors=['white','green','blue','gold','amber','red'];
let db={},all=[],pathMap=new Map(),nameMap=new Map(),rootById=new Map(),questList=[],routeTagMap=new Map(),npcList=[];
const locHints={
 '琢玉樓掌事':'和璞山莊左下・琢玉樓','伙房師傅':'和璞山莊右下・伙房','慕嚴':'和璞山莊左下・琢玉樓旁','慕寒梅':'和璞山莊・遜雪閣，夤夜訪客期間會移動','慕艾':'和璞山莊東北・演武場','慕遲':'和璞山莊・校場或玉閣，依劇情','葉雲':'武家舊事期間同行，赴宴前也可在和璞山莊找他','葉銀瓶':'武家舊事期間同行，赴宴前也可在和璞山莊找她',
 '鐵匠-大槌':'梧桐村','裁縫-薛氏':'梧桐村','郎中-孫老':'梧桐村','雜貨-趙氏':'梧桐村',
 '王石頭':'洛村客棧二樓','郎中-魏老':'洛村','鐵匠-老陳':'洛村','鐵匠-張海':'平康城','王員外':'平康城','錢掌櫃':'平康城當鋪','賽金花':'平康城翠仙樓','郎中-張老':'平康城','張漁夫':'清河村','洛員外':'南渝村','魏存續':'姑蘇城武館','劉裁縫':'姑蘇城','侯九':'丐幫總舵','左江龍':'丐幫總舵','慕海棠':'青木舫','歐陽衡':'名劍山莊・品劍大會／拜莊期間','歐陽劍英':'名劍山莊','霍長青':'樊城客棧／隊伍','白錦':'洛村／落英林／隊伍','上官虹':'平康城／青木舫／隊伍','藍孔雀':'五仙教','殷無矜':'神鷹門','商葶薴':'竹海／長生殿','段朝晨':'長生殿','段履霜':'長生殿','冷無情':'雷家村／桃花林／隊伍','苦老':'玄火教','龍鼎天':'閻浮鎮武館','童安':'霹靂門劇情期間','小丫':'清河村（依進度查找）'
};
function locFor(name,id){const n=tr(name);if(locHints[n])return locHints[n];const p=db.npcs?.[id];if(p?.[1])return tr(p[1]);const faction=tr(p?.[2]||'');return faction&&faction!=='無門派'?faction+'（活動區域）':''}
async function bundle(paths){const b64=(await Promise.all(paths.map(async path=>{const response=await fetch(path);if(!response.ok)throw Error(path);return response.text()}))).join('').trim();const raw=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const data=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text();return JSON.parse(data)}
// Keep previous NPC and group bookmarks valid while showing only one entry per person.
const companionByName=new Map(COMPANIONS.map(c=>[norm(c.name),c]));
const companionFor=name=>companionByName.get(norm(name).replace(/^飛蠍使[-－]/,'').replace(/^女帥幻象$/,'呂仙兒'));
const oldParty=new Map();
const sharedBookmarks={g11:['cold'],g12:['yan','g17'],g13:['monk'],g15:['gu'],g18:['chen'],g22:['yao','mo']};
const partyKey=stage=>'companion-v1-'+stage[0];
const completedStages=c=>c.stages.filter(s=>done.has(partyKey(s))).length;
function partyCard(c,state){
 const a=A('',detailsLink(c,state.v,state),'list-row party-card');
 const h=E('div','','party-meta');
 h.append(E('strong',c.name),E('span',c.scope+' · '+completedStages(c)+' / '+c.stages.length));
 a.append(h,E('p',c.intro));return a
}
function partyList(main,state){
 titleBlock(main,'夥伴招募與後續劇情');
 P(main,'選一位角色，從初遇一路看到入隊、離隊、歸隊和後續任務。共用的劇情可在任一人頁面勾選。');
 const box=E('div','','party-picker'),input=E('input'),num=E('span'),list=E('div','','party-grid');
 input.type='search';input.placeholder='搜尋人物或任務，例如「白錦」、「出籠之鳥」';input.setAttribute('aria-label','搜尋夥伴或任務');
 num.setAttribute('aria-live','polite');box.append(input,num);main.append(box,list);
 function filter(){
  const term=norm(input.value).replace(/(怎麼)?(入隊|招募|後續劇情|加入)(條件|流程)?$/,''),exact=companionFor(term);
  const hits=exact?[exact]:COMPANIONS.filter(c=>norm(c.name+c.scope).includes(term)||c.steps.some(t=>norm(t).includes(term)));
  hits.sort((a,b)=>Number(norm(b.name).includes(term))-Number(norm(a.name).includes(term)));
  list.replaceChildren(...hits.map(c=>partyCard(c,state)));num.textContent=hits.length+' 位夥伴';
  if(!hits.length)P(list,'查無符合的夥伴。請試試人名或較短的任務名稱。')
 }
 input.oninput=filter;filter()
}
function companionDetail(main,c){
 titleBlock(main,c.name+'｜入隊與後續劇情');
 P(main,c.intro,'party-intro');
 const group=sharedBookmarks[c.id];
 if(group){
  const links=E('div','','party-related');links.append('同段劇情');
  for(const id of group){const other=COMPANIONS.find(x=>x.id===id);links.append(A(other.name,{v:'party',id},'btn'))}
  main.append(links)
 }
 const bar=E('div','','party-jump'),sel=E('select'),status=E('span'),rows=[];
 sel.setAttribute('aria-label','跳到指定任務');
 const home=E('option','跳到指定任務');home.value='';sel.append(home);
 function go(i){const row=rows[i];if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'start'})}}
 sel.onchange=()=>{if(sel.value)go(Number(sel.value));sel.value=''};
 const next=B('下一個未勾選',()=>go(c.stages.findIndex(s=>!done.has(partyKey(s)))),'btn primary');
 bar.append(sel,status,next);main.append(bar);
 function progress(){const n=completedStages(c);status.textContent='已勾選 '+n+' / '+c.stages.length;next.disabled=n===c.stages.length}
 c.stages.forEach((stage,i)=>{
   const [head,...lines]=stage,key=partyKey(stage),section=E('section','','panel party-stage'),header=E('div','','party-stage-head');
   section.tabIndex=-1;
   const option=E('option');option.value=String(i);sel.append(option);
   function refresh(){const checked=done.has(key);section.classList.toggle('marked',checked);option.textContent=(checked?'✓ ':'')+(i+1)+'　'+head;progress()}
   const check=markCheckbox(key,refresh,'完成 '+head);
   header.append(E('span',String(i+1).padStart(2,'0'),'party-num'),E('h2',head),check);
   section.append(header);rows.push(section);refresh();
   for(const line of lines){
     const tag={'!':'注意','?':'選擇','+':'結果'}[line[0]];
     const p=E('p');
     if(tag){p.className=line[0]==='!'?'party-risk':'party-result';p.append(E('strong',tag+'　'))}
     const value=tag?line.slice(1):line;
     for(const part of value.split(/(「[^」]+」)/))p.append(part.startsWith('「')?E('b',part):part);
     section.append(p)
   }
   main.append(section);
 });
 const npcs=npcList.filter(n=>companionFor(n.name)===c&&n.name!=='女帥幻象');
 if(npcs.length){
   const extra=E('details','','panel');extra.append(E('summary','查看'+c.name+'的遊戲資料與物品'));
   extra.ontoggle=()=>{
     if(!extra.open||extra.children.length>1)return;
     const variants=new Map(),rows=[];
     for(const n of npcs){
       const id=idOf(n.path),r=db.npcs[id];
       variants.set('('+id+')',tr(r[2])+' · 等級 '+r[3])
     }
     P(extra,'不同劇情中出現的身分與等級');
     for(const label of new Set(variants.values()))P(extra,label);
     const ids=[...variants.keys()];
     for(const [path,item] of Object.entries(db.items)){
       const methods=new Set();
       for(const row of item[1]){
         if(row[1]&&ids.some(id=>row[1].includes(id))&&usableSource(row))methods.add(methodLabel[row[0]]||tr(row[0]))
       }
       if(methods.size){
         const quality=getPath(path)?.info?.split('｜').find(t=>skillQualities.includes(t));
         rows.push([pathLink(path,titleOf(path)+(quality?'（'+quality+'）':'')),[...methods].join('、')])
       }
     }
     if(rows.length)table(extra,['物品','取得方式'],rows)
   };
   main.append(extra)
 }
 const foot=E('div','','party-related');
 const prize=achievements().find(x=>x.name==='招募'+c.name);
 if(prize)foot.append(A('查看「'+prize.name+'」成就',{v:'achievements',id:prize.id},'btn'));
 foot.append(B('回到流程開頭',()=>window.scrollTo(0,0)),A('查看所有夥伴',{v:'party'},'btn'));
 main.append(foot);showSources(main,c.refs)
}
function initData(){
 Object.assign(db.items,db.extraItems||{});
 locHints['歐陽雄']='名劍山莊';
 all=CATALOG.map(([cat,name,path,info],i)=>({id:'d'+i,cat,name:tr(name),path,info:tr(info),kind:'d'}));
 all.push(...extraSkills.map(([id,name,path,quality])=>({id,cat:'武學',name,path,info:quality,kind:'d'})));
 for(const x of all){const key=x.path.replaceAll('_',' ');if(!pathMap.has(key))pathMap.set(key,x);const n=norm(bare(x.name));if(!nameMap.has(n))nameMap.set(n,[]);nameMap.get(n).push(x)}
 questList=all.filter(x=>/任務$/.test(x.cat));for(const x of questList){const id=idOf(x.path);if(!id)continue;rootById.set(id,x);const v=db.quests[id];if(v){const children=[...v[2],...v[5]];for(const c of children){if(!rootById.has(c))rootById.set(c,x)}for(const c of v[2])for(const s of db.quests[c]?.[5]||[])if(!rootById.has(s))rootById.set(s,x)}}
 for(const [id,v] of Object.entries(db.npcs))npcList.push({id:'npc'+id,cat:'人物',name:tr(v[0]),path:'NPC/'+v[0]+'('+id+')',info:tr(v[2])+(locFor(v[0],id)?'｜'+locFor(v[0],id):''),kind:'npc'});
 for(const x of all.filter(x=>x.cat==='隊友條件')){
   const c=companionFor(x.name);
   if(c)oldParty.set(x.id,c)
 }
 all=all.filter(x=>!oldParty.has(x.id));
 all.push(hepuGuide,...GUIDES.filter(g=>g.kind==='g'&&g.cat!=='夥伴與專屬劇情'),...COMPANIONS);
 installAchievements(all.filter(x=>x.cat==='成就'));
 const questNames=new Map(questList.map(q=>[norm(bare(q.name)),q]));
 for(const [n,,...tags] of ROUTE_TAGS){const found=[];for(const tag of tags){const key=norm(tag);const exact=questNames.get(key);if(exact)found.push(exact);else questList.filter(q=>norm(bare(q.name)).startsWith(key)||key.startsWith(norm(bare(q.name)))).slice(0,3).forEach(q=>found.push(q))}routeTagMap.set(n,[...new Set(found)])}
}
function getQuest(name){const key=norm(bare(name));return questList.find(q=>norm(bare(q.name))===key)||questList.find(q=>norm(bare(q.name)).includes(key)&&key.length>2)}
function getPath(path){return pathMap.get(path.replaceAll('_',' '))}
function chooseName(name,cat){return nameMap.get(norm(bare(name)))?.find(x=>!cat||x.cat===cat)}
function lookupHelp(name){return Object.entries(QUEST_HELP).find(([k])=>norm(k)===norm(bare(name)))?.[1]}
function findHelp(name){return Object.entries(FIND_HELP).find(([k])=>norm(k)===norm(bare(name)))?.[1]||[]}
function skillHelp(x){return skillPathHelp[x.path]?[skillPathHelp[x.path]]:findHelp(x.name)}
function skillMeta(x){
 const head=tr(skillRecord(x.path)?.[0]?.split('\n')[0]||'');
 const form=head.match(/招式[-－\s]*(普攻|二式|三式|絕式)/)?.[1]||
   skillForms.slice(4,6).find(key=>head.trim().endsWith(key))||'未分類';
 const family=form==='心法'||form==='輕功'?form:
   skillFamilies.slice(0,6).find(([key])=>head.match(/(劍法|刀法|拳掌|拳法|槍棍|棍法|暗器|扇法)\s*招式/)?.[1].includes(key))?.[0]||'';
 const quality=x.info.split('｜')[0];
 return {form,family,quality:skillQualities.includes(quality)?quality:''}
}
function skillFormLabel(form){return form==='絕式'?'絕學（絕式）':form}
function detailsLink(x,v=categoryFor(x),state={}){return {v,id:x.id,q:state.q,cat:state.cat,form:state.form,quality:state.quality,special:state.special,timing:state.timing}}
function promotionCondition(condition){
 const match=tr(condition).match(/^(接取|完成)：未接取:\s*(晉升.+)$/);
 if(match)return [match[1],match[2].replace(/·步驟\d+$/,'')]
}
function timingFor(x){
 const manual=questTiming[bare(x.name)];
 if(manual)return manual;
 if(!x.path)return;
 const r=db.quests[idOf(x.path)];if(!r)return;
 const checkpoints=[...new Set([r,...r[2].map(id=>db.quests[id]).filter(Boolean)]
   .flatMap(q=>q[3]).flatMap(condition=>promotionCondition(condition)?.[1]||[]))];
 if(checkpoints.length)return ['主線截止','須在'+checkpoints.join('或')+'前完成。',['W']];
}
function searchText(value){
 return String(value??'').replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g,(_,a,b)=>b||titleOf(a))
}
function textWithLinks(parent,value,cls=''){
 const p=E('p','',cls);parent.append(p);return inline(p,value)
}
function timingNotice(parent,entry){
 const [kind,desc,,chapter]=entry;
 const p=panel(parent,'是否會錯過');p.classList.add('timing-note');
 p.append(badge(kind));P(p,desc);
 if(chapter)p.append(A('查看所在遊玩流程',{v:'route',chapter},'inline-link'));
 return p
}
function itemHelp(name,record){const isBook=/使用後可以學習|使用后可以学习|學習武學|学习武学/.test(tr(record?.[0]||'')+' '+(record?.[2]||[]).flat().join(' '));return findHelp(name).filter(r=>!isBook||!(/請教|殘章/.test(r[0])))}
function pathLink(path,label){const d=getPath(path),task=idOf(path);if(d)return A(label||d.name,{v:categoryFor(d),id:d.id});if(path.startsWith('任務/')||path.startsWith('任务/')){const parent=rootById.get(task);if(parent)return A(label||titleOf(path),{v:'quests',id:parent.id})}if(path.startsWith('NPC/'))return A(label||titleOf(path),{v:'other',npc:task||'',name:titleOf(path)});return A(label||titleOf(path),{v:'search',q:titleOf(path)})}
function inline(parent,value){let s=String(value??'');let start=0;for(const m of s.matchAll(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g)){parent.append(tr(s.slice(start,m.index)));parent.append(pathLink(m[1],tr(m[2]||titleOf(m[1]))));start=m.index+m[0].length}parent.append(tr(s.slice(start)));return parent}
function itemRecord(path){return db.items[path]||db.items[path?.replaceAll('_',' ')]}
function skillRecord(path){return db.skills[path]||db.skills[path?.replaceAll('_',' ')]}
function categoryFor(x){if(x.ach)return 'achievements';if(/任務$/.test(x.cat))return 'quests';if(x.cat==='武學')return 'skills';if(/兵器|物品與防具/.test(x.cat))return 'items';if(x.kind==='field')return 'items';if(x.cat==='隊友條件'||x.cat==='夥伴與專屬劇情')return 'party';if(x.kind==='g')return 'tips';return 'other'}
function markCheckbox(key,checkedHandler,label){const c=E('input');c.type='checkbox';c.checked=done.has(key);c.setAttribute('aria-label',label);c.onchange=()=>{if(c.checked)done.add(key);else done.delete(key);save('ws-guide-v2-done',[...done]);if(checkedHandler)checkedHandler(c.checked)};return c}
function countChapter(i){return PLAY_ROUTE[i-1][2].reduce((n,_,j)=>n+Number(done.has('r'+i+'-'+j)),0)}
function titleBlock(parent,title,subtitle){const box=E('div','','heading'),left=E('div');left.append(E('h1',title));if(subtitle)P(left,subtitle,'muted');box.append(left);parent.append(box);return box}
function sideNavigation(state){
 const side=$('side');side.replaceChildren();side.classList.remove('mobile-open');side.append(E('div',state.v==='route'?'遊玩章節':'快速查詢','side-title'));
 if(state.v==='route'){let group='';routeOrder.forEach((chapter,j)=>{const [title,stage,steps]=PLAY_ROUTE[chapter-1];if(stage!==group){group=stage;side.append(E('div',group,'side-group'))}const a=A('',{v:'route',chapter},'side-link'+(state.chapter===chapter?' sel':''));a.append(E('span',String(j+1).padStart(2,'0'),'side-num'),E('span',title),E('span',countChapter(chapter)+'/'+steps.length,'side-counter'));a.dataset.chapter=chapter;side.append(a)});const a=side.querySelector('.sel');if(a)setTimeout(()=>{if(a.offsetTop+a.offsetHeight>side.scrollTop+side.clientHeight||a.offsetTop<side.scrollTop)side.scrollTop=Math.max(0,a.offsetTop-60)},0)}
 else {for(const [v,label] of categories){if(v==='sources')continue;side.append(A(label,{v},'side-link'+(state.v===v?' sel':'')))}side.append(E('div','常用查詢','side-group'));for(const name of ['千金蟾衣','天外飛仙劍','青雲寶扇','異種金蠍','白錦','武學點','綺羅筵','甘泉苦水'])side.append(A(name,{v:'search',q:name},'side-link'))}
}
function showSources(parent,keys,path){const box=E('details','','source-details');box.append(E('summary','攻略依據與遊戲資料'));if(path)box.append(A('原始資料頁 ↗',wiki(path)));for(const k of [...new Set(keys||[])]){if(SOURCES[k])box.append(A(SOURCES[k][0]+' ↗',SOURCES[k][1]))}P(box,'遊戲資料取自逸劍風雲決 Wiki v1.24.32，CC BY-SA 4.0；流程為依公開攻略與資料重整。','muted');parent.append(box)}
function renderRoute(state){
 let n=Math.max(1,Math.min(PLAY_ROUTE.length,state.chapter||lastChapter));lastChapter=n;save('ws-guide-v2-chapter',n);const [title,stage,steps]=PLAY_ROUTE[n-1],main=$('content');
 const orderIndex=routeOrder.indexOf(n);
 const hdr=titleBlock(main,title,stage+' · 第 '+(orderIndex+1)+' / '+PLAY_ROUTE.length+' 段');
 const bar=E('div','','progressbox'),label=E('div','','progress-label'),meter=E('div','','progressbar'),inner=E('div');meter.append(inner);bar.append(label,meter);hdr.append(bar);
 function updateProgress(){const c=countChapter(n);label.textContent='行程已完成 '+c+' / '+steps.length;inner.style.width=(100*c/steps.length)+'%';for(const a of $('side').querySelectorAll('[data-chapter="'+n+'"] .side-counter'))a.textContent=c+'/'+steps.length}
 updateProgress();const actions=E('div','','actions');actions.append(B('選擇章節',()=>$('side').classList.toggle('mobile-open'),'btn mobile-only'));const toggle=B(hideDone?'顯示已完成':'隱藏已完成',()=>{hideDone=!hideDone;render()});toggle.setAttribute('aria-pressed',String(hideDone));actions.append(toggle,B('跳到下一未完成',()=>{const next=main.querySelector('.route-step:not(.done)');if(next)next.scrollIntoView({block:'center',behavior:'smooth'})}));main.append(actions);
 P(main,'支線與探索可按需求穿插。有「時限」或「分歧」標記的步驟請在推進主線前查看。勾選後會在這台裝置保留進度。','muted');
 chapterAchPanel(main,n);
 if([5,30,31,32,42,44].includes(n)){
   const box=panel(main,n===32?'進莊後先查':'推進主線前確認');
   if(n===32||n===30||n===31)box.append(A('和璞山莊問答、打造與伙房',{v:'items',id:hepuGuide.id},'btn'));
   if([5,30,31,42,44].includes(n))box.append(A('支線截止與分歧',{v:'timing'},'btn'));
 }
 steps.forEach(([type,place,task,action,reward,caution],j)=>{const key='r'+n+'-'+j;if(hideDone&&done.has(key))return;const row=E('article','','route-step'+(done.has(key)?' done':''));const check=E('div','','checkbox');check.append(markCheckbox(key,on=>{row.classList.toggle('done',on);if(on&&hideDone)row.remove();updateProgress()},'完成 '+task+' '+j));const body=E('div');const top=E('div','','step-head');top.append(badge(type),E('span','步驟 '+(j+1),'muted'),E('span',place,'place'));body.append(top,E('div',task,'step-title'),E('div',action,'step-body'));gain(body,reward);warn(body,caution);
   const q=getQuest(task);const manual=lookupHelp(task);if(q||manual){const d=E('details');d.className='inline-recipe';d.append(E('summary','展開「'+task+'」完整任務步驟'));let loaded=false;d.ontoggle=()=>{if(d.open&&!loaded){loaded=true;const p=E('div');renderQuestBody(p,q||{name:task,path:''},true);d.append(p)}};body.append(d);if(q)body.append(A('開啟任務頁',{v:'quests',id:q.id},'inline-link'))}if(type==='招募'||/入隊|歸隊/.test(reward||'')){
     for(const c of COMPANIONS.filter(c=>norm([place,task,action,reward].join(' ')).includes(norm(c.name))))
       body.append(A(c.name+'完整流程',{v:'party',id:c.id},'inline-link'))
   }
   row.append(check,body);main.append(row)});
 const extra=(routeTagMap.get(n)||[]).filter(q=>!steps.some(s=>norm(s[2])===norm(bare(q.name))));if(extra.length){const p=panel(main,'本段其他可做任務');P(p,'有分支或已完成者可略過。直接展開即可查看每個任務的目標、步驟及獎勵。','muted');for(const q of extra){const d=E('details','','extra-task');d.append(E('summary',q.name),E('p',teaser(q),'muted'));let loaded=false;d.ontoggle=()=>{if(d.open&&!loaded){loaded=true;const body=E('div');renderQuestBody(body,q,true);d.append(body,A('開啟任務頁',{v:'quests',id:q.id},'inline-link'))}};p.append(d)}}
 const nav=E('div','','route-nav'),previous=routeOrder[orderIndex-1],next=routeOrder[orderIndex+1];
 if(previous)nav.append(A('上一段・'+PLAY_ROUTE[previous-1][0],{v:'route',chapter:previous},'btn'));
 if(next)nav.append(A('下一段・'+PLAY_ROUTE[next-1][0],{v:'route',chapter:next},'btn primary'));
 main.append(nav);showSources(main,['U','L',String(n),'D']);
}
function effectLines(id,seen=new Set()){if(seen.has(id))return[];seen.add(id);const t=db.quests[id];if(!t)return[];let out=t[4].map(s=>s.replace(/^(普通|困難|困难|極難|极难)：/,'').replace(/；?任务步骤 → [^；]+/g,'').replace(/；?任務步驟 → [^；]+/g,'').trim()).filter(Boolean);for(const a of t[5]){const q=db.quests[a];if(q&&/步骤\d+|步驟\d+|任务\d+|任務\d+/.test(q[0]))out.push(...effectLines(a,seen))}return [...new Set(out)]}
function readableCondition(s){
 const promotion=promotionCondition(s);
 if(promotion)return '須在'+promotion[1]+'前'+promotion[0]+'。';
 return tr(s).replace(/^完成：物品:\s*/,'完成條件：持有 ').replace(/^接取：/,'接取條件：').replace(/^完成：/,'完成條件：')}
function readableReward(s){return tr(s).replace(/失去 ([^；]+?) ×99(?=；|$)/g,'清除任務物品 $1（依任務交付數量）').replace(/失去 /g,'交付／消耗 ').replace(/；/g,'、')}
function questSteps(parent,key,rows){const ol=E('ol','','quest-steps');rows.forEach(([head,desc,cond=[],reward=[]],i)=>{const li=E('li');li.classList.toggle('completed',done.has(key+'-'+i));const b=markCheckbox(key+'-'+i,checked=>li.classList.toggle('completed',checked),tr(head)+' 已完成');const copy=E('div','','stepcopy');copy.append(E('h3',tr(head)));if(desc&&desc!==head&&!/^(暫無|暂无)描述[。.]?$/.test(desc))P(copy,desc);for(const c of cond)P(copy,readableCondition(c),'muted');for(const r of reward)P(copy,'完成後：'+readableReward(r),'reward-line');li.append(E('span',String(i+1),'number'),copy,b);ol.append(li)});parent.append(ol)}
function renderQuestBody(parent,x,embedded=false){
 const qid=idOf(x.path),r=db.quests[qid],name=bare(x.name),manual=lookupHelp(name),timing=timingFor(x);
 if(timing)timingNotice(parent,timing);
 else if(!embedded&&x.cat==='支線任務')P(parent,'截止條件待確認。下方接取與完成條件仍可用來核對當前進度。','muted');
 if(hepuGuide.quests.includes(name))parent.append(A('和璞山莊的問答、打造與伙房',{v:'items',id:hepuGuide.id},'inline-link'));
 if(manual){const p=panel(parent,'接取地點／條件');P(p,manual[0]);warn(p,manual[3]);const pp=panel(parent,'照這個順序解任務');questSteps(pp,'qm-'+(qid||norm(name)),manual[1]);gain(pp,manual[2]);if(embedded)return}
 if(!r){if(!manual)P(parent,'這個任務尚無可用的結構化資料，請在站內查相近名稱或流程。','muted');return}
 if(!manual){const p=panel(parent,'任務目的與接取線索');if(r[1]&&!/暂无描述/.test(r[1]))P(p,r[1]);else P(p,'遊戲資料未提供完整接取說明；下方列出已知目標與條件。','muted');r[3].forEach(s=>P(p,readableCondition(s)));const routes=PLAY_ROUTE.flatMap(([title,,ss],i)=>ss.filter(s=>norm(s[2])===norm(name)).map(s=>[title,i+1,s]));if(routes.length){P(p,'推薦處理時機');routes.forEach(([t,i,s])=>p.append(A(t+'・'+s[1],{v:'route',chapter:i},'inline-link')))}}
 const children=[...new Set(r[2])];const steps=children.map(id=>{const z=db.quests[id];if(!z)return null;return [z[0],z[1],z[3],effectLines(id)]}).filter(Boolean).filter(z=>!(/^(任務|任务)\d+$|·步[骤驟]\d+$/.test(z[0])&&!z[2].length&&!z[3].length&&(!z[1]||z[1]==='暂无描述。')));
 const p=panel(parent,manual?'遊戲內任務階段與獎勵（完整核對）':'任務步驟・依遊戲進度執行');
 if(steps.length){P(p,'下列是遊戲 v1.24.32 記錄的實際任務階段。若出現同名階段，依路線及當前任務提示選擇。','muted');questSteps(p,'q-'+qid,steps)}else{P(p,'此任務沒有獨立子階段。依上方目的交談、交付或完成戰鬥。','muted');if(r[3].length)r[3].forEach(s=>P(p,readableCondition(s)))}
 const rewards=effectLines(qid);if(rewards.length){const a=panel(parent,'任務獎勵與完成效果');rewards.forEach(s=>P(a,s))}
 if(!embedded)showSources(parent,[...(manual?.[4]||['W']),...(timing?.[2]||[])],x.path)
}
function table(parent,headers,rows){if(!rows.length)return;const box=E('div','','table-scroll'),t=E('table'),h=E('thead'),hr=E('tr'),body=E('tbody');headers.forEach(s=>hr.append(E('th',s)));h.append(hr);for(const row of rows){const r=E('tr');row.forEach(cell=>{const td=E('td');if(cell instanceof Node)td.append(cell);else inline(td,String(cell??'').replaceAll('FirstDropItems','首次通關獎勵').replaceAll('静态采集','固定寶箱／採集點').replaceAll('Buff','增益效果'));r.append(td)});body.append(r)}t.append(h,body);box.append(t);parent.append(box)}
function getRouteReward(name){const key=norm(bare(name));if(key.length<3)return [];const out=[];PLAY_ROUTE.forEach(([t,,ss],i)=>ss.forEach(s=>{if(norm(s[4]||'').includes(key)&&s[4]&&!/相關|等依/.test(s[4]))out.push({chapter:i+1,title:t,row:s})}));return out.slice(0,6)}
function getSourceRows(record){return record?.[1]||[]}
const methodLabel={'NPC商店':'商店購買','怪物/NPC掉落':'戰鬥掉落','掉落池':'可能掉落／切磋','使用物品':'使用物品','任务奖励':'任務獎勵','采集':'採集／寶箱','打造':'打造','炼丹':'煉丹','烹饪':'烹飪','钓鱼':'釣魚','爬塔':'蜃樓幻境','传承':'傳承','家园':'無名島家園'};
function usableSource(r){return !/^(None$|共 |共\d)/.test(r[1]||'')&&!(r[0]==='使用物品'&&/技能包|材料包|消耗品\]\]|图纸包|图鉴包|道具包/.test(r[1]||''))}
function acquisitionTable(parent,rows){
 let src=rows.filter(usableSource);
 const groups=[...new Set(src.map(r=>r[0]))];if(!groups.length)return false;
 for(const method of groups){
  const rr=src.filter(r=>r[0]===method);const dedup=new Map();for(const r of rr){const name=r[1],npc=name.match(/\[\[NPC\/([^|\]]+)/),label=name.match(/\|([^\]]+)\]\]/)?.[1]||titleOf(name);const place=npc?locFor(label,idOf(npc[1])):'';const questid=r[2]?.match(/任务ID (\d+)/)?.[1];const parentQ=rootById.get(questid);const key=[norm(label),place,r[2],r[3]].join('|');if(dedup.has(key))continue;dedup.set(key,[parentQ?A(tr(label)+'（'+bare(parentQ.name)+'）',{v:'quests',id:parentQ.id}):name,place||r[2]||'—',r[3]||'—'])}
  const list=[...dedup.values()];const box=E('div');box.append(E('h3',methodLabel[method]||tr(method)));if(method==='掉落池')P(box,'同名 NPC 可能有不同劇情模板。權重僅為掉落池內相對權重；可切磋者請以當前私人物品和戰力確認。','muted');table(box,['對象／來源','地點／條件','數量／備註'],list.slice(0,12));if(list.length>12){const d=E('details');d.append(E('summary','展開其餘 '+(list.length-12)+' 個來源'));table(d,['對象／來源','地點／條件','數量／備註'],list.slice(12));box.append(d)}parent.append(box)
 }return true;
}
function findCard(parent,[method,place,step,comment]){
 const d=E('div','','find-card');
 d.append(badge(method),inline(E('h3'),place));
 textWithLinks(d,step);
 if(comment)textWithLinks(d,comment,'muted');
 parent.append(d)
}
function qualityBadge(quality){
 return E('span',quality+'品質','badge quality-'+qualityColors[skillQualities.indexOf(quality)])
}
function skillBadges(parent,x){
 const {form,family,quality}=skillMeta(x);
 const a=E('div','','rowtop');
 if(family&&family!==form)a.append(badge(skillFamilies.find(([key])=>key===family)[1]));
 a.append(badge(skillFormLabel(form)));
 if(quality)a.append(qualityBadge(quality));
 if(skillHelp(x).length)a.append(badge('特殊取得'));
 parent.append(a)
}
function guideSections(main,x){
 titleBlock(main,x.name,'武家舊事 DLC・首次拜莊及可回訪時段');
 for(const [title,paragraphs,headers,rows] of x.sections){
   const p=panel(main,title);
   paragraphs.forEach(line=>textWithLinks(p,line));
   if(rows)table(p,headers,rows)
 }
 const related=panel(main,'山莊任務流程');
 for(const name of x.quests){const q=getQuest(name);if(q)related.append(A(name,{v:'quests',id:q.id},'inline-link'))}
 showSources(main,x.refs)
}
function timingView(main){
 titleBlock(main,'支線時限與錯過條件','依主線進度、場景事件及選項查詢。');
 const display=['主線截止','事件截止','互斥選項','建議先完成'];
 const rows=questList.map(q=>[q,timingFor(q)]).filter(([,entry])=>entry);
 for(const kind of display){
   const p=panel(main,kind);
   const matches=rows.filter(([,entry])=>entry[0]===kind);
   table(p,['任務','最晚何時做／怎麼選'],matches.map(([q,[,desc]])=>[A(bare(q.name),{v:'quests',id:q.id}),desc]));
 }
 P(main,'未列出截止條件的任務仍可能受章節、隊伍與好感影響。可到個別任務頁核對接取條件。','muted');
 showSources(main,['D','HP','H26','HC','HS','W'])
}
function acquisitionFor(parent,name,record,includeRoute=true){const p=panel(parent,'如何取得');const manual=itemHelp(name,record);manual.forEach(r=>findCard(p,r));
 const book=/使用後可以學習|使用后可以学习/.test(tr(record?.[0]||''));
 const loc=includeRoute&&!book?getRouteReward(name):[];
 for(const {chapter,title,row} of loc){const d=E('div','','find-card');d.append(badge(row[0]),E('h3',row[1]),E('p',row[3]),A('所在流程：'+title,{v:'route',chapter},'inline-link'));if(row[5])warn(d,row[5]);p.append(d)}
 const got=acquisitionTable(p,getSourceRows(record));if(!got&&!manual.length&&!loc.length)P(p,'目前資料未記載可供玩家正常取得的來源。可查同名武學的請教途徑、其他品質或圖紙。','muted');
 if(book){const skill=chooseName(name.replace(/殘章$/,''),'武學');if(skill)p.append(A('學習這門武學的方法',{v:'skills',id:skill.id},'btn primary'))}
 if(record?.[1]?.some(r=>!usableSource(r)&&r[0]==='使用物品'))P(p,'資料中的內部資源包未列為正常取得方式。','muted');
}
function itemDetail(main,x){const r=itemRecord(x.path);titleBlock(main,x.name,x.info||x.cat);acquisitionFor(main,x.name,r);if(r){const p=panel(main,'物品效果與屬性');if(r[0])P(p,r[0]);const attrs=r[2].filter(row=>!/^ARecipe$/.test(row[0]));if(attrs.length)table(p,['屬性／效果','數值','說明'],attrs);if(r[2].some(row=>row[0]==='ARecipe')){const related=chooseName(x.name,'打造');if(related)p.append(A('查看打造配方與所需材料',{v:'other',id:related.id},'btn'))}}else P(main,'此同名物品模板的獨立詳細資料尚缺；可查其他品階。','muted');const hepu=Object.hasOwn(jadeWeapons,x.name)||Object.hasOwn(jewelWeapons,x.name)||
 gemSources.some(([name])=>name===x.name)||kitchenRecipes.some(([name,,,dish,,special])=>[name,dish,special].includes(x.name));
 if(hepu)main.append(A('查和璞山莊配方與素材路線',{v:'items',id:hepuGuide.id},'btn primary'));
 showSources(main,hepu?hepuGuide.refs:['W','U','L'],x.path)}
function skillDetail(main,x){const r=skillRecord(x.path);const title=titleBlock(main,x.name);skillBadges(title,x);const p=panel(main,'如何取得・學習途徑');const help=skillHelp(x);help.forEach(row=>findCard(p,row));
 for(const it of getRouteReward(x.name)){const d=E('div','','find-card');d.append(badge(it.row[0]),E('h3',it.row[1]),E('p',it.row[3]),A('查看此步所在流程',{v:'route',chapter:it.chapter},'inline-link'));p.append(d)}
 if(r?.[2]?.length){p.append(E('h3','向 NPC 請教'));const rr=r[2].map(row=>{const m=row[0].match(/\[\[NPC\/([^|\]]+)(?:\|([^\]]+))?\]\]/);return [row[0],m?locFor(m[2]||titleOf(m[1]),idOf(m[1]))||row[1]||row[2]:row[1],row[2],row[3]]});table(p,['對象','所在區域／時機','門派','招式資料等級'],rr);P(p,'向指定人物提高好感；需符合戰力與武學點門檻，打開 NPC 的請教清單學習。','muted')}
 if(r?.[3]?.length){p.append(E('h3','秘籍及其取得方法'));for(const path of r[3]){const rec=itemRecord(path),a=E('div','','find-card');a.append(E('h3',titleOf(path)));const ok=acquisitionTable(a,getSourceRows(rec));if(!ok)P(a,'未記載正常玩家取得途徑，可查看上方請教／任務來源。','muted');a.append(pathLink(path,'查看此秘籍資料'));p.append(a)}}
 if(!r?.[2]?.length&&!r?.[3]?.length&&!help.length&&!getRouteReward(x.name).length)P(p,'目前查無可學習的途徑，可能是 NPC 專用武學。','muted');
 if(r){const d=panel(main,'招式效果');P(d,r[0]);P(d,r[1]);d.style.whiteSpace='pre-line'}
 showSources(main,help.some(row=>row[0].startsWith('DLC'))?['HP','H26','HC','W','ART']:['W','U','L','ART'],x.path);
}
function guideDetail(main,x){titleBlock(main,x.name,x.scope+'・'+x.cat);const p=panel(main,'執行方法');questSteps(p,'g-'+x.id,x.steps.map((s,i)=>[i===0?'前置與開始':'後續行動',s]));const related=questList.filter(q=>norm(x.name+' '+x.steps.join(' ')).includes(norm(bare(q.name)))&&bare(q.name).length>=4).slice(0,10);if(related.length){const p2=panel(main,'相關任務完整攻略');for(const q of related){const d=E('details','','extra-task');d.append(E('summary',q.name));let loaded=false;d.ontoggle=()=>{if(d.open&&!loaded){loaded=true;const body=E('div');renderQuestBody(body,q,true);d.append(body)}};p2.append(d)}}showSources(main,x.refs)}
function npcDetail(main,state){const rec=db.npcs[state.npc],name=tr(state.name||rec?.[0]||'人物');titleBlock(main,name,rec?tr(rec[2])+'・等級 '+rec[3]:'NPC');const c=companionFor(name);if(c)main.append(A(c.name+'｜入隊與後續劇情',{v:'party',id:c.id},'btn primary'));const p=panel(main,'所在位置及互動');P(p,locFor(name,state.npc)||'目前資料未提供常駐地圖；可能只在特定任務階段出現，請參考下列相關流程。');const other=all.filter(x=>x.kind==='g'&&norm(x.name+' '+x.steps.join(' ')).includes(norm(name))).slice(0,10);other.forEach(x=>p.append(A(x.name,{v:categoryFor(x),id:x.id},'inline-link')));
 const rows=[];for(const x of Object.entries(db.items)){const hits=x[1][1].filter(r=>r[1]?.includes('('+state.npc+')')&&usableSource(r));if(hits.length)rows.push([pathLink(x[0],titleOf(x[0])),[...new Set(hits.map(r=>methodLabel[r[0]]||tr(r[0])))].join('、')])}if(rows.length){const d=panel(main,'可買／可能取得的物品');table(d,['物品','途徑'],rows)}if(rec)showSources(main,['W'],'NPC/'+rec[0]+'('+state.npc+')')}
function otherDetail(main,x){
 titleBlock(main,x.name,x.cat+'・'+x.info);const p=panel(main,'相關內容');const related=all.filter(g=>g.kind==='g'&&norm(g.name+' '+g.steps.join(' ')).includes(norm(bare(x.name)))&&bare(x.name).length>=3).slice(0,12);related.forEach(g=>p.append(listRow(g,{v:categoryFor(g)})));
 if(x.cat==='地圖'){const r=PLAY_ROUTE.flatMap(([t,,ss],i)=>ss.filter(s=>norm(s[1]).includes(norm(x.name))).map(s=>({i,t,s})));r.forEach(({i,t,s})=>{const z=E('div','','find-card');z.append(E('h3',s[2]),E('p',s[3]),A(t,{v:'route',chapter:i+1}));gain(z,s[4]);p.append(z)})}
 else{const item=chooseName(x.name,'物品與防具')||chooseName(x.name,'兵器');if(item)p.append(A('查看物品取得方式',{v:'items',id:item.id},'btn'))}
 const host=panel(main,'詳細遊戲資料');P(host,'這個分類可按下方按鈕讀取站內詳細資料。','muted');host.append(B('展開資料',()=>loadWikiDetail(x,host)));showSources(main,['W'],x.path)
}
async function loadWikiDetail(x,host){host.replaceChildren(E('h2','詳細資料'),E('p','讀取中…'));try{const url=new URL('https://yijianwiki.cn/api.php');url.search=new URLSearchParams({action:'parse',page:x.path,prop:'text',format:'json',formatversion:'2',origin:'*'});const r=await fetch(url,{signal:AbortSignal.timeout(14000)});const html=(await r.json()).parse?.text;if(!html)throw Error();const tmp=document.createElement('template');tmp.innerHTML=html;const root=tmp.content.querySelector('.mw-parser-output')||tmp.content;root.querySelectorAll('script,style,iframe,form,figure,.wiki-nav,.wiki-footer,.mw-editsection').forEach(n=>n.remove());host.replaceChildren(E('h2','詳細資料'));for(const n of root.querySelectorAll('h2,h3,p,li,table')){if(n.closest('table')&&n.tagName!=='TABLE')continue;if(!n.textContent.trim())continue;if(n.tagName==='TABLE'){const rows=[...n.rows].map(row=>[...row.cells].map(c=>tr(c.textContent.trim())));table(host,rows.shift()||[],rows)}else if(n.tagName==='H2'||n.tagName==='H3')host.append(E('h3',tr(n.textContent)));else P(host,tr(n.textContent))}}catch{host.replaceChildren(E('h2','詳細資料'),E('p','原始資料服務目前無法讀取。站內已有遊玩流程和主要任務／武學／物品資料。'),B('重試',()=>loadWikiDetail(x,host)))}}
function teaser(x){if(x.ach)return x.ach.goal;if(x.kind==='companion')return x.intro;if(x.kind==='field')return '琢玉樓掌事兌換、珠光寶氣五種寶石、伙房四種食材與山莊問答。';if(x.kind==='g')return x.steps[0];if(x.kind==='npc')return x.info;if(/任務$/.test(x.cat)){const help=lookupHelp(x.name),q=db.quests[idOf(x.path)];return help?help[0]:(q?.[1]||'查看遊戲內任務階段');}
 if(x.cat==='武學'){const h=skillHelp(x)[0];if(h)return searchText(h[1]+'｜'+h[2]);const r=skillRecord(x.path);return r?.[2]?.length?'請教：'+tr(r[2][0][0].replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g,'$1'))+'・'+tr(r[2][0][2]):r?.[3]?.length?'有秘籍路徑，點開查來源':x.info||'查看招式效果'}
 if(/兵器|物品與防具/.test(x.cat)){const h=itemHelp(x.name,itemRecord(x.path))[0];if(h)return searchText(h[1]+'｜'+h[2]);const rows=getSourceRows(itemRecord(x.path)).filter(usableSource);if(rows.length){const r=rows[0];return (methodLabel[r[0]]||tr(r[0]))+'｜'+tr(r[1].replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g,(_,a,b)=>b||titleOf(a)))}return x.info||'查看物品用途及來源'}
 return x.info||x.cat;
}
function listRow(x,state){
 if(x.kind==='companion')return partyCard(x,state);
 const target=x.kind==='npc'?{v:'other',npc:x.id.slice(3),name:x.name}:detailsLink(x,state.v||categoryFor(x),state);
 const a=A('',target,'list-row');
 if(x.cat==='武學')skillBadges(a,x);
 else{
   const top=E('div','','rowtop');
   top.append(badge(x.cat));
   const timing=/任務$/.test(x.cat)&&timingFor(x);
   if(timing)top.append(badge(timing[0]));
   a.append(top)
 }
 a.append(E('div',x.name,'step-title'));
 const desc=teaser(x);
 P(a,desc.length>180?desc.slice(0,179)+'…':desc);
 return a
}
function selectFilter(parent,label,key,options,state){
 const field=E('label',label,'filter-field'),select=E('select');
 for(const [value,text] of options){const option=E('option',text);option.value=value;select.append(option)}
 select.value=state[key]||'';
 select.onchange=()=>{
   const params=new URLSearchParams(location.hash.slice(1));params.set('v',state.v);params.set(key,select.value);
   if(!select.value)params.delete(key);
   location.hash=params.toString()
 };
 field.append(select);parent.append(field)
}
function appendRows(parent,res,state,limit=40){
 const list=E('div','','list');parent.append(list);
 let shown=0;
 const more=B('顯示更多',add);
 function add(){
   res.slice(shown,shown+limit).forEach(x=>list.append(listRow(x,state)));
   shown+=limit;more.hidden=shown>=res.length
 }
 parent.append(more);add()
}
function skillList(main,state){
 titleBlock(main,'武學・學習與取得','依遊戲招式欄位分組，可同時用門類、招式和品質篩選。');
 const filters=E('div','','filter-bar');
 selectFilter(filters,'武學門類','cat',[['','全部門類'],...skillFamilies],state);
 selectFilter(filters,'招式分類','form',[['','全部招式'],...skillForms.map(form=>[form,skillFormLabel(form)])],state);
 selectFilter(filters,'品質','quality',[['','全部品質'],...skillQualities.map(quality=>[quality,quality+'品質'])],state);
 selectFilter(filters,'取得方式','special',[['','全部途徑'],['1','特殊取得攻略']],state);
 main.append(filters);
 const res=all.filter(x=>{
   if(x.cat!=='武學')return false;
   const {form,family,quality}=skillMeta(x);
   return (!state.cat||family===state.cat)&&(!state.form||form===state.form)&&
     (!state.quality||quality===state.quality)&&(!state.special||skillHelp(x).length)
 });
 P(main,res.length+' 筆符合資料','muted');
 for(const form of skillForms){
   const group=res.filter(x=>skillMeta(x).form===form);
   if(!group.length)continue;
   const section=E('section','','skill-group');
   section.append(E('h2',skillFormLabel(form)+'（'+group.length+'）'));
   appendRows(section,group,state,8);main.append(section)
 }
 if(!res.length)P(main,'找不到符合的武學。可放寬門類、招式或品質篩選。');
}
function listView(state){
 const main=$('content'),v=state.v;let res=[],title='',sub='',opts=[];if(v==='skills')return skillList(main,state);
 if(v==='search'){title='搜尋「'+state.q+'」';const clean=s=>norm(s).replace(/怎麼取得|如何取得|取得方法|獲得方法|入隊條件|招募條件|專屬劇情|怎麼拿|在哪裡|怎麼刷|如何解|怎麼解|任務流程|[?？]/g,'');const terms=state.q.trim().split(/\s+/).map(clean).filter(Boolean);const term=terms.join('')||norm(state.q);const named=companionFor(term)||COMPANIONS.find(c=>norm(state.q).includes(norm(c.name)));
 const candidates=[...all,...npcList.filter(n=>!companionFor(n.name))];const getIndex=x=>{
 if(x.ach){
   const key=achNorm(term.replace(/成就|達成條件/g,''));
   const idx=achNorm([x.name,x.cat,...x.steps].join(' '));
   return (key&&idx.includes(key)?term+' ':'')+idx
 }
 if(x.kind==='companion'){
   if(x===named&&(companionFor(term)===x||/入隊|招募|加入|夥伴|隊友|後續|劇情|歸隊|失敗|離隊|好感|選項/.test(tr(state.q))))return norm(state.q+' '+term);
   if(named&&x!==named&&companionFor(term))return '';
   return norm([x.name,x.scope,'夥伴招募 入隊 後續劇情 隊友',...x.steps].join(' '));
 }
 const manual=/任務$/.test(x.cat)?lookupHelp(x.name):null,timing=/任務$/.test(x.cat)?timingFor(x):null;
 const skill=x.cat==='武學'?skillMeta(x):null;
 return norm(searchText([x.name,x.cat,x.info,x.scope,...(x.steps||[]),teaser(x),manual?.slice(0,4),timing?.[1],
    ...(skill?[skillFormLabel(skill.form),skill.family,skill.quality,skillHelp(x)]:findHelp(x.name))].join(' ')))
 };res=candidates.filter(x=>{const idx=getIndex(x);return terms.length?terms.every(t=>idx.includes(t)):idx.includes(term)});const partyQuery=/入隊|招募|夥伴|隊友/.test(tr(state.q));const score=x=>(x.ach&&achNorm(x.name)===achNorm(term.replace(/成就|達成條件/g,''))?4000:0)+(x===named?3500:0)+(partyQuery&&x.cat==='夥伴與專屬劇情'&&norm(x.name).includes(term)?2000:0)+(norm(bare(x.name))===term?1000:norm(x.name).includes(term)?500+(x.kind==='g'?30:0):x.kind==='g'?100:25);res.sort((a,b)=>score(b)-score(a));opts=[['','全部'],['quests','任務'],['skills','武學'],['items','物品／裝備'],['party','夥伴'],['achievements','成就'],['tips','攻略'],['other','其他']];if(state.cat)res=res.filter(x=>categoryFor(x)===state.cat)}
 else if(v==='quests'){title='主線與支線任務';sub='顯示接取條件、所有任務階段、獎勵與分歧。';res=questList;opts=[['','全部'],['主線任務','主線'],['支線任務','支線']];if(state.timing)res=res.filter(x=>timingFor(x)?.[0]===state.timing)}
 else if(v==='items'){title='物品、裝備與取得方式';sub='直接查購買對象、掉落、任務獎勵、寶箱或打造。';res=all.filter(x=>/兵器|物品與防具/.test(x.cat));opts=[['','全部'],['兵器','兵器'],['防具','防具'],['配方','圖紙／配方'],['秘籍','秘籍'],['药物','藥品'],['材料','材料']];if(state.cat)res=res.filter(x=>norm(x.cat+' '+x.info+' '+x.name).includes(norm(state.cat)))}
 else if(v==='party')return partyList(main,state);
 else if(v==='tips'){title='練功與技巧';sub='練武學點、經脈、流派、隱藏物品、解謎與關鍵分歧。';res=all.filter(x=>x.kind==='g'&&x.cat!=='夥伴與專屬劇情');opts=[['','全部'],...[...new Set(res.map(x=>x.cat))].map(c=>[c,c])]}
 else{title='地圖、生活技藝與收集';sub='選擇分類或直接在上方搜尋。';res=all.filter(x=>categoryFor(x)==='other');opts=[['','全部'],['地圖','地圖'],['打造','打造'],['煉丹','煉丹'],['烹飪','烹飪'],['採集','採集'],['分解','分解'],['經脈','經脈'],['魚種','魚種']]}
 if(!['search','skills','items'].includes(v)&&state.cat)res=res.filter(x=>x.cat===state.cat);
 titleBlock(main,title,sub);
 if(v==='quests'){
   const controls=E('div','','filter-bar');
   selectFilter(controls,'時限與分歧','timing',[['','全部'],...['主線截止','事件截止','互斥選項','建議先完成'].map(k=>[k,k])],state);
   controls.append(A('看全部支線截止與分歧',{v:'timing'},'btn'));main.append(controls)
 }
 if(v==='items')main.append(A('和璞山莊問答、打造與伙房',{v:'items',id:hepuGuide.id},'btn primary'));
 const chips=E('div','','chips');if(v==='other')chips.append(A('成就攻略',{v:'achievements'},'chip'));opts.forEach(([val,label])=>chips.append(A(label,{v,q:state.q,cat:val,timing:state.timing},'chip'+(state.cat===val?' active':''))));main.append(chips,E('p',res.length.toLocaleString()+' 筆符合資料','muted'));
 appendRows(main,res,state);if(!res.length)P(main,'找不到結果。可試較短的關鍵字、原名或其他分類。');
}
function sources(main){titleBlock(main,'攻略來源與版本','2026-12-13 ・ Steam PC v1.24.32');const p=panel(main,'涵蓋範圍');P(p,'本版包含 '+achievements().length+' 項成就、'+PLAY_ROUTE.length+' 段可勾選行程、'+questList.length+' 條主支線索引、'+Object.keys(db.quests).length+' 筆任務階段、'+Object.keys(db.skills).length+' 筆遊戲武學資料、'+Object.keys(db.items).length+' 個物品詳細頁（含重名、NPC 專用和內部模板）。');P(p,'行程按遊玩階段重整，DLC、支線可穿插。實際遊戲可能因好感、隊伍、前置、難度或更新不同而分歧。已把遊戲資料記錄的條件和來源列在本站；沒有資料的項目會明確標示。');P(p,'主支線、武學、兵器與物品來源資料已儲存至站內。地圖和其他技藝的長篇原始資料可在頁內選擇讀取。');for(const k of ['ACH','ALIST','A','END','P','P31','P26','D','HP','H26','HC','HM','U','L','ART','COL','B','S','M','DL','W'])if(SOURCES[k]){const x=panel(main,SOURCES[k][0]);P(x,SOURCES[k][2]);x.append(A('原文 ↗',SOURCES[k][1]))}const a=panel(main,'授權');P(a,'遊戲資料部分由逸劍風雲決 Wiki v1.24.32 公開資料（CC BY-SA 4.0）轉換欄位、加上繁體與查詢操作。');a.append(A('CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'));P(a,'參考玩家攻略的事實與內容依各個任務／章節的資料出處核對，未實機逐一驗證。')}
const itemsById=()=>new Map(all.map(x=>[x.id,x]));
function render(){
 const p=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));let v=p.v||'route';if((v==='other'||v==='data')&&p.cat==='成就')v='achievements';if(achievements().some(x=>x.id===p.id))v='achievements';if(v==='guide')v='tips';if(v==='data')v='other';if(!categories.some(k=>k[0]===v)&&v!=='search')v='route';
 const state={v,q:p.q||'',cat:p.cat||'',form:p.form||'',quality:p.quality||'',special:p.special||'',timing:p.timing||'',chapter:Math.max(1,Math.min(PLAY_ROUTE.length,Number(p.chapter)||lastChapter)),npc:p.npc,name:p.name,id:p.id};$('q').value=state.q;
 const nav=$('nav');nav.replaceChildren();categories.forEach(([k,l])=>nav.append(A(l,{v:k},k===v?'active':'')));sideNavigation(state);
 const active=nav.querySelector('.active');
 if(active)nav.scrollLeft=Math.max(0,active.offsetLeft-(nav.clientWidth-active.offsetWidth)/2);
 const main=$('content');main.replaceChildren();const x=oldParty.get(p.id)||itemsById().get(p.id);if(state.npc){const c=companionFor(db.npcs[state.npc]?.[0]||state.name);
 if(c){main.append(A('← 所有夥伴',{v:'party'},'btn'));companionDetail(main,c);return}
 main.append(A('← 返回搜尋',{v:'search',q:state.name||''},'btn'));npcDetail(main,state);return}
 if(x?.ach)return achDetail(main,x,p);
 if(v==='achievements'&&!x)return achList(main,state,p);
 if(x){const back=E('div','','crumb');back.append(A('← '+(p.q?'搜尋結果':'返回分類'),{v:p.q?'search':v,q:p.q||'',cat:p.cat,form:p.form,quality:p.quality,special:p.special,timing:p.timing}));main.append(back);if(x.kind==='companion'){
   if(p.q)back.append(A('所有夥伴',{v:'party'},'inline-link'));
   companionDetail(main,x);return
 }if(x.kind==='field'){guideSections(main,x);return}if(x.kind==='g'){guideDetail(main,x);return}if(/任務$/.test(x.cat)){titleBlock(main,bare(x.name),x.cat);
 const related=COMPANIONS.filter(c=>c.stages.some(([head])=>norm(head).includes(norm(bare(x.name)))));
 if(related.length){const bar=E('div','','party-related');bar.append('從頭看人物劇情');for(const c of related)bar.append(A(c.name,{v:'party',id:c.id},'btn'));main.append(bar)}
 renderQuestBody(main,x);return}if(x.cat==='武學'){skillDetail(main,x);return}if(/兵器|物品與防具/.test(x.cat)){itemDetail(main,x);return}otherDetail(main,x);return}
 if(v==='route')renderRoute(state);else if(v==='sources')sources(main);else if(v==='timing')timingView(main);else listView(state)
}
$('searchform').onsubmit=e=>{e.preventDefault();const q=$('q').value.trim();if(q)location.hash=hash({v:'search',q})};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('q').focus()}});
window.addEventListener('hashchange',()=>{if(Object.keys(db).length){render();window.scrollTo(0,0)}});
(async()=>{try{db=Object.fromEntries(await Promise.all(Object.entries(DATA_BUNDLES).map(async([key,paths])=>[key,await bundle(paths)])));initData();render()}catch(e){$('content').replaceChildren(E('h1','攻略資料載入失敗'),E('p','請重新載入頁面。若仍無法開啟，請確認瀏覽器支援最新的壓縮資料讀取功能。'),B('重新載入',()=>location.reload()));console.error(e)}})();
