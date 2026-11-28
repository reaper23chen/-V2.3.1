'use strict';
const $=id=>document.getElementById(id), KEY='lele-v231-state', PIN='lele-v231-pin';
const names={light:'客廳照明',ac:'冷氣',garage:'車庫門'}, scenes={home:'回家',away:'離家',sleep:'睡眠'};
const fresh=()=>({devices:{light:false,ac:false,garage:false},temp:26,schedules:[],logs:[]});
function valid(x){if(!x||!x.devices||!Object.keys(names).every(k=>typeof x.devices[k]==='boolean')||!Number.isInteger(x.temp)||x.temp<16||x.temp>30||!Array.isArray(x.schedules)||x.schedules.length>100||!Array.isArray(x.logs))throw Error('格式不符');return {devices:Object.fromEntries(Object.keys(names).map(k=>[k,x.devices[k]])),temp:x.temp,schedules:x.schedules.map(s=>{if(!s||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)||!Object.hasOwn(scenes,s.scene))throw Error('排程格式錯誤');return {time:s.time,scene:s.scene,last:typeof s.last==='string'?s.last:''}}),logs:x.logs.filter(v=>typeof v==='string').slice(0,100).map(v=>v.slice(0,300))}}
let state=fresh();try{const raw=localStorage.getItem(KEY);if(raw)state=valid(JSON.parse(raw))}catch(e){alert('無法讀取本機資料，使用預設值。')}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){alert('本機儲存失敗，請匯出備份。')}render()}
function log(s){state.logs.unshift(new Date().toLocaleString('zh-TW')+' · '+s);state.logs=state.logs.slice(0,100)}
function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function render(){ $('devices').replaceChildren();for(const k of Object.keys(names)){const r=el('div','');r.className='line';r.append(el('span',names[k]));const b=el('button',state.devices[k]?'開啟':'關閉');b.className=state.devices[k]?'on':'';b.onclick=()=>toggle(k);r.append(b);$('devices').append(r)}$('temp').textContent=state.temp+'°C';$('logs').replaceChildren(...state.logs.slice(0,20).map(v=>el('li',v)));$('schedules').replaceChildren();state.schedules.forEach((s,i)=>{const r=el('div','');r.className='line';r.append(el('span',s.time+' · '+scenes[s.scene]));const b=el('button','刪除');b.onclick=()=>{state.schedules.splice(i,1);save()};r.append(b);$('schedules').append(r)});}
function toggle(k,value=!state.devices[k]){if(k==='garage'&&!confirm('確認模擬'+(value?'開啟':'關閉')+'車庫門？'))return false;state.devices[k]=value;log(names[k]+(value?' 開啟':' 關閉'));save();return true}
function scene(k){state.devices.light=k==='home';state.devices.ac=k!=='away';if(k==='sleep')state.temp=26;log('情境：'+scenes[k]);save()}
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>scene(b.dataset.scene));for(const [id,d] of [['minus',-1],['plus',1]])$(id).onclick=()=>{state.temp=Math.max(16,Math.min(30,state.temp+d));log('冷氣設定 '+state.temp+'°C');save()};
$('add').onclick=()=>{if(!$('time').value||state.schedules.length>=100)return;state.schedules.push({time:$('time').value,scene:$('scene').value,last:''});save()};
function tick(){if(!$('lock').hidden)return;const n=new Date(), t=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'), day=n.toDateString();for(const s of state.schedules){if(s.time===t&&s.last!==day){s.last=day;scene(s.scene)}}}setInterval(tick,5000);
$('clear').onclick=()=>{if(confirm('清除所有操作紀錄？')){state.logs=[];save()}};
$('export').onclick=()=>{const a=el('a','');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='lele-v231-backup.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
$('import').onclick=()=>$('file').click();$('file').onchange=async()=>{try{const f=$('file').files[0];if(!f)return;if(f.size>1000000)throw Error('檔案太大');const next=valid(JSON.parse(await f.text()));if(confirm('以備份取代目前 V2.3.1 資料？')){state=next;log('還原備份');save()}}catch(e){alert('還原失敗：'+e.message)}finally{$('file').value=''}};
const getPin=()=>localStorage.getItem(PIN);$('pin').onclick=()=>{const old=getPin();if(old&&prompt('輸入目前 PIN')!==old)return;const p=prompt('設定 4–8 位數 PIN；留空移除');if(p===null)return;if(p===''){localStorage.removeItem(PIN);return}if(!/^\d{4,8}$/.test(p)){alert('格式不符');return}localStorage.setItem(PIN,p);alert('已設定')};$('lockbtn').onclick=()=>{if(getPin())$('lock').hidden=false;else alert('請先設定 PIN')};$('unlock').onclick=()=>{if($('code').value===getPin()){$('lock').hidden=true;$('code').value='';tick()}else alert('PIN 不符')};if(getPin())$('lock').hidden=false;
const hint=t=>$('voiceStatus').textContent=t;
function parse(raw){
 const t=raw.normalize('NFKC').replace(/[\s，。！？、,.!?]/g,'').replace(/^(?:請|幫我|麻煩|可以|樂樂)+/,'').replace(/(?:一下|謝謝|好嗎|吧|喔|嗎)+$/,'').replace(/^(?:把|將)/,'').replace(/[开关灯气车库门启闭]/g,c=>({'开':'開','关':'關','灯':'燈','气':'氣','车':'車','库':'庫','门':'門','启':'啟','闭':'閉'})[c]).replace(/開登/g,'開燈').replace(/關登/g,'關燈').replace(/冷汽/g,'冷氣');
 const sc={回家:'home',回家模式:'home',離家:'away',離家模式:'away',睡眠:'sleep',睡覺:'sleep',晚安:'sleep',睡眠模式:'sleep'};
 if(Object.hasOwn(sc,t))return {scene:sc[t],t};
 const device='(客廳的燈|客廳燈|客廳照明|電燈|燈光|燈|冷氣機|冷氣|空調|車庫門|車庫的門)';
 const action='(打開|開啟|開|關閉|關掉|關起來|關上|關)';
 let m=t.match(new RegExp('^'+action+device+'$'));let d,v;
 if(m){v=m[1];d=m[2]}else{m=t.match(new RegExp('^'+device+action+'$'));if(!m)return null;d=m[1];v=m[2]}
 return {k:/車庫/.test(d)?'garage':/冷氣|空調/.test(d)?'ac':'light',value:!v.startsWith('關'),t};
}
function execute(raw){if(!$('lock').hidden)return;const c=parse(raw);if(!c){hint('未確認指令：'+raw+'。請重新說話或修改文字。');return}if(c.scene){scene(c.scene);hint('已執行：'+c.t);return}const ok=toggle(c.k,c.value);hint(ok?'已執行：'+names[c.k]+(c.value?' 開啟':' 關閉'):'已取消車庫門操作')}
$('execute').onclick=()=>{cancelVoice();execute($('command').value)};$('command').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();cancelVoice();execute($('command').value)}};
let recognition=null, cancelVoice=()=>{};
const fallback=t=>hint(t+'。可點「鍵盤聽寫」，再點 iPhone 鍵盤麥克風。');
$('dictate').onclick=()=>{cancelVoice();$('command').focus();hint('請點鍵盤麥克風，說完後按執行。')};
$('voice').onclick=()=>{
 if(recognition){try{recognition.stop();hint('正在取得結果…')}catch{cancelVoice()}return}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R){fallback('此瀏覽器不支援網頁語音');return}
 let r;try{r=new R()}catch{fallback('無法建立語音服務');return}
 recognition=r;r.lang='zh-TW';r.continuous=false;r.interimResults=true;r.maxAlternatives=3;
 let done=false,timer,hard,heard=false,audio=false,partial='';
 const active=()=>recognition===r&&!done;
 const finish=(message,abort=false)=>{if(!active())return;done=true;clearTimeout(timer);clearTimeout(hard);recognition=null;$('voice').textContent='開始語音';if(abort)try{r.abort()}catch{};if(message)fallback(message)};
 const wait=(ms,msg)=>{clearTimeout(timer);timer=setTimeout(()=>finish(msg,true),ms)};
 cancelVoice=()=>finish('已取消語音',true);
 $('command').value='';$('voice').textContent='停止並辨識';hint('正在啟動麥克風…');
 wait(5000,'語音服務啟動逾時');hard=setTimeout(()=>finish('辨識逾時，請改用鍵盤聽寫',true),18000);
 r.onstart=()=>{if(active()){hint('麥克風已啟動，等待音訊…');wait(7000,'未收到可辨識語音')}};
 r.onaudiostart=()=>{if(active()){audio=true;hint('已接收音訊，請說指令');wait(7000,'已收音但未辨識到語音')}};
 r.onspeechstart=()=>{if(active()){heard=true;hint('已偵測語音，辨識中…');wait(8000,'語音轉文字逾時')}};
 r.onspeechend=()=>{if(active()){hint('語音結束，正在取得文字…');wait(5000,'等待辨識結果逾時')}};
 r.onresult=e=>{if(!active())return;const results=Array.from(e.results);const text=results.map(x=>x[0]?.transcript||'').join('');partial=text;$('command').value=text;if(!results.every(x=>x.isFinal)){hint('即時辨識：'+text);wait(6000,'尚未取得最終結果，可檢查文字後按執行');return}finish(null);try{r.stop()}catch{};execute(text)};
 r.onerror=e=>{const errors={'not-allowed':'麥克風或語音權限未允許','service-not-allowed':'語音服務未允許','network':'語音服務網路錯誤','no-speech':'未辨識到語音','audio-capture':'無法取得麥克風','aborted':'語音已取消','language-not-supported':'語言不受支援'};finish(errors[e.error]||'語音錯誤：'+e.error,true)};
 r.onend=()=>finish(partial?'未取得最終結果，請檢查文字後按執行':heard?'已偵測聲音但沒有文字':audio?'已接收音訊但沒有語音結果':'未收到音訊');
 try{r.start()}catch(e){finish('語音無法啟動：'+e.name,true)}
};
window.addEventListener('pagehide',()=>cancelVoice());
function status(){ $('status').textContent=(navigator.onLine?'網路已連線':'離線模式')+' · '+(navigator.serviceWorker?.controller?'離線快取已啟用':'快取尚待確認') }window.addEventListener('online',status);window.addEventListener('offline',status);if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(status).catch(()=>{$('status').textContent='離線快取安裝失敗'}) ;navigator.serviceWorker.addEventListener('controllerchange',status)}render();status();tick();
