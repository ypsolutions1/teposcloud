(function(){
var MENU={Food:[["Chicken wrap",6.5],["Burger",7.5],["Margherita pizza",9],["Fries",3]],Drinks:[["Coke",1.8],["Fanta",1.8],["Water",1.2],["Latte",2.9]],Other:[["Garlic bread",3.2],["Side salad",2.5],["Sauce pot",0.5],["Brownie",3.5]]};
var fmt=function(n){return "£"+n.toFixed(2)};
function price(n){for(var c in MENU)for(var i=0;i<MENU[c].length;i++)if(MENU[c][i][0]===n)return MENU[c][i][1];return 0}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

/* ---------- demo till ---------- */
function buildTill(el){
var st={cat:null,cart:{},msg:""},pre=el.getAttribute("data-cart");
if(pre)pre.split(",").forEach(function(p){var a=p.split(":");st.cart[a[0]]=+a[1]});
el._st=st;renderTill(el)}
function renderTill(el){
var st=el._st,count=0,total=0,lines="";
Object.keys(st.cart).forEach(function(n){var q=st.cart[n];if(q<1)return;count+=q;total+=q*price(n);lines+='<div class="l"><span>'+q+" x "+n+"</span><span>"+fmt(q*price(n))+"</span></div>"});
var tiles;
if(!st.cat){tiles='<button type="button" class="tl dk" disabled>Menus</button>'+Object.keys(MENU).map(function(c){return '<button type="button" class="tl" data-cat="'+c+'">'+c+"</button>"}).join("")}
else{tiles='<button type="button" class="tl dk" data-back="1">← Categories</button>'+MENU[st.cat].map(function(i){return '<button type="button" class="tl it" data-add="'+i[0]+'"><span>'+i[0]+"</span><b>"+fmt(i[1])+"</b></button>"}).join("")}
var cart=(lines||'<div class="empty">'+(st.msg?"":"Choose a category, then tap items to add them.")+"</div>")+(st.msg?'<div class="msg">'+st.msg+"</div>":"")+'<div class="l"><b>Total</b><b>'+fmt(total)+'</b></div><button type="button" class="pay" data-pay="1"'+(count?"":" disabled")+">Pay</button>";
el.innerHTML='<div class="bar"><span>'+el.getAttribute("data-till")+"</span><span>Cart "+count+"</span></div>"+(el.hasAttribute("data-sub")?'<div class="sub">Items · Item Search · Discounts · Print</div>':"")+'<div class="till"><div class="tiles">'+tiles+'</div><div class="cart">'+cart+"</div></div>"}

/* ---------- item options demo ---------- */
var STEPS=[{t:"Select a drink",req:1,one:1,o:[["Coke","+£0.80"],["Fanta","+£0.80"],["Sprite","+£0.80"],["Water","+£0.80"]]},{t:"Select sauces",o:[["BBQ sauce",""],["Ketchup",""],["Mayo",""]]},{t:"Select salad",o:[["Lettuce",""],["Cucumber",""],["Tomato",""]]}];
var SEQ=[["show"],["sel",0,"Coke"],["next"],["sel",1,"BBQ sauce"],["sel",1,"Mayo"],["next"],["sel",2,"Lettuce"],["sel",2,"Tomato"],["add"],["hold"],["reset"]];
function tick(el){
if(el._hold){if(Date.now()<el._hold)return;el._hold=0;el._k=0;el._m={i:0,sel:[[],[],[]],err:0,done:0};renderMod(el);return}
var m=el._m,a=SEQ[el._k%SEQ.length];el._k++;
if(a[0]==="sel"){m.i=a[1];m.err=0;if(a[1]===0)m.sel[0]=[a[2]];else if(m.sel[a[1]].indexOf(a[2])<0)m.sel[a[1]].push(a[2])}
else if(a[0]==="next"){m.i=Math.min(2,m.i+1)}
else if(a[0]==="add"){m.done=1}
else if(a[0]==="reset"){m.i=0;m.sel=[[],[],[]];m.done=0}
renderMod(el)}
function buildMod(el){el._m={i:0,sel:[[],[],[]],err:0,done:0};renderMod(el);
if(el.hasAttribute("data-auto")&&!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)){el._k=1;el._hold=0;if(!el._timer)el._timer=setInterval(function(){tick(el)},1400)}}
function renderMod(el){
var m=el._m,s=STEPS[m.i],h='<div class="mh">Chicken wrap meal <s>£9.00</s> £7.50</div>';
if(m.done){var parts=[].concat(m.sel[0],m.sel[1],m.sel[2]).join(", ");
el.innerHTML=h+'<div class="mr"><b>Added to order</b></div><div class="op"><span>1 x Chicken wrap meal</span></div><div class="op"><span>'+(parts||"No extras")+'</span></div><div class="bt"><button type="button" data-mrestart="1">Start again</button></div>';return}
h+='<div class="mt">'+STEPS.map(function(x,i){return '<span class="'+(i===m.i?"on":"")+'">'+x.t+"</span>"}).join("")+"</div>";
h+='<div class="mr"><b>'+s.t+"</b>"+(s.req?"<em>"+(m.err?"Please choose one":"Required")+"</em>":"")+"</div>";
h+=s.o.map(function(o){var on=m.sel[m.i].indexOf(o[0])>-1;return '<div class="op" role="button" tabindex="0" data-opt="'+o[0]+'"><span>'+o[0]+(o[1]?" · "+o[1]:"")+'</span><i class="'+(on?"on":"")+'"></i></div>'}).join("");
h+='<div class="bt"><button type="button" data-mprev="1"'+(m.i?"":" disabled")+'>Previous</button><button type="button" data-mnext="1">'+(m.i===2?"Add to order":"Next")+"</button></div>";
el.innerHTML=h}

/* ---------- self-completing kitchen display ---------- */
function kdsAuto(k){k._init=k.innerHTML;
setInterval(function(){
var d=k.querySelector(".tk.done");if(d){d.remove();return}
var p=k.querySelector(".tk");
if(p){var b=p.querySelector(".mk");p.classList.add("done");if(b){b.textContent="Completed";b.disabled=true}return}
if(!k.querySelector(".caught")){k.innerHTML='<div class="caught">All tickets complete</div>';return}
k.innerHTML=k._init},1500)}

/* ---------- init ---------- */
function initFlow(f){f._init=f.innerHTML;$$("[data-till]",f).forEach(buildTill)}
function seed(r,p,k){return 25+((r*37+p*53+k*29+17)%65)}
function setRange(adm,r){$$(".pn div",adm).forEach(function(d,p){$$("i",d).forEach(function(b,k){b.style.width=seed(r,p,k)+"%"})})}
function init(){
$$("[data-flow]").forEach(initFlow);
$$("[data-till]").forEach(function(t){if(!t._st)buildTill(t)});
$$("[data-mod]").forEach(buildMod);
if(!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))$$(".kds[data-kds-auto]").forEach(kdsAuto);
$$(".ft2 span,.shop .oh div,.adm .rng span,.phone .ph-r b,.phone .ph-f").forEach(function(e){e.setAttribute("role","button");e.setAttribute("tabindex","0")});
$$(".adm").forEach(function(a){$$(".rng span",a).forEach(function(s,i){if(s.classList.contains("on"))setRange(a,i)})});
setInterval(function(){$$(".tk:not(.done) h4 span:last-child").forEach(function(s){var p=s.textContent.split(":");if(p.length!==2)return;var t=(+p[0])*60+(+p[1])+1;s.textContent=Math.floor(t/60)+":"+("0"+t%60).slice(-2)})},1000)}

