(()=>{
const $=id=>document.getElementById(id),chunks=window.COURSE_CHUNKS||[],lessons=window.STUDY_LESSONS||[];
const weeks=[...new Set(lessons.map(l=>l.week))],labels={W1:"学科起源与设计",W2:"研究方法",W3:"信号检测论",W4:"SDT 工程应用",W5:"选择性注意",W6:"视觉搜索",W7:"显示设计",W8:"空间认知",W9:"工作记忆",W10:"工作负荷与多资源"};
const PROGRESS_KEY="humanfactors-study-progress-v1";
function readSavedProgress(){
 try{
  const value=JSON.parse(localStorage.getItem(PROGRESS_KEY)||"{}");
  return value&&typeof value==="object"?value:{};
 }catch{return {}}
}
const savedProgress=readSavedProgress();
const validLessonIds=new Set(lessons.map(l=>l.id));
let current=Number.isInteger(savedProgress.current)&&savedProgress.current>=0&&savedProgress.current<lessons.length?savedProgress.current:0;
let quote=null,selection=null,messages=[],session=newSession(),active=null;
const completed=new Set(Array.isArray(savedProgress.completed)?savedProgress.completed.filter(id=>validLessonIds.has(id)):[]);
const answers=new Map(Object.entries(savedProgress.answers||{}).filter(([id,value])=>{
 const item=lessons.find(l=>l.id===id);
 return !!item&&Number.isInteger(Number(value))&&Number(value)>=0&&Number(value)<item.choices.length;
}).map(([id,value])=>[id,Number(value)]));
function saveProgress(){
 try{
  localStorage.setItem(PROGRESS_KEY,JSON.stringify({
   current,completed:[...completed],answers:Object.fromEntries(answers),
   updatedAt:new Date().toISOString()
  }));
 }catch(error){console.warn("学习进度无法保存到当前浏览器。",error)}
}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const normalized=s=>String(s||"").toLowerCase().replace(/\s+/g,"");
const lesson=()=>lessons[current],source=l=>chunks[l.chunk];
function renderNav(){
 $("week-nav").innerHTML=weeks.map(w=>'<div class="week-group"><button type="button" data-week="'+w+'" aria-current="'+(lesson().week===w)+'"><span class="week-label">'+w+'</span><span class="week-topic">'+esc(labels[w])+'</span></button>'+(lesson().week===w?'<div class="lesson-nav">'+lessons.map((l,i)=>({l,i})).filter(x=>x.l.week===w).map(({l,i})=>'<button type="button" data-lesson="'+i+'" aria-current="'+(i===current)+'">'+esc(l.title)+(completed.has(l.id)?'<span class="check">✓</span>':'')+'</button>').join("")+'</div>':'')+'</div>').join("");
 const answered=lessons.filter(l=>answers.has(l.id));
 const correct=answered.filter(l=>answers.get(l.id)===l.answer).length;
 const wrong=lessons.map((l,i)=>({l,i})).filter(({l})=>answers.has(l.id)&&answers.get(l.id)!==l.answer);
 $("course-progress").innerHTML=
  '<div class="progress-heading"><strong>学习进度</strong><span>'+completed.size+' / '+lessons.length+'</span></div>'+
  '<div class="progress-track"><span style="width:'+100*completed.size/Math.max(1,lessons.length)+'%"></span></div>'+
  '<div class="progress-meta">小测 '+correct+' / '+answered.length+' 正确 · '+wrong.length+' 道待复习</div>'+
  '<div class="progress-actions"><button type="button" id="review-wrong" '+(wrong.length?'':'disabled')+'>复习错题</button><button type="button" id="reset-progress">重置记录</button></div>'+
  '<div class="wrong-review" id="wrong-review" hidden>'+wrong.map(({l,i})=>'<button type="button" data-review-index="'+i+'">'+esc(l.week+' · '+l.title)+'</button>').join('')+'</div>'+
  '<div class="progress-local-note">记录保存在当前浏览器</div>';
}
function drawQuiz(){
 const l=lesson(),a=answers.get(l.id);
 $("quiz-options").innerHTML=l.choices.map((x,i)=>'<button type="button" class="quiz-choice '+(a===i?(i===l.answer?'correct':'incorrect'):'')+'" data-answer="'+i+'" aria-pressed="'+(a===i)+'"><span>'+String.fromCharCode(65+i)+'.</span>'+esc(x)+'</button>').join("");
 $("quiz-feedback").textContent=a===undefined?'':(a===l.answer?'回答正确。':'这次没有选对。正确答案是：'+l.choices[l.answer]+'。 ')+l.feedback;
}
function render(){
 const l=lesson();if(!l){$("articles").textContent="课程资料暂不可用。";return}
 const c=source(l),q=normalized($("search").value);renderNav();selection=null;$("selection-bar").hidden=true;
 if(q){const hits=lessons.map((l,i)=>({l,i})).filter(({l})=>normalized([l.week,l.title,l.explain,l.example,source(l).title,...source(l).keywords].join(" ")).includes(q));$("reader-title").textContent="搜索结果";$("reader-description").textContent=hits.length+" 个相关知识点";$("step-progress").innerHTML="";$("articles").innerHTML=hits.length?hits.map(({l,i})=>'<button type="button" class="search-result" data-go="'+i+'"><strong>'+esc(l.week+' · '+l.title)+'</strong><span>'+esc(l.explain.slice(0,90))+'…</span></button>').join(""):'<p>没有匹配的内容，请尝试其他关键词。</p>';return}
 const group=lessons.map((l,i)=>({l,i})).filter(x=>x.l.week===l.week),pos=group.findIndex(x=>x.i===current);
 $("reader-title").textContent=l.week+" · "+labels[l.week];$("reader-description").textContent="第 "+(pos+1)+" / "+group.length+" 节";
 $("step-progress").innerHTML=group.map(({l:step,i})=>'<button type="button" data-go="'+i+'" class="'+(completed.has(step.id)?"done":"")+'" aria-current="'+(i===current)+'" aria-label="'+esc(step.title)+'"></button>').join("");
 const actions=[["example","再举个例子"],["simple","讲得更简单"],["detail","深入解释"],["quote","引用提问"]];
 $("articles").innerHTML='<div class="lesson-flow"><article class="tutor-turn"><div class="tutor-icon" aria-hidden="true">H·</div><div class="tutor-name">HumanFactors Tutor</div><div class="lesson-body"><h2>'+esc(l.title)+'</h2><div data-content="'+current+'"><p>'+esc(l.explain)+'</p><div class="example"><strong>试着想一想</strong><p>'+esc(l.example)+'</p></div></div><details class="lesson-source"><summary>课件出处</summary><p>'+esc(c.file+'，'+l.pages)+'。讲解为课程知识摘要的教学改写，案例及练习为教学补充。</p><div data-content="'+current+'"><p>'+esc(c.content)+'</p></div></details></div><div class="lesson-actions">'+actions.map(([v,n])=>'<button type="button" data-action="'+v+'">'+n+'</button>').join("")+'</div></article>'+(l.visual?'<div class="tutor-turn"><div class="demo" id="visual-demo"></div></div>':'')+'<article class="tutor-turn quiz"><div class="lesson-body"><h3>来试一道小题</h3><p>'+esc(l.question)+'</p><div class="quiz-options" id="quiz-options"></div><p id="quiz-feedback" class="quiz-feedback" role="status"></p></div></article><div class="lesson-controls"><button type="button" data-go="'+(current-1)+'" '+(current===0?'disabled':'')+'>上一节</button><button type="button" class="primary" data-next>'+ (current===lessons.length-1?'完成本节':'继续下一节')+' →</button></div></div>';
 if(l.visual&&window.mountStudyVisual)window.mountStudyVisual($("visual-demo"),l.visual);drawQuiz();
}
function go(i){if(i<0||i>=lessons.length)return;current=i;saveProgress();$("search").value="";clearQuote();render();document.querySelector(".reader").scrollTop=0}
$("week-nav").addEventListener("click",e=>{const b=e.target.closest("[data-lesson]");if(b){go(+b.dataset.lesson);return}const w=e.target.closest("[data-week]");if(w)go(lessons.findIndex(l=>l.week===w.dataset.week))});
$("course-progress").addEventListener("click",e=>{
 const review=e.target.closest("#review-wrong");
 if(review){const panel=$("wrong-review");panel.hidden=!panel.hidden;return}
 const item=e.target.closest("[data-review-index]");
 if(item){go(+item.dataset.reviewIndex);return}
 if(e.target.closest("#reset-progress")){
  if(!confirm("清除本设备保存的课程进度和小测记录？"))return;
  completed.clear();answers.clear();current=0;saveProgress();render();
 }
});
$("step-progress").addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)go(+b.dataset.go)});
$("search").addEventListener("input",render);
function captureSelection(){const s=window.getSelection();if(!s||s.isCollapsed||!s.anchorNode||!s.focusNode)return;const a=s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement,b=s.focusNode.nodeType===1?s.focusNode:s.focusNode.parentElement;const box=a?.closest("[data-content]");if(!box||box!==b?.closest("[data-content]"))return;const text=s.toString().trim();if(!text)return;selection={i:+box.dataset.content,text};$("selection-preview").textContent=text;$("selection-bar").hidden=false}
document.addEventListener("selectionchange",captureSelection);
function attach(i,text){const l=lessons[i];if(!l)return;quote={i,text:text||l.explain+"\n"+l.example};$("quote-title").textContent=l.week+" · "+l.title;$("quote-preview").textContent=quote.text;$("quote-box").hidden=false;$("selection-bar").hidden=true;selection=null;$("study-q").focus();if(window.innerWidth<=800)$("study-chat").scrollIntoView({block:"start",behavior:"smooth"})}
$("quote-selection").addEventListener("click",()=>{if(selection)attach(selection.i,selection.text)});
function clearQuote(){quote=null;$("quote-box").hidden=true;$("quote-title").textContent="";$("quote-preview").textContent=""}
$("clear-quote").addEventListener("click",clearQuote);
function show(kind,text,quoted){const el=document.createElement("div");el.className="study-message "+kind;if(quoted){const label=document.createElement("span");label.className="quoted";label.textContent=quoted;el.append(label)}const body=document.createElement("div");body.innerHTML=renderReply(text);el.append(body);$("study-log").querySelector(".study-empty")?.remove();$("study-log").append(el);$("study-log").scrollTop=$("study-log").scrollHeight;return {el,body}}
function busy(on){$("study-send").disabled=on;$("study-stop").disabled=!on;$("reset-study").disabled=on}
function addFollowups(target,ask){
 const wrap=document.createElement("div");
 wrap.className="study-followups";
 wrap.setAttribute("aria-label","继续学习");
 const prompts=[
  ["讲得更简单","请用更简单直观的语言重新解释刚才的回答，保留关键术语。"],
  ["举个工程案例","请给一个具体的工程心理学案例，并说明刚才的知识点如何应用。"],
  ["出一道小测","请围绕刚才的知识点出一道小题，先不要公布答案，等我作答后再讲解。"]
 ];
 prompts.forEach(([label,prompt])=>{
  const button=document.createElement("button");
  button.type="button";button.textContent=label;
  button.addEventListener("click",()=>ask(prompt));
  wrap.append(button);
 });
 target.append(wrap);
}
async function send(q){
 q=String(q||"").trim();if(!q||active)return;
 const attached=quote?{...quote}:null,idx=attached?attached.i:current,l=lessons[idx],c=source(l);
 const prompt="【当前学习知识点】"+l.week+"｜"+l.title+"\n课件来源："+c.file+"，"+l.pages+"\n教学摘要："+l.explain+"\n"+(attached?"【用户引用】\n"+attached.text+"\n":"")+"\n【用户问题】"+q+"\n请优先回答用户问题；仅在与当前知识点有关时使用该背景。教学补充与课件内容区分。";
 $("study-q").value="";clearQuote();show("user",q,attached?l.week+" · "+l.title+"："+attached.text:null);
 const pending=show("bot","正在思考…");messages.push({role:"user",content:prompt});const controller=new AbortController();active=controller;busy(true);
 try{const r=await askAgent(messages,{session,mode:"auto",signal:controller.signal});messages.push({role:"assistant",content:r.reply});pending.body.innerHTML=renderReply(r.reply);addFollowups(pending.el,send)}
 catch(e){messages.pop();pending.el.className="study-message err";pending.body.textContent=e.message+"。可以修改后重试。";if(!$("study-q").value){$("study-q").value=q;if(!quote)attach(idx,attached?attached.text:l.explain+"\n"+l.example)}}
 finally{active=null;busy(false);$("study-log").scrollTop=$("study-log").scrollHeight;$("study-q").focus()}
}
$("articles").addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g){go(+g.dataset.go);return}if(e.target.closest("[data-next]")){completed.add(lesson().id);saveProgress();if(current<lessons.length-1)go(current+1);else{renderNav();$("reader-description").textContent="已完成本节，可返回目录复习。"}return}const a=e.target.closest("[data-answer]");if(a){answers.set(lesson().id,+a.dataset.answer);saveProgress();renderNav();drawQuiz();return}const b=e.target.closest("[data-action]");if(!b||active)return;const action=b.dataset.action;if(action==="quote"){attach(current);return}const prompts={example:"请再举一个具体的工程或生活例子，帮助我理解这个知识点。",simple:"请用更直观、简单的语言再讲一遍这个知识点。",detail:"请深入解释这个知识点的原理、适用条件和常见误区。"};attach(current);send(prompts[action])});
$("study-form").addEventListener("submit",e=>{e.preventDefault();send($("study-q").value)});
$("study-q").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();$("study-form").requestSubmit()}});
$("study-stop").addEventListener("click",()=>active?.abort());
$("reset-study").addEventListener("click",()=>{if(active)return;if(messages.length&&!confirm("开始新对话？当前对话将清空。"))return;messages=[];session=newSession();clearQuote();$("study-q").value="";$("study-log").innerHTML='<div class="study-empty">随时问我当前知识点，也可以自由提问。</div>'});
render();
})();