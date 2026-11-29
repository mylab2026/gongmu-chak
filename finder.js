// 문서 어디 있지?: PC에서 만든 색인으로 먼저 찾고, AI는 사용자가 누를 때만 후보를 다시 고릅니다.
const Finder={project:null,picked:new Map()};
const finderStyle=document.createElement('style');finderStyle.textContent=`
#home .choices{grid-template-columns:repeat(3,1fr)}
#finder .finder-result{margin:10px 0;display:grid;grid-template-columns:132px minmax(0,1fr);gap:16px;align-items:start}
#finder .f-pick{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-meta,13px);color:var(--ink-2,#344054);cursor:pointer;margin-left:auto}
#finder .f-pick input{width:18px;height:18px}
#finder .finder-result.picked{outline:2px solid #345fe2;outline-offset:-2px}
#finder .finder-pickbar{position:sticky;bottom:12px;z-index:5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0;padding:12px 16px;border-radius:12px;background:#345fe2;color:#fff;box-shadow:0 6px 18px rgba(16,24,40,.18)}
#finder .finder-pickbar button{background:#fff;color:#1d3fa8;border-color:#fff}#finder .finder-pickbar button.ghost{background:transparent;color:#fff}
#finder .finder-result.is-photo{grid-template-columns:220px minmax(0,1fr)}
#finder .f-thumb{width:100%;aspect-ratio:3/4;display:grid;place-items:center;border:1px solid #dbe3f0;border-radius:10px;background:#f4f6fa;color:#8a94a8;font-weight:700;overflow:hidden}
#finder .is-photo .f-thumb{aspect-ratio:4/3}#finder .f-thumb img{width:100%;height:100%;object-fit:cover;display:block}
@media (max-width:720px){#finder .finder-result,#finder .finder-result.is-photo{grid-template-columns:1fr}}
#finder mark{background:#fff1b8;padding:0 2px;border-radius:3px}
#finder .finder-narrow{border:1px solid #c9d6f5;background:#f5f8ff;border-radius:10px;padding:12px 14px;margin:12px 0}.finder-narrow .row{margin:8px 0 4px;flex-wrap:wrap}.finder-more{margin-top:8px}.finder-more>summary{cursor:pointer;color:var(--muted,#667)}
.finder-ai{border:2px solid #b5c8f8;background:#f5f8ff}
#finder .finder-modes{display:grid;grid-template-columns:1fr 1fr;gap:14px}#finder .finder-modes .card{margin:0}
#finder .finder-ask{border:2px solid #b5c8f8;background:#f5f8ff}#finder .finder-ask textarea{width:100%;box-sizing:border-box;margin:6px 0;font:inherit;padding:8px 10px;border-radius:8px;border:1px solid #b5c8f8}
#finder .finder-modes label .pill{margin-left:6px;font-weight:400}
@media(max-width:900px){#finder .finder-modes{grid-template-columns:1fr}}
@media(max-width:720px){#home .choices{grid-template-columns:1fr}}`;document.body.appendChild(finderStyle);
const findButton=document.createElement('button');findButton.id='findButton';findButton.innerHTML='<b>문서 어디 있지?</b><br><small>정리해 둔 사업에서 파일명·폴더·문서 내용으로 찾습니다.</small>';$('#ongoingButton').after(findButton);
const finder=document.createElement('section');finder.id='finder';finder.hidden=true;
finder.innerHTML='<button id="finderBack">뒤로가기</button><h1>문서 어디 있지?</h1>'
+'<div class="card"><label for="finderProject">사업</label><select id="finderProject"></select><p class="muted" id="finderIndexInfo"></p><button id="finderReindex">문서 색인 새로 고침</button><p class="muted">색인은 PC에만 저장합니다. 이미 읽은 문서는 다시 읽지 않아 두 번째부터 빠릅니다.</p></div>'
+'<div class="card"><strong>이 사업의 폴더 구조</strong><p class="muted">폴더 이름을 누르면 그 안의 문서가 아래에 나옵니다.</p><div id="finderDiagram"></div></div>'
// 2026-11-28 LIM: 키워드 찾기(단어 몇 개, PC에서 바로)와 AI 찾기(문장으로 자세히)의 차이가 화면에서 느껴지게 두 칸으로 나눈다.
+'<div class="finder-modes"><div class="card finder-key"><label for="finderQuery">키워드로 찾기 <span class="pill">PC에서 바로 · AI 사용 안 함</span></label>'
+'<div class="row"><input id="finderQuery" placeholder="단어 1~3개 · 예: 착공계  설계변경 2차  한빛건설" style="flex:1"><button class="primary" id="finderSearch">찾기</button></div>'
+'<p class="muted">파일명·폴더 이름·문서 앞부분에서 단어를 찾습니다. ‘사진’·‘도면’은 그 종류의 파일도 찾습니다.</p></div>'
+'<div class="card finder-ask"><label for="finderAsk">AI에게 물어보기 <span class="pill">문장으로 자세히</span></label>'
+'<textarea id="finderAsk" rows="3" placeholder="예: 11월에 받은 학생회관 누수 관련 현장 사진이랑 보수 요청 공문 찾아줘"></textarea>'
+'<div class="row"><button class="primary" id="finderAI">AI로 찾기</button><span class="muted">사진은 한 번에 60장씩 보고, 남으면 ‘계속 찾기’로 더 봅니다 · 기간·장소·종류를 자세히 적을수록 빨리 찾아요</span></div></div></div>'
+'<div id="finderAIResults"></div><div id="finderResults"></div><div id="finderPickBar" class="finder-pickbar" hidden></div>';
$('#home').after(finder);$('#finderBack').onclick=()=>goHome();
const finderBaseShow=show;show=function(step){finder.hidden=true;return finderBaseShow(step);};
const finderBaseHome=goHome;goHome=function(){finder.hidden=true;return finderBaseHome();};
function finderMark(text,terms){let out=esc(text);for(const term of terms){if(!term)continue;const pattern=esc(term).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');out=out.replace(new RegExp(pattern,'gi'),m=>'<mark>'+m+'</mark>');}return out;}
async function finderInfo(){const id=$('#finderProject').value;if(!id){$('#finderIndexInfo').textContent='';return null;}const info=await api('/index-info',{id});$('#finderIndexInfo').textContent=info.builtAt?'마지막 색인 '+info.builtAt+' · 파일 '+info.count+'개 · 내용을 읽은 문서 '+info.withText+'개':'아직 색인이 없습니다. 처음 한 번은 문서 수에 따라 몇 분 걸릴 수 있습니다.';return info;}
async function finderIndex(){const id=$('#finderProject').value;if(!id)throw Error('사업을 먼저 선택해주세요.');const job=await api('/index-start',{id});while(true){const status=await api('/index-status',{job:job.id});$('#busyText').textContent='문서 색인 중 · '+status.processed+' / '+(status.count||'?')+'개 · 새로 읽은 문서 '+status.read+'개';if(status.status==='done')break;if(['failed','cancelled'].includes(status.status))throw Error(status.error||'색인을 마치지 못했습니다.');await new Promise(resolve=>setTimeout(resolve,700));}return finderInfo();}
function finderCard(r,terms,ai){const ext=(r.name.split('.').pop()||'').toUpperCase(),photo=r.kind==='사진';return '<article class="card finder-result'+(ai?' finder-ai':'')+(photo?' is-photo':'')+(Finder.picked.has(r.relative)?' picked':'')+'"><div class="f-thumb" data-fthumb="'+esc(r.relative)+'">'+esc(ext)+'</div><div class="f-body"><div class="row"><strong>'+finderMark(r.name,terms)+'</strong>'+(r.kind?'<span class="pill">'+esc(r.kind)+'</span>':'')+(ai?'<span class="pill">AI 추천 · 확신 '+Math.round((r.confidence||0)*100)+'%</span>':'')+'<label class="f-pick"><input type="checkbox" data-pick="'+esc(r.relative)+'" data-pick-name="'+esc(r.name)+'"'+(Finder.picked.has(r.relative)?' checked':'')+'>선택</label></div><div class="path">'+finderMark(r.folder,terms)+'</div>'+(ai&&r.aiReason?'<p>'+esc(r.aiReason)+'</p>':'')+(r.snippet?'<p class="muted">'+finderMark(r.snippet,terms)+'</p>':'')+'<p class="muted">'+esc((r.reasons||[]).join(' · '))+'</p><div class="row"><button data-open-file="'+esc(r.relative)+'">파일 열기</button><button data-reveal-file="'+esc(r.relative)+'">폴더에서 보기</button><button data-download-file="'+esc(r.relative)+'" data-download-name="'+esc(r.name)+'">내려받기</button></div></div></article>';}
// 2026-11-28 LIM: 찾은 결과도 모아보기처럼 미리보기(사진·PDF). 한 번 불러온 것은 다시 부르지 않는다.
const finderThumbCache=new Map();
function finderThumbs(){const queue=$$('[data-fthumb]');let active=0;const id=$('#finderProject').value;
 const next=()=>{while(active<4&&queue.length){const el=queue.shift(),rel=el.dataset.fthumb;if(!/\.(jpe?g|png|gif|bmp|webp|tiff?|heic|pdf)$/i.test(rel))continue;const put=data=>{if(data)el.innerHTML='<img alt="" src="'+data+'">';};
  if(finderThumbCache.has(rel)){put(finderThumbCache.get(rel));continue;}active++;api('/thumb',{id,relative:rel}).then(r=>{finderThumbCache.set(rel,r.data);put(r.data);}).catch(()=>{}).finally(()=>{active--;next();});}};next();}
// 2026-11-28 LIM: 찾은 파일 내려받기(원본은 그대로, 복사본을 내려받기 폴더로)
async function finderDownload(relative,name){let response;try{response=await fetch('/download',{method:'POST',headers:{'Content-Type':'application/json','X-App-Token':TOKEN},body:JSON.stringify({id:$('#finderProject').value,relative})});}catch(e){throw Error('프로그램과 연결이 끊겼습니다. 실행 창을 확인해주세요.');}
 if(!response.ok){let message='파일을 내려받지 못했습니다.';try{message=(await response.json()).error||message;}catch(e){}throw Error(message);}
 const url=URL.createObjectURL(await response.blob());const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function finderRender(result){const terms=result.terms||[];Finder.last=result;
 $('#finderResults').innerHTML='<p class="muted">'+(result.browse?esc(result.browse)+' 안의 문서 '+result.total+'개':result.total?'찾은 문서 '+result.total+'개'+(result.total>result.results.length?' 중 상위 '+result.results.length+'개':'')+' · 일치 정도 순'+(result.hiddenFolderOnly?' · 상위 폴더 이름에만 들어 있는 '+result.hiddenFolderOnly+'개는 뺐습니다':''):'일치하는 문서가 없습니다. 다른 단어로 찾거나 “AI로 더 정확히 찾기”를 눌러주세요.')+'</p>'+result.results.map(r=>finderCard(r,terms,false)).join('');
 const ai=result.ai;if(ai&&!result.moreRound){Finder.rounds=[];Finder.query=result.query||$('#finderAsk').value.trim();Finder.plan=ai.plan;Finder.remaining=ai.photosRemaining||0;}
 $('#finderAIResults').innerHTML=ai?'<div class="card"><strong>AI 추천'+(Finder.rounds?.length||Finder.remaining?' · 1차':'')+'</strong>'+(ai.plan?'<p class="muted">AI가 이렇게 찾았어요 · 검색어: '+esc((ai.plan.keywords||[]).join(', ')||'-')+((ai.plan.kinds||[]).length?' · 종류: '+esc(ai.plan.kinds.join(', ')):'')+(ai.plan.dateFrom||ai.plan.dateTo?' · 기간: '+esc((ai.plan.dateFrom||'')+' ~ '+(ai.plan.dateTo||'')):'')+'</p>':ai.expanded.length?'<p class="muted">함께 찾은 단어: '+esc(ai.expanded.join(', '))+'</p>':'')+(ai.picks.length?ai.picks.map(r=>finderCard(r,terms,true)).join(''):'<p class="muted">AI가 확신할 만한 문서를 고르지 못했습니다. 아래 질문에 답하거나 질문을 더 자세히 적어주세요.</p>')
  +(ai.narrow?'<div class="finder-narrow"><b>'+esc(ai.narrow.question)+'</b><div class="row">'+ai.narrow.options.map(o=>'<button data-narrow="'+esc(o)+'">'+esc(o)+'</button>').join('')+'<button data-narrow-free>직접 더 적기</button></div><p class="muted">누르면 질문에 덧붙여 다시 찾습니다(AI 최대 2회 호출).</p></div>':'')
  +'<p class="muted">이번 AI 호출 '+ai.calls+'회'+(ai.photosSeen?' · AI가 사진 '+ai.photosSeen+'장을 미리보기로 보고 내용 설명을 색인에 남겼습니다(다음부터 키워드로도 찾음)':'')+'</p></div>'+photoRoundsHtml():'';
 if(ai){const list=$('#finderResults');list.innerHTML='<details class="finder-more"><summary>AI가 살펴본 PC 검색 후보 '+result.results.length+'개 보기</summary>'+list.innerHTML+'</details>';}
 $$('[data-narrow]').forEach(b=>b.onclick=()=>{const box=$('#finderAsk');box.value=box.value.trim()+' · '+ai.narrow.question.replace(/[?？]\s*$/,'')+': '+b.dataset.narrow;finderAskRun(false);});
 $$('[data-narrow-free]').forEach(b=>b.onclick=()=>{const box=$('#finderAsk');box.value=box.value.trim()+' · ';box.focus();});
 $$('[data-open-file]').forEach(b=>b.onclick=()=>task('파일 여는 중…',()=>api('/open',{id:$('#finderProject').value,relative:b.dataset.openFile,reveal:false})));
 $$('[data-reveal-file]').forEach(b=>b.onclick=()=>task('폴더 여는 중…',()=>api('/open',{id:$('#finderProject').value,relative:b.dataset.revealFile,reveal:true})));
 $$('[data-download-file]').forEach(b=>b.onclick=()=>task('파일 내려받는 중…',()=>finderDownload(b.dataset.downloadFile,b.dataset.downloadName)));
 bindPhotoRounds();bindPicks();finderThumbs();}
/* 2026-11-29 LIM: 필요한 파일을 체크해 한꺼번에 내려받기(사본 ZIP, 사업 폴더 기준 경로 유지). 체크는 다시 찾거나 계속 찾기를 눌러도 남는다. */
function renderPickBar(){const bar=$('#finderPickBar');if(!bar)return;const n=Finder.picked.size,visible=$$('[data-pick]').length;
 bar.hidden=!n&&!visible;if(bar.hidden)return;
 bar.innerHTML='<b>'+(n?'선택 '+n+'개':'필요한 파일을 체크하세요')+'</b><button id="finderPickDownload"'+(n?'':' disabled')+'>선택한 파일 모두 내려받기</button><button class="ghost" id="finderPickAll">보이는 결과 모두 선택</button>'+(n?'<button class="ghost" id="finderPickClear">선택 해제</button>':'');
 $('#finderPickAll').onclick=()=>{$$('[data-pick]').forEach(b=>Finder.picked.set(b.dataset.pick,b.dataset.pickName));syncPicks();};
 if($('#finderPickClear'))$('#finderPickClear').onclick=()=>{Finder.picked.clear();syncPicks();};
 $('#finderPickDownload').onclick=()=>task('선택한 파일 '+n+'개를 묶는 중…',()=>finderDownloadMany([...Finder.picked.keys()]));}
function syncPicks(){$$('[data-pick]').forEach(b=>{b.checked=Finder.picked.has(b.dataset.pick);b.closest('.finder-result')?.classList.toggle('picked',b.checked);});renderPickBar();}
function bindPicks(){$$('[data-pick]').forEach(b=>b.onchange=()=>{b.checked?Finder.picked.set(b.dataset.pick,b.dataset.pickName):Finder.picked.delete(b.dataset.pick);syncPicks();});renderPickBar();}
async function finderDownloadMany(relatives,id=$('#finderProject').value){let response;try{response=await fetch('/download-zip',{method:'POST',headers:{'Content-Type':'application/json','X-App-Token':TOKEN},body:JSON.stringify({id,relatives})});}catch(e){throw Error('프로그램과 연결이 끊겼습니다. 실행 창을 확인해주세요.');}
 if(!response.ok){let message='파일을 내려받지 못했습니다.';try{message=(await response.json()).error||message;}catch(e){}throw Error(message);}
 const disposition=response.headers.get('Content-Disposition')||'',m=/filename\*=UTF-8''([^;]+)/.exec(disposition),name=m?decodeURIComponent(m[1]):'공무착착_선택파일.zip';
 const url=URL.createObjectURL(await response.blob());const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
/* 2026-11-29 LIM: 사진 찾기가 빠뜨림 — AI가 한 번에 사진 12장만 봤다(0.11.10부터 60장). '계속 찾기'로 아직 안 본 사진을 더 보고, 차수별로 찾은 결과를 쌓아 보여 준다. */
function photoRoundsHtml(){const rounds=Finder.rounds||[],left=Finder.remaining||0;if(!rounds.length&&!left)return '';
 const pace=Finder.pace||{},batch=Math.min(left,60),sec=Math.round((pace.callSeconds||20)*1.3);
 return rounds.map(r=>'<div class="card finder-round"><strong>AI 추천 · '+r.n+'차 · 사진 '+r.seen+'장 확인</strong>'+(r.picks.length?r.picks.map(p=>finderCard(p,[],true)).join(''):'<p class="muted">이번 차수에는 맞는 사진이 없었습니다.</p>')+(r.failed?'<p class="warn">'+r.failed+'묶음은 AI 응답을 받지 못했습니다. 계속 찾기에서 다시 봅니다.</p>':'')+'</div>').join('')
  +(left?'<div class="card finder-more-photos"><p><b>아직 AI가 보지 않은 사진 '+left+'장</b> · 찾은 사진은 위에 차수별로 쌓입니다.</p><button class="primary" id="finderPhotoMore">계속 찾기 (다음 '+batch+'장, 약 '+sec+'초)</button></div>':(rounds.length?'<p class="muted">이 사업의 사진을 모두 AI가 보았습니다. 이제 키워드 찾기로도 사진 설명을 찾을 수 있습니다.</p>':''));}
function bindPhotoRounds(){const more=$('#finderPhotoMore');if(!more)return;more.onclick=()=>task('남은 사진을 AI가 보는 중…',async()=>{
  if(!Finder.pace)Finder.pace=await api('/ai-speed',{}).catch(()=>({}));const expect=Math.round((Finder.pace.callSeconds||20)*1.3),began=Date.now();
  const tick=()=>{const elapsed=(Date.now()-began)/1000;busyProgress({text:'남은 사진을 AI가 보는 중…',detail:'예상 대기 시간: 약 '+busyTime(expect)+' (사진 20장씩 3묶음 동시)',elapsed,remaining:Math.max(0,expect-elapsed)});};tick();const timer=setInterval(tick,1000);
  try{const r=await api('/search-photos-more',{id:$('#finderProject').value,query:Finder.query,plan:Finder.plan});
   Finder.rounds.push({n:Finder.rounds.length+2,picks:r.picks,seen:r.seen,failed:r.failed});Finder.remaining=r.remaining;
   finderRender({...Finder.last,moreRound:true});const last=$$('.finder-round').pop();last?.scrollIntoView?.({block:'start',behavior:'smooth'});}
  finally{clearInterval(timer);busyProgress(null);}});}
function finderDiagram(){const project=S.status.projects.find(p=>p.id===$('#finderProject').value);$('#finderDiagram').innerHTML=project?structureDiagram(project.tree,true):'';$$('[data-browse]').forEach(b=>b.onclick=()=>task('폴더 문서 확인 중…',async()=>{finderRender(await api('/browse',{id:$('#finderProject').value,folder:b.dataset.browse}));}));}
function finderClear(){$('#finderResults').innerHTML='';$('#finderAIResults').innerHTML='';renderPickBar();}
findButton.onclick=()=>task('등록된 사업 확인 중…',async()=>{await refresh();clearError();$('#home').hidden=true;$('#wizard').hidden=true;finder.hidden=false;const list=S.status.projects;$('#finderProject').innerHTML=list.length?list.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join(''):'<option value="">등록된 사업이 없습니다 · 처음 문서 정리로 등록해주세요</option>';$('#finderProject').value=Finder.project&&list.some(p=>p.id===Finder.project)?Finder.project:(list[0]?.id||'');finderClear();finderDiagram();if(list.length)await finderIndex();$('#finderQuery').focus();});
$('#finderProject').onchange=()=>task('문서 색인 확인 중…',async()=>{Finder.project=$('#finderProject').value;Finder.picked.clear();finderClear();finderDiagram();await finderIndex();});
$('#finderReindex').onclick=()=>task('문서 색인 중…',finderIndex);
function finderInput(){if(!$('#finderProject').value)throw Error('사업을 먼저 선택해주세요.');const query=$('#finderQuery').value.trim();if(!query)throw Error('찾을 문서의 이름이나 내용을 입력해주세요.');return query;}
$('#finderSearch').onclick=()=>task('문서 찾는 중…',async()=>{const query=finderInput();finderRender(await api('/search',{id:$('#finderProject').value,query}));});
$('#finderQuery').addEventListener('keydown',event=>{if(event.key==='Enter')$('#finderSearch').click();});
function finderAskRun(confirmFirst){return task('AI로 찾는 중…',async()=>{if(!$('#finderProject').value)throw Error('사업을 먼저 선택해주세요.');const query=$('#finderAsk').value.trim();if(!query)throw Error('AI에게 물어볼 내용을 문장으로 적어주세요. 예: 11월 누수 현장 사진 찾아줘');if(!S.status.configured)throw Error('AI 연결 설정에서 API 키와 모델을 먼저 등록해주세요.');if(confirmFirst&&!await ask('AI로 찾을까요?','AI는 문서를 찾을 때 2번, 사진을 찾을 때는 사진 20장 묶음까지 최대 4번 씁니다. 사진은 한 번에 60장씩 보고, 남으면 ‘계속 찾기’로 더 봅니다. 기간·장소·문서 종류를 자세히 적을수록 더 빨리 찾습니다.'))return;const pace=await api('/ai-speed',{}).catch(()=>null),expect=Math.round((pace?.callSeconds||20)*2),began=Date.now();
 const tick=()=>{const elapsed=(Date.now()-began)/1000;busyProgress({text:'AI로 찾는 중…',detail:'예상 대기 시간: 약 '+busyTime(expect)+' (AI 최대 '+(/사진|현장|게시판|촬영/.test(query)?'4번, 사진 60장':'2번')+')',elapsed,remaining:Math.max(0,expect-elapsed),note:elapsed>expect?'예상보다 오래 걸리고 있습니다. 학내 AI 응답을 기다리는 중입니다.':''});};
 tick();const timer=setInterval(tick,1000);try{finderRender(await api('/search-ai',{id:$('#finderProject').value,query}));}finally{clearInterval(timer);busyProgress(null);}});}
$('#finderAI').onclick=()=>finderAskRun(true);