/* ---------- clicks ---------- */
document.addEventListener("click",function(e){
var t=e.target,b;
var till=t.closest("[data-till]");
if(till&&(b=t.closest("button"))&&!b.disabled){var st=till._st,focus=null;
if(b.hasAttribute("data-cat")){st.cat=b.getAttribute("data-cat");focus="[data-back]"}
else if(b.hasAttribute("data-back")){var c=st.cat;st.cat=null;focus='[data-cat="'+c+'"]'}
else if(b.hasAttribute("data-add")){var n=b.getAttribute("data-add");st.cart[n]=(st.cart[n]||0)+1;st.msg="";focus='[data-add="'+n+'"]'}
else if(b.hasAttribute("data-pay")){st.cart={};st.msg="Order sent to the kitchen";focus="[data-cat]"}
renderTill(till);var f=focus&&till.querySelector(focus);if(f)f.focus();return}
var mod=t.closest("[data-mod]");
if(mod){if(mod.hasAttribute("data-auto"))mod._hold=Date.now()+8000;var m=mod._m,o=t.closest("[data-opt]");
if(o){var v=o.getAttribute("data-opt"),arr=m.sel[m.i],ix=arr.indexOf(v);
if(STEPS[m.i].one)m.sel[m.i]=ix>-1?[]:[v];else if(ix>-1)arr.splice(ix,1);else arr.push(v);m.err=0;renderMod(mod);var f2=mod.querySelector('[data-opt="'+v+'"]');if(f2)f2.focus();return}
if(t.closest("[data-mprev]")){m.i=Math.max(0,m.i-1);renderMod(mod);return}
if(t.closest("[data-mnext]")){if(STEPS[m.i].req&&!m.sel[m.i].length){m.err=1}else if(m.i<2){m.i++;m.err=0}else m.done=1;renderMod(mod);return}
if(t.closest("[data-mrestart]")){buildMod(mod);return}}
if((b=t.closest(".mk"))){var tk=b.closest(".tk");if(tk.classList.contains("done"))return;
tk.classList.add("done");b.textContent="Completed";b.disabled=true;
var o2=tk.getAttribute("data-o"),fl=tk.closest("[data-flow]");
if(o2&&fl){var n2=fl.querySelector('.board .n[data-o="'+o2+'"]'),r=fl.querySelector(".board .r");if(n2&&r)r.appendChild(n2)}return}
if((b=t.closest(".ft2 span"))){var oc=b.closest(".oc"),first=b.parentNode.firstElementChild===b,h4=oc.querySelector("h4 span:last-child");
oc.classList.remove("done","cancel");oc.classList.add(first?"done":"cancel");h4.textContent=first?"Completed":"Cancelled";return}
if((b=t.closest(".shop .oh div"))){$$(".oh div",b.closest(".shop")).forEach(function(d){d.classList.toggle("sel",d===b)});return}
if((b=t.closest(".adm .rng span"))){var adm=b.closest(".adm"),sp=$$(".rng span",adm);sp.forEach(function(s){s.classList.toggle("on",s===b)});setRange(adm,sp.indexOf(b));return}
var ph=t.closest(".phone");
if(ph){var cnt=+(ph._n||0),ft=ph.querySelector(".ph-f");
if(t.closest(".ph-r b")){ph._n=++cnt;ft.textContent="View order ("+cnt+")";return}
if(t.closest(".ph-f")){if(cnt){ph._n=0;ft.textContent="Order sent to the kitchen"}return}}
var rs=t.closest("[data-reset]");
if(rs){var fw=rs.closest(".wrap").querySelector("[data-flow]");if(fw){fw.innerHTML=fw._init;$$("[data-till]",fw).forEach(buildTill)}}
});
document.addEventListener("keydown",function(e){
if((e.key==="Enter"||e.key===" ")&&e.target.getAttribute&&e.target.getAttribute("role")==="button"){e.preventDefault();e.target.click()}});
init();
})();
