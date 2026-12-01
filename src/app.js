import{RESOURCES,LABELS,ICONS,COSTS,COLORS,makeGame,roll,countResources,canAfford,legalRoads,legalSettlements,legalCities,placeRoad,placeSettlement,placeCity,trade,tradeRatio,drawCard,legalInitialSettlements,placeInitialSettlement,legalInitialRoads,placeInitialRoad,pickAiInitialSettlement,aiPlan,applyAiAction,checkWinner,totalScore,bonusPoints,longestRoadLength,LONGEST_ROAD_MIN,LARGEST_ARMY_MIN,blocked,pendingDiscards,discardNeeded,discardCards,autoDiscard,legalRobberTiles,moveRobber,aiChooseRobber,playCard,finishOrder,aiTurn,LAYOUTS,demolishSettlement,demolishRoad,demolishCity,canTarget,turboRoll,reclaimTile,reclaimCost,reclaimCostRes,reclaimCandidates,deckCounts,buildDeckN,shuffleDeck,capWinner,rallyBundle,rallySurcharge,canExchange,doExchange,raidTargets,raidCandidates,canRaid,doRaid,canLease,doLease,rentFor,rentBase,leaseRenter,leaseWouldAccept,leaseReservation,leaseAcceptsOffer,eliminateLast,merchantActive,portBuildings,canMerchant,doMerchant,spawnMerchant,powerKind,canPower,doPower,powerCost,taxForPlayer,applyTax,taxSurrenderPiece,canLeaseOut,doLeaseOut,findRenter,portCountOf,PORT_KING_MIN,pieceCounts,PIECES,cardCostFor,canGamble,doGamble}from'./engine.js?v=5.80';

const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),NS='http://www.w3.org/2000/svg',svg=$('#island');
let VX=260,VY=245,VS=49;const sx=x=>VX+x*VS,sy=y=>VY+y*VS,sleep=ms=>new Promise(r=>setTimeout(r,ms));
let game=null,mode=null,scale=1,busy=false,setup=null,muted=false,prevArmy=null,prevRoad=null,prevLessor=null,prevPort=null,mapChoice='standard';
const trophy=id=>{const m=(game.players[id]&&game.players[id].ms)||{};return `${game.largestArmy===id?'<span class="trophy" title="最大軍閥 +2">🛡</span>':''}${game.longestRoad===id?'<span class="trophy" title="最長道路 +2">🏅</span>':''}${game.topLessor===id?'<span class="trophy" title="放租王 +2">🏠</span>':''}${game.portKing===id?'<span class="trophy" title="港口王 +2">👑</span>':''}${m.p5?'<span class="trophy" title="5港路 +1">🛣</span>':''}${m.p3?'<span class="trophy" title="3種資源港 +2">⚓</span>':''}${m.ind?'<span class="trophy" title="黃金工業 2城 +3">🏭</span>':''}`};

/* ============ 聯賽（F1 式賽季）============ */
/* 20 個固定、極明顯區別嘅車隊識別（顏色＋花紋）。20 隊一對一佔用（雙射）；對調只係交換，任何一個識別都唔會消失 */
const SKINS=[
 {c:'#e11d2a',s:'solid'},{c:'#1e88e5',s:'solid'},{c:'#2e9e5b',s:'solid'},{c:'#ffc107',s:'solid'},
 {c:'#8e44ad',s:'solid'},{c:'#00a3a3',s:'solid'},{c:'#e0559b',s:'solid'},{c:'#ef6c00',s:'solid'},
 {c:'#3d348b',s:'solid'},{c:'#8d6e63',s:'solid'},{c:'#546e7a',s:'solid'},{c:'#111111',s:'solid'},
 {c:'#c0ca33',s:'solid'},
 {c:'#b71c1c',s:'stripe',a:'#ffffff'},{c:'#283593',s:'stripe',a:'#ffd600'},{c:'#1b5e20',s:'checker',a:'#ffffff'},
 {c:'#5e35b1',s:'grad',a:'#ffca28'},{c:'#d84315',s:'checker',a:'#111111'},{c:'#26c6da',s:'stripe',a:'#002171'},
 {c:'#ff4081',s:'checker',a:'#111111'}];
const SKIN_NAME=['紅','天藍','綠','金黃','紫','青','粉紅','橙','靛藍','啡','石灰','黑','檸檬','紅白條','藍金條','綠白格','紫金漸','鏽黑格','松石條','桃紅格'];
function skinIdx(c,s,a){return SKINS.findIndex(k=>k.c===c&&(k.s||'solid')===(s||'solid')&&(k.a||null)===(a||null))}
function skinKey(c,s,a){return c+'|'+(s||'solid')+'|'+(a||'')}
const AI_NAMES=['Toyota','Mercedes','BMW','Volkswagen','Ford','Honda','Nissan','Hyundai','Audi','Porsche','Ferrari','Mazda','Subaru','Kia','Volvo','Peugeot','Renault','Chevrolet','Tesla'];
const AI_COLORS=SKINS.slice(1).map(s=>s.c);
// 各廠實力（1–5★），似 F1 車隊強弱梯度
const AI_STR=[5,5,4,4,3,4,4,3,4,5,5,3,3,3,4,3,4,3,5];  // 整體提升：冇 2 星弱隊，多咗 4-5 星強敵
// 資源型車隊：頂級隊開局多幾張對應資源（4★+1、5★+2）
const AI_AFFINITY=['grain','ore','wool','wood','brick','wood','grain','wool','ore','brick','ore','grain','wood','wool','brick','grain','wood','ore','ore'];
// 每隊固定策略性格：builder 建設／expander 開拓／trader 交易／raider 侵略／balanced 均衡
const AI_PERSONA=['raider','builder','expander','trader','balanced','builder','expander','trader','raider','builder','raider','trader','expander','balanced','builder','trader','expander','balanced','raider'];
const PERSONA_NAME={builder:'🏗建設型',expander:'🧭開拓型',trader:'💱交易型',raider:'⚔侵略型',balanced:'⚖均衡型'};
function kitTiming(pr){return pr==='raider'?{round:2,chance:.6}:(pr==='builder'||pr==='trader')?{round:6,chance:.3}:{round:3,chance:.42}}
// 車隊外觀樣式（純色/間條/漸變），令 20 隊就算色近都分得清
const AI_STYLE=SKINS.slice(1).map(s=>s.s);
function lum(hex){let h=hex.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return(.299*parseInt(h.slice(0,2),16)+.587*parseInt(h.slice(2,4),16)+.114*parseInt(h.slice(4,6),16))/255}
function hexShade(hex,pct){let h=hex.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');let r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);const t=pct<0?0:255,p=Math.abs(pct);r=Math.round((t-r)*p+r);g=Math.round((t-g)*p+g);b=Math.round((t-b)*p+b);return'#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('')}
// 每隊配色（間條/漸變唔再淨係配白，各具辨識度）
const AI_ALT=SKINS.slice(1).map(s=>s.a||null);
const COLOR_VER=4;   // 配色方案版本：改動呢個就會令現有聯賽自動重新套用新配色
function colDist(a,b){const p=h=>{h=(h||'#000').replace('#','');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};const[r1,g1,b1]=p(a),[r2,g2,b2]=p(b);return Math.hypot(r1-r2,g1-g2,b1-b2)}
const SPARE=SKINS.filter(s=>(s.s||'solid')==='solid').map(s=>s.c);
// 一場 4 隊避免撞色：太近就將該對手換成最唔撞嘅備用色（等於同人類對調，唔會撞）
function deClash(opt){const{colors,styles,alts}=opt;const used=[colors[0]];
  for(let k=1;k<colors.length;k++){const patterned=styles&&styles[k]&&styles[k]!=='solid';   // 有間條/格仔/漸變嘅隊本身已夠辨識，唔使逼走
    if(!patterned&&used.some(u=>colDist(u,colors[k])<95)){let best=colors[k],bd=-1;for(const s of SPARE){const d=Math.min(...used.map(u=>colDist(u,s)),...colors.slice(k+1).map(c=>colDist(c,s)));if(d>bd){bd=d;best=s}}colors[k]=best;if(styles)styles[k]='solid';if(alts)alts[k]=null}used.push(colors[k])}
  return opt}
function cssPaint(d){const a=d.alt||hexShade(d.color,.42);return d.style==='grad'?`linear-gradient(135deg,${d.color},${a})`:d.style==='stripe'?`repeating-linear-gradient(45deg,${d.color} 0 4px,${a} 4px 8px)`:d.style==='checker'?`repeating-conic-gradient(${d.color} 0% 25%,${a} 0% 50%) 50%/7px 7px`:d.color}
const RESICON={wood:'🌲',brick:'🧱',grain:'🌾',wool:'🐑',ore:'⛏️'};
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const RATKEY='frontier-ratings-v1',HISTKEY='frontier-history-v1';
/* === 平行宇宙存檔：人類車隊名字 = 宇宙 ID。每個名各自獨立聯賽／評級／歷史／拉力榜，換名＝換宇宙，互不覆蓋 === */
const UNI_ACTIVE='frontier-active';
let activeUni=(()=>{try{return localStorage.getItem(UNI_ACTIVE)||null}catch{return null}})();
function uniName(){return activeUni||'珊瑚拓荒團'}
function setActiveUni(n){activeUni=n;try{localStorage.setItem(UNI_ACTIVE,n)}catch{}}
function uniLKey(n){return 'frontier-league::'+(n||uniName())}
function uniRatKey(n){return 'frontier-ratings::'+(n||uniName())}
function uniHistKey(n){return 'frontier-history::'+(n||uniName())}
function uniRallyKey(n){return 'frontier-rally::'+(n||uniName())}
function escHtml(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function loadHistory(){try{return JSON.parse(localStorage.getItem(uniHistKey()))||[]}catch{return[]}}
function archiveSeason(){try{const h=loadHistory(),rk=standingsSorted(),P=league.playoff,n=h.length+1,dn=i=>league.drivers[i]?league.drivers[i].name:'?';
  const fin=(P&&P.finalResult||[]).slice(0,4).map(di=>dn(di));
  // 每站每隊得分留底（唔喺版面顯示，但有記錄可日後翻查）：驅動 id 轉名，令存檔自足
  const stations=(league.roundLog||[]).map(e=>({round:e.round,city:e.city,races:(e.races||[]).map(r=>({teams:(r.o||[]).map((di,idx)=>({name:dn(di),score:r.s?r.s[idx]:null})),rounds:r.rounds??null,capped:!!r.capped,fast:!!r.fast}))}));
  const champD=P&&P.champion!=null?league.drivers[P.champion]:null;
  h.push({n,year:2015+n,champ:champD?champD.name:rk[0].name,champColor:champD?champD.color:(rk[0]&&rk[0].color),champRounds:P?P.finalRounds:null,
    finalTop4:fin,stations,at:Date.now(),
    standings:rk.map(d=>({name:d.name,color:d.color,pts:d.pts,wins:d.wins,races:d.races,margin:d.margin}))});
  localStorage.setItem(uniHistKey(),JSON.stringify(h.slice(-20)))}catch{}}
function loadRatings(){try{return JSON.parse(localStorage.getItem(uniRatKey()))||{}}catch{return{}}}
function saveRatings(r){try{localStorage.setItem(uniRatKey(),JSON.stringify(r))}catch{}}
// 加權出場次序（排位賽）：實力越高越大機率先手揀位
function gridOrder(g){return g.players.map((p,i)=>({i,k:-Math.log(Math.random()+1e-9)/(p.strength||3)})).sort((a,b)=>a.k-b.k).map(x=>x.i)}
// 車隊資源型加成（只有 4★+ 先有）
function bonusFor(d){return d.strength>=4?{type:d.affinity,amount:d.strength>=5?2:1}:null}
// 連勝熱度：連續 2 場頭名 → 熱度 1，連續 3 場 → 熱度 2……（上限 3），未奪頭名即歸零
function heatOf(d){return Math.min(3,Math.max(0,((d&&d.winStreak)||0)-1))}
// 墊底補償：連續 2 場包尾 → 帶 1 分，連續 3 場 → 2 分……上限 4 分，一唔包尾即歸零
function compVP(d){return Math.min(4,Math.max(0,((d&&d.loseStreak)||0)-1))}
// 五星特權「帶 1 分開始」：人類睇今站有冇揀用（humanHeadStart）＋仲有 token；AI 睇今站係咪佢預定站
function headStartFor(i){const d=league&&league.drivers[i];if(!d||(d.strength||3)<5)return 0;
  if(i===0)return (humanHeadStart&&(d.headLeft||0)>0)?1:0;
  return (d.planHead&&d.planHead.includes(league.round))?1:0}
// 一場比賽嘅 makeGame 選項（名/色/實力/資源型加成/上場贏家扣資源/連勝熱度/墊底補償）
function raceOpts(ids,usePenalty){return{
  names:ids.map(i=>league.drivers[i].name),colors:ids.map(i=>league.drivers[i].color),
  strengths:ids.map(i=>league.drivers[i].strength),bonusRes:ids.map(i=>bonusFor(league.drivers[i])),
  styles:ids.map(i=>league.drivers[i].style||'solid'),alts:ids.map(i=>league.drivers[i].alt||null),
  personas:ids.map(i=>league.drivers[i].persona||'balanced'),
  heats:ids.map(i=>heatOf(league.drivers[i])),  // 連勝熱度：海盜/拆卸包更針對
  startVP:ids.map(i=>(usePenalty?compVP(league.drivers[i]):0)+(usePenalty?headStartFor(i):0)), // 墊底補償 + 五星「帶 1 分開始」特權（只常規賽）
  penalties:ids.map(i=>(usePenalty&&league.drivers[i].wonLast?1:0)+heatOf(league.drivers[i])+(usePenalty?(league.drivers[i].lightNext||0):0))}}  // 上場贏家扣 1；熱度多扣；資源/turbo 包輕代價扣
// 決定本站各隊用邊個技能包（人類睇 humanPack，電腦睇預先安排），同時扣起可用次數、安排下站代價、寫 log
function activatePacks(ids,ri,city){
  const modes=ids.map((di)=>{const d=league.drivers[di];
    if(di===0)return humanPack||null;                               // 人類由 UI 自選
    if(d.planKit===ri&&d.kit)return 'kit';
    if(d.planRes===ri&&d.resPack)return 'res';
    if(d.planTurbo===ri&&d.turboPack)return 'turbo';
    return null;});
  modes.forEach((m,k)=>{const di=ids[k],d=league.drivers[di];
    if(m==='kit'){d.kit=false;if(di!==0){d.desertNext=true;(league.kitLog=league.kitLog||[]).push({d:di,city,round:ri+1,ai:true,to:null})}} // 人類沙漠代價喺 playLeagueRace 處理
    else if(m==='res'){d.resPack=false;d.lightNext=2}               // 輕代價：下站起始資源 −2
    else if(m==='turbo'){d.turboPack=false;d.lightNext=2}});
  return modes;
}
// 將技能包效果寫入 game（資源包偏好資源、turbo 剩餘次數）
function applyGamePacks(g,ids,modes){
  g.packMode=modes.slice();
  g.resAff=ids.map((di,k)=>modes[k]==='res'?league.drivers[di].affinity:null);
  g.turboLeft=ids.map((_,k)=>modes[k]==='turbo'?5:0);
}
// 資源包：前 6 輪每輪派 1 張偏好資源（對所有啟用咗嘅隊）
function applyResPacks(g){if(!g.resAff||g.round>6)return;g.resAff.forEach((aff,k)=>{if(aff&&g.players[k])g.players[k].resources[aff]++})}
// 招牌島形：每個城市一個固定、企正、連通嘅獨特輪廓（六角磚砌唔到真實衛星地形，改為各具性格嘅剪影）
const rc=cs=>{const out=[],top=-Math.floor(cs.length/2);cs.forEach((c,i)=>{const r=top+i,q0=Math.round(-r/2-(c-1)/2);for(let k=0;k<c;k++)out.push([q0+k,r])});return out};
const rmTiles=(arr,drop)=>arr.filter(([q,r])=>!drop.some(([a,b])=>a===q&&b===r));
const SHAPES={
  hex:LAYOUTS.standard(), big:LAYOUTS.large(), cross:LAYOUTS.cross(),
  diamond:rc([1,3,5,3,1]), wide:rc([6,7,6]), delta:rc([1,2,3,4,5]),
  tall:rc([2,3,3,3,3,2]), atoll:rmTiles(LAYOUTS.large(),[[0,0]]),
  strait:rc([2,2,2,2,2,2,2]), twin:rc([3,4,2,4,3]), volcano:LAYOUTS.standard(), gold:LAYOUTS.standard(),
  mega:rc([6,7,8,7,6]),   // 大混戰超大島（34 格，容納 6-7 隊）
  superisle:rc([5,6,7,8,9,8,7,6,5])   // 超級拉力島（61 格，容納 10 隊）
};
const SHAPE_NAME={hex:'標準六島',big:'大島',cross:'十字島',diamond:'鑽石島',wide:'闊島',delta:'三角洲',tall:'長島',atoll:'環礁',strait:'海峽',twin:'雙子島',volcano:'🌋火山島',gold:'💰黃金島',mega:'⚔ 超大混戰島'};
// 特殊站（4 個特殊地圖，每季必出）
const SPECIAL_CITIES=[['Volcano Isle','volcano'],['El Dorado','gold'],['Gemini','twin'],['The Strait','strait']];
// [城市, 島形]；形狀部分帶地方神髓
const CITY_POOL=[['Monaco','diamond'],['Singapore','wide'],['Suzuka','cross'],['Monza','hex'],['Silverstone','big'],['Shanghai','delta'],['Melbourne','hex'],['Interlagos','big'],['Abu Dhabi','atoll'],['Montreal','tall'],['Las Vegas','big'],['Miami','atoll'],['Austin','hex'],['Bahrain','wide'],['Jeddah','delta'],['Imola','cross'],['Spa','tall'],['Budapest','delta'],['Zandvoort','tall'],['Mexico City','big']];
const SEASON_LEN=18;   // 每賽季站數（14 城市 + 4 特殊；實際以 league.cities.length 為準）
const WEATHER_META={clear:{name:'晴天',icon:'☀️'},rain:{name:'雨戰',icon:'🌧️'},drought:{name:'乾旱',icon:'🏜️'},wind:{name:'順風',icon:'💨'}};
// 區域天氣（拉力賽大陸分區）
const WZ_NAMES=['中部','外環一','外環二','外環三'],WZ_TAG=['中','①','②','③'],WZ_WEIGHTS=[['clear',5],['rain',3],['drought',2],['wind',2]];
function pickZoneWeather(){const tot=WZ_WEIGHTS.reduce((s,w)=>s+w[1],0);let r=Math.random()*tot;for(const[w,wt]of WZ_WEIGHTS){if((r-=wt)<0)return w}return'clear'}
function zoneOf(t){const dist=(Math.abs(t.q)+Math.abs(t.r)+Math.abs(t.q+t.r))/2;if(dist<=1)return 0;let a=Math.atan2(1.5*t.r,Math.sqrt(3)*(t.q+t.r/2));if(a<0)a+=Math.PI*2;return 1+Math.floor(a/(Math.PI*2/3))%3}
// 各站天氣偏向（權重）；未列出用預設
// 每站只得 2 種天氣（大部分）或 3 種（少數），絕不四種齊。權重只列可能出現嗰啲。
const WEATHER_BIAS={
  // 多雨
  Spa:{clear:3,rain:6},Singapore:{clear:3,rain:5},Suzuka:{clear:3,rain:4},Shanghai:{clear:3,rain:4},Interlagos:{clear:3,rain:5},
  // 乾旱
  Bahrain:{clear:4,drought:6},Jeddah:{clear:4,drought:5},'Abu Dhabi':{clear:4,drought:5},'Las Vegas':{clear:5,drought:4},
  'Mexico City':{clear:5,drought:3},Austin:{clear:5,drought:3},Budapest:{clear:5,drought:3},'Volcano Isle':{clear:3,drought:4},'El Dorado':{clear:4,drought:3},
  // 多風
  Zandvoort:{clear:3,wind:6},Monaco:{clear:5,wind:3},Gemini:{clear:4,wind:3},'The Strait':{clear:3,wind:5},
  // 一般多雨
  Monza:{clear:5,rain:2},Montreal:{clear:4,rain:3},Miami:{clear:4,rain:3},
  // 三種天氣（少數多變站）
  Silverstone:{clear:3,rain:3,wind:3},Melbourne:{clear:4,rain:3,wind:2},Imola:{clear:4,rain:3,wind:2},
  _final:{clear:4,rain:2,wind:2}
};
function pickWeather(city){const b=WEATHER_BIAS[city]||{clear:5,rain:3},keys=Object.keys(b),tot=keys.reduce((s,k)=>s+b[k],0);let r=Math.random()*tot;for(const k of keys){r-=b[k];if(r<0)return k}return 'clear'}
// 由 bias 抽一個同 cur 唔同嘅天氣（只會喺該站 2-3 種之內）
function pickWeatherDiff(bias,cur){const keys=Object.keys(bias).filter(k=>k!==cur&&bias[k]>0);const tot=keys.reduce((s,k)=>s+bias[k],0);if(tot<=0)return null;let r=Math.random()*tot;for(const k of keys){r-=bias[k];if(r<0)return k}return keys[keys.length-1]}
// 變化次數：平均約 1.5、封頂 4；兩種天氣站更少變，三種站多變少少
function weatherChangeCount(types){const r=Math.random();if(types>=3)return r<0.25?1:r<0.65?2:r<0.90?3:4;return r<0.22?0:r<0.65?1:r<0.90?2:3}
// 每站天氣計劃：只喺該站 2-3 種天氣之內變，整場平均約 1.5 次、最多 4 次
function buildWeatherPlan(city,startW,cap){
  const bias=WEATHER_BIAS[city]||{clear:5,rain:3},types=Object.values(bias).filter(w=>w>0).length;
  const n=weatherChangeCount(types);
  const start=3,end=Math.max(start+1,cap-2),plan=[];let cur=startW;
  const rounds=[];for(let i=0;i<n;i++)rounds.push(start+Math.floor(Math.random()*(end-start)));
  rounds.sort((a,b)=>a-b);
  for(const r of rounds){const w=pickWeatherDiff(bias,cur);if(w&&w!==cur){plan.push({round:r,w});cur=w}}
  return plan;
}
// 島嶼大小（≥22 格為 12 分島）
function islandBig(sk){return (SHAPES[sk]||[]).length>=22}
// 輪次上限唔再硬性固定：每站開季時喺一個範圍內隨機抽一個，畀啲彈性
function rollCap(sk,sprint,melee){const rnd=(lo,hi)=>lo+Math.floor(Math.random()*(hi-lo+1)),big=islandBig(sk);
  if(melee)return rnd(39,45);                 // 大混戰（超大島）
  if(sprint)return big?rnd(23,27):rnd(18,22); // sprint
  return big?rnd(35,41):rnd(26,32);           // 常規：12 分島 35-41、10 分島 26-32
}
function roundCapFor(sk,sprint){const big=islandBig(sk);return sprint?(big?25:20):(big?38:28)} // 後備固定值（舊存檔／試玩）
function isSprint(ri){return !!(league&&league.sprints&&league.sprints.indexOf(ri)>=0)}
function isMelee(ri){return !!(league&&league.melees&&league.melees.indexOf(ri)>=0)}  // 大混戰站（6-7 隊同場）
// 某站嘅輪次上限：用開季抽好、存落 league.caps 嘅值（冇就即時後備計算）
function stationCap(ri){if(league&&league.caps&&league.caps[ri])return league.caps[ri];return isMelee(ri)?MELEE_CAP:roundCapFor(league?league.cities[ri][1]:'hex',isSprint(ri))}
const MELEE_CAP=42;const MELEE_PTS=[5,3,2,1];   // 大混戰：前四名 5/3/2/1（上限改為 39-45 隨機）
const MELEE_DECK=1.4;   // 大混戰牌庫 +40%（對應更多隊）
const LAYOUT_NAME={standard:'標準六島',large:'大島',cross:'十字島',irregular:'不規則島'};
const PTS=[3,1];        // 冠軍 3 分、亞軍 1 分
// 冠軍季分：若靠圈數上限逼和奪冠（非達標封王）且得分 ≤5，只攞 2 分；否則攞 base（常規 3，大混戰 5）
function firstPlacePts(capped,winScore,base){return (capped&&winScore<=5)?2:(base||PTS[0])}
let pickedColor=SKINS[0].c,pickedStyle=SKINS[0].s,pickedAlt=SKINS[0].a||null,humanTier=3,league=null,leagueActive=false,raceDrivers=null,endHandled=false,playoffStage=null,kitArmed=false,forceDesert=false,aiKitDriver=null,aiKitSettleLeft=false,aiKitRoadLeft=false,aiKitLogEntry=null,humanKitEntry=null;
// 人類拆卸包電量：rs/rr=擲到7先用嘅村/路；as/ar/ac=隨時用嘅村/路/城
let kitH={rs:0,rr:0,as:0,ar:0,rc:0,ac:0};  // r=擲7先用 / a=隨時；s村 r路 c城
let kitHit={};                               // 本場對每個對手已拆：{owner:{s,c}}（同一對手 ≤2 村 或 ≤1 城）
let humanPack=null;   // 本站玩家揀咗邊個技能包：'kit'|'res'|'turbo'|null
let humanKitCity=false; // 拆卸包攻城模式（1 城 + 2 路）
let humanHeadStart=false; // 五星特權：本站揀咗「帶 1 分開始」
let demoAny=false;      // 當前拆卸係咪「隨時」模式（false = 擲到 7 嗰組）
function kitRollLeft(){return kitH.rs+kitH.rr+kitH.rc}
function kitAnyLeft(){return kitH.as+kitH.ar+kitH.ac}
function kitHasAny(){return kitRollLeft()+kitAnyLeft()>0}
function kitCanSettle(o){return((kitHit[o]&&kitHit[o].s)||0)<2}  // 同一對手最多拆 2 村
function kitCanCity(o){return((kitHit[o]&&kitHit[o].c)||0)<1}    // 同一對手最多拆 1 城
function kitMark(o,f){kitHit[o]=kitHit[o]||{s:0,c:0};kitHit[o][f]++}
// 填海（拆卸包嘅替代武器）
let landArmed=false,reclaimVid=null;
function onPort(g,vid){return g.ports&&g.ports.some(p=>p.a===vid||p.b===vid)}
function canReclaimVertex(vid){return game&&game.vertices[vid]&&game.vertices[vid].owner===0&&game.vertices[vid].level>=1&&onPort(game,vid)&&reclaimCandidates(game,vid).length>0}
function reclaimableVerts(){return game?game.vertices.filter(v=>canReclaimVertex(v.id)).map(v=>v.id):[]}
function landEligible(){return !!(league&&league.drivers[0].kit&&league.round>=12)} // 12 站後仍未用拆卸包
function shuffleArr(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function newLeague(name,color,style,alt){
  const rat=loadRatings();
  const hs=rat.__you??humanTier;
  const hi=skinIdx(color,style||'solid',alt||null);                    // 人類揀咗 catalog 邊個識別（-1=自訂）
  const drivers=[{name,color,style:style||'solid',alt:alt||null,strength:hs,persona:'balanced',affinity:'grain',wonLast:false,kit:true,resPack:hs>=4,turboPack:true,desertNext:false,lightNext:0,loseStreak:0,pts:0,wins:0,races:0,margin:0,fastest:null,headLeft:hs>=5?5:0}];
  for(let i=0;i<19;i++){let idx=i+1;if(hi>=0&&idx===hi)idx=0;const sk=SKINS[idx];const s=rat[AI_NAMES[i]]??AI_STR[i];   // 雙射：撞到人類識別嗰隊補去 slot 0（人類讓返出嚟），20 隊各佔一個識別
    drivers.push({name:AI_NAMES[i],color:sk.c,style:sk.s,alt:sk.a||null,strength:s,persona:AI_PERSONA[i],affinity:AI_AFFINITY[i],wonLast:false,kit:true,resPack:s>=4,turboPack:true,desertNext:false,lightNext:0,loseStreak:0,pts:0,wins:0,races:0,margin:0,fastest:null,headLeft:s>=5?5:0})}
  const cities=shuffleArr(shuffleArr(CITY_POOL.map(c=>c)).slice(0,14).concat(SPECIAL_CITIES.map(c=>c)));   // 14 城市 + 4 特殊 = 18 站
  const idxPool=shuffleArr(cities.map((_,i)=>i));
  const melees=idxPool.slice(0,3).sort((a,b)=>a-b);                               // 每季 3 站大混戰（6-7 隊同場）
  const nSprint=3+Math.floor(Math.random()*2);
  const sprints=idxPool.slice(3,3+nSprint).sort((a,b)=>a-b);                      // sprint 唔會同大混戰重疊
  const schedule=cities.map((_,ri)=>{const order=shuffleArr(drivers.map((_,i)=>i)),size=melees.indexOf(ri)>=0?7:4,groups=[];for(let i=0;i<order.length;i+=size)groups.push(order.slice(i,i+size));return groups}); // 大混戰每組 7（20→7/7/6），其餘每組 4
  const caps=cities.map((c,ri)=>rollCap(melees.indexOf(ri)>=0?'mega':c[1],sprints.indexOf(ri)>=0,melees.indexOf(ri)>=0)); // 每站隨機輪次上限
  planAiPacks(drivers,cities.length);                                            // 電腦預先安排邊站用資源/turbo 包
  return{drivers,cities,schedule,sprints,melees,caps,round:0,done:false,playoff:null,drifted:false,kitLog:[],roundLog:[]}
}
// 電腦隊預先安排各技能包用喺邊一站（一站一包：資源/turbo/拆卸 各揀唔同站）
// 填海傾向（體現個性）：建設型鍾意填海造地、破壞型鍾意拆人
const RECLAIM_PREF={builder:0.8,expander:0.7,trader:0.6,balanced:0.4,raider:0.05};
function pickHeadStations(nSt){return shuffleArr([...Array(nSt).keys()]).slice(0,5).sort((a,b)=>a-b)}  // 隨機揀 5 站帶 1 分開始
function planAiPacks(drivers,nSt){
  drivers.forEach((d,i)=>{
    d.planHead=((d.strength||3)>=5&&i!==0)?pickHeadStations(nSt):[];                   // 五星特權：AI 預定 5 站帶 1 分開始（人類由 UI 自選）
    if(i===0){d.planRes=-1;d.planTurbo=-1;d.planKit=-1;d.planLand=-1;return}          // 人類由 UI 自選
    const slots=shuffleArr([...Array(nSt).keys()]);
    d.planRes=d.resPack?slots.pop():-1;
    d.planTurbo=d.turboPack?slots.pop():-1;
    // 個性決定：填海派（第 13 站起造地、放棄拆卸） vs 拆卸派
    const reclaimer=nSt>12&&Math.random()<(RECLAIM_PREF[d.persona]??0.4);
    if(reclaimer){const late=shuffleArr([...Array(nSt-12).keys()].map(x=>x+12));d.planLand=late.pop();d.planKit=-1}  // 填海站（12 之後）
    else{d.planLand=-1;d.planKit=d.kit?slots.pop():-1}                   // 拆卸站
  });
}
// 賽季結束按名次升降星級（跨季制衡）：前三 −1★、尾三 +1★
function driftRatings(){
  if(league.drifted)return;league.drifted=true;
  const rank=standingsSorted(),rat=loadRatings(),n=rank.length;
  rank.forEach((d,idx)=>{let s=league.drivers[d.i].strength;if(idx<3)s=Math.max(1,s-1);else if(idx>=n-3)s=Math.min(5,s+1);rat[d.i===0?'__you':d.name]=s});
  saveRatings(rat);
}
const LKEY='frontier-league';   // 固定 key，以後升級唔再換，改用遷移補欄位
const LEGACY_LKEYS=['frontier-league-v6','frontier-league-v5','frontier-league-v4','frontier-league-v3','frontier-league-v2','frontier-league-v1'];
function saveLeague(){try{localStorage.setItem(uniLKey(),JSON.stringify(league))}catch{}}
// 一次性：將舊版單一存檔（同全域評級／歷史／拉力榜）搬入「以當時車隊名命名」嘅宇宙
function migrateToUniverses(){try{if(localStorage.getItem('frontier-uni-migrated'))return;
  let raw=localStorage.getItem(LKEY);if(!raw)for(const k of LEGACY_LKEYS){const r=localStorage.getItem(k);if(r){raw=r;break}}
  if(raw){let L=null;try{L=JSON.parse(raw)}catch{}
    const nm=(L&&L.drivers&&L.drivers[0]&&L.drivers[0].name)||'珊瑚拓荒團';
    if(!localStorage.getItem(uniLKey(nm)))localStorage.setItem(uniLKey(nm),raw);
    const rat=localStorage.getItem(RATKEY);if(rat&&!localStorage.getItem(uniRatKey(nm)))localStorage.setItem(uniRatKey(nm),rat);
    const h=localStorage.getItem(HISTKEY);if(h&&!localStorage.getItem(uniHistKey(nm)))localStorage.setItem(uniHistKey(nm),h);
    const ra=localStorage.getItem(RALLYKEY);if(ra&&!localStorage.getItem(uniRallyKey(nm)))localStorage.setItem(uniRallyKey(nm),ra);
    if(!localStorage.getItem(UNI_ACTIVE))setActiveUni(nm);}
  localStorage.setItem('frontier-uni-migrated','1');}catch{}}
// 列出所有已存在嘅宇宙（畀開場畫面揀續玩）
function listUniverses(){const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith('frontier-league::'))continue;const nm=k.slice(17);
  try{const L=JSON.parse(localStorage.getItem(k));if(!L||!L.drivers)continue;let hl=0;try{hl=(JSON.parse(localStorage.getItem(uniHistKey(nm)))||[]).length}catch{}
    out.push({name:nm,round:(L.round||0)+1,total:(L.cities||[]).length,season:2016+hl,done:!!L.done,champ:!!(L.playoff&&L.playoff.champion!=null)})}catch{}}}catch{}
  return out.sort((a,b)=>a.name===activeUni?-1:b.name===activeUni?1:0)}
/* 進行中對局存檔（中途離開可續玩）*/
const LIVEKEY='frontier-live';
// 超級拉力盃（聯賽季中盃賽：用聯賽車隊、成績唔計聯賽積分、頭4名准決賽+1）
let rallyActive=false,rallyDrivers=null,rallyExhibition=false;
const RALLYKEY='frontier-rally';
const RALLY_CFG={bundleEach:2,discGap:4,discMul:0.5,escA:0.3,escP:2,raidCost:{ore:2,grain:2,wool:1},raidUses:2,turbo:6,kit:2,land:3,leaseTurns:4,leaseUses:3,lessorMin:3,leaseMinMul:0.5,leaseDefMul:0.6,leaseMaxMul:0.83,reclaimBase:3,reclaimStep:3,landCost:{wood:3,brick:3,grain:3,ore:3},kitRevivalCost:4,gambleCost:20,gambleRound:80,gambleScore:12,gambleP0:0.38,gambleP2:0.05,hardBonus:4,powerStep:1,tax:{hiC:12,hiV:6,midC:7,midV:3,loC:0,loV:0,r1:3,r2:2,r3:1,road:4,settle:6,city:9}};
// 稅制可由遊戲內「⚙️ 稅制」面板調整，存落 localStorage；startRally 會合併覆蓋 RALLY_CFG.tax
const TAXKEY='frontier-taxcfg';
function loadTaxCfg(){try{return JSON.parse(localStorage.getItem(TAXKEY))||{}}catch{return{}}}
function saveTaxCfg(o){try{localStorage.setItem(TAXKEY,JSON.stringify(o))}catch{}}
function effectiveTax(){return{...RALLY_CFG.tax,...loadTaxCfg()}}
const TAX_FIELDS=[['hiC','5/6/8/9 島・每座城'],['hiV','5/6/8/9 島・每座村'],['midC','4/10 島・每座城'],['midV','4/10 島・每座村'],['r1','名次稅・第一名 +'],['r2','名次稅・第二名 +'],['r3','名次稅・第三名 +'],['road','抵銷・每條道路'],['settle','抵銷・每座村'],['city','抵銷・每座城']];
function renderTaxPanel(){const host=$('#taxBody');if(!host)return;const cur=effectiveTax();
  host.innerHTML=TAX_FIELDS.map(([k,lbl])=>`<label class="taxrow"><span>${lbl}</span><input type="number" min="0" max="99" data-k="${k}" value="${cur[k]}"></label>`).join('')+`<p class="taxnote">每 20 輪繳稅。第一次只收前 6 名，之後只收前 8 名，包尾兩名豁免。其餘島（2/3/11/12）免稅。資源唔夠最多上繳一半建築。改完撳儲存，下次開拉力賽即生效。</p>`;}
function saveTaxPanel(){const o={};$('#taxBody').querySelectorAll('input[data-k]').forEach(i=>{const v=parseInt(i.value,10);if(!isNaN(v)&&v>=0)o[i.dataset.k]=v});saveTaxCfg(o);toast('⚙️ 稅制已儲存，下次開拉力賽生效')}
const RALLY_PIECES={roads:26,settlements:8,cities:6};   // 村 8 城 6（建築極限 20 分，留空間畀卡/換分）
const RALLY_DECK=2.5;                                     // 10 隊牌庫加量
function saveLive(){try{localStorage.setItem(LIVEKEY,JSON.stringify({game,raceDrivers,rallyDrivers,rallyExhibition,leagueActive,rallyActive,playoffStage,kitArmed,kitH,kitHit,humanPack,raceSprint,raceMelee,landArmed,raceCity,raceStation,aiKitDriver,aiKitSettleLeft,aiKitRoadLeft}))}catch{}}
function clearLive(){try{localStorage.removeItem(LIVEKEY)}catch{}}
function restoreLive(){
  let raw;try{raw=localStorage.getItem(LIVEKEY)}catch{return false}
  if(!raw)return false;let d;try{d=JSON.parse(raw)}catch{return false}
  if(!d||!d.game||d.game.winner!==null||!Array.isArray(d.game.tiles))return false;
  game=d.game;raceDrivers=d.raceDrivers||null;rallyDrivers=d.rallyDrivers||null;rallyExhibition=!!d.rallyExhibition;leagueActive=!!d.leagueActive;rallyActive=!!d.rallyActive;playoffStage=d.playoffStage||null;
  kitArmed=!!d.kitArmed;kitH=d.kitH||{rs:0,rr:0,as:0,ar:0,rc:0,ac:0};kitHit=d.kitHit||{};humanPack=d.humanPack||null;raceSprint=!!d.raceSprint;raceMelee=!!d.raceMelee;landArmed=!!d.landArmed;if(d.raceCity)raceCity=d.raceCity;if(d.raceStation)raceStation=d.raceStation;aiKitDriver=(d.aiKitDriver===undefined?null:d.aiKitDriver);aiKitSettleLeft=!!d.aiKitSettleLeft;aiKitRoadLeft=!!d.aiKitRoadLeft;
  if(leagueActive||rallyActive){const L=loadLeague();if(L)league=L}
  busy=false;mode=null;setup=null;endHandled=false;
  $('#playerLabel').textContent=game.players[0].name;
  render();return true;
}
function loadLeague(name){
  let raw=null;try{raw=localStorage.getItem(uniLKey(name))}catch{}
  if(!raw)return null;
  try{return migrateLeague(JSON.parse(raw))}catch{return null}
}
// 補齊新版本先有嘅欄位，令舊存檔升級後照玩得（以後加欄位就喺呢度加預設）
function migrateLeague(L){
  if(!L||!L.drivers||!L.schedule||!L.cities)return null;
  L.playoff=L.playoff??null;L.drifted=L.drifted??false;L.round=L.round??0;L.done=L.done??false;L.kitLog=L.kitLog??[];L.roundLog=L.roundLog??[];
  if(!Array.isArray(L.sprints)){const ns=3+Math.floor(Math.random()*2);L.sprints=shuffleArr(L.cities.map((_,i)=>i)).slice(0,ns).sort((a,b)=>a-b)} // 舊存檔補 sprint 站
  if(!Array.isArray(L.melees))L.melees=[];   // 舊存檔：今季唔追加大混戰（避免中途改組別），下季新開先有
  if(!Array.isArray(L.caps))L.caps=L.cities.map((c,ri)=>rollCap((L.melees.indexOf(ri)>=0)?'mega':c[1],L.sprints.indexOf(ri)>=0,L.melees.indexOf(ri)>=0)); // 舊存檔：為每站補抽彈性輪次上限
  const oldMap={standard:'hex',large:'big',irregular:'hex'};
  L.cities.forEach(c=>{if(!SHAPES[c[1]])c[1]=oldMap[c[1]]||'hex'});
  L.drivers.forEach((d,i)=>{d.strength=d.strength??3;d.affinity=d.affinity??(i===0?'grain':(AI_AFFINITY[i-1]||'grain'));
    d.wonLast=d.wonLast??false;d.margin=d.margin??0;d.fastest=d.fastest===undefined?null:d.fastest;
    d.wins=d.wins??0;d.races=d.races??0;d.pts=d.pts??0;d.winStreak=d.winStreak??0;d.style=d.style??(i===0?'solid':AI_STYLE[i-1]||'solid');d.alt=d.alt??(i===0?null:AI_ALT[i-1]||null);d.kit=d.kit??true;d.desertNext=d.desertNext??false;d.persona=d.persona??(i===0?'balanced':AI_PERSONA[i-1]||'balanced');
    d.resPack=d.resPack??((d.strength??3)>=4);d.turboPack=d.turboPack??true;d.lightNext=d.lightNext??0;d.loseStreak=d.loseStreak??0;d.skipNext=d.skipNext??false;d.halfNext=d.halfNext??false;
    if(d.headLeft==null)d.headLeft=(d.strength??3)>=5?5:0;                                                   // 五星特權「帶 1 分開始」token（遷移）
    if(d.planHead==null)d.planHead=((d.strength??3)>=5&&i!==0)?pickHeadStations((league.cities&&league.cities.length)||18):[]});
  if(L.drivers.some(d=>d.planRes===undefined||d.planLand===undefined))planAiPacks(L.drivers,L.cities.length);  // 舊存檔補電腦技能包安排（含填海傾向）
  L.landLog=L.landLog??[];
  if(L.colorVer!==COLOR_VER){const me=L.drivers[0],hi=skinIdx(me.color,me.style,me.alt),ni={};AI_NAMES.forEach((n,i)=>ni[n]=i);   // 新識別方案：AI 按 catalog 雙射重新套（避開人類識別），人類自選不變
    L.drivers.forEach((d,i)=>{if(i===0)return;const nameIdx=ni[d.name];if(nameIdx==null)return;let idx=nameIdx+1;if(hi>=0&&idx===hi)idx=0;const sk=SKINS[idx];d.color=sk.c;d.style=sk.s;d.alt=sk.a||null});L.colorVer=COLOR_VER}
  return L;
}
function humanQuad(){return league.schedule[league.round].find(q=>q.includes(0))}
function standingsSorted(){return league.drivers.map((d,i)=>({...d,i})).sort((a,b)=>b.pts-a.pts||((a.fastest??999)-(b.fastest??999))||((b.margin||0)-(a.margin||0))||b.wins-a.wins||a.i-b.i)}
// 一場結果：名次、輪次、各名次總分（用嚟計得失分）
function gameResult(g,map){const ord=finishOrder(g);return{order:ord.map(map),rounds:g.round,scores:ord.map(b=>totalScore(g,b)),capped:!!g.cappedOut}}
function awardQuad(res,ptab){const{order,rounds,scores,capped}=res;const tab=ptab||PTS;
  order.forEach((di,pos)=>{const d=league.drivers[di];d.races++;const add=pos===0?firstPlacePts(capped,scores[0],tab[0]):(pos<tab.length?tab[pos]:0);d.pts+=add;
    d.margin=(d.margin||0)+(pos===0?scores[0]-scores[1]:scores[pos]-scores[pos-1])});   // 淨勝分：冠軍贏鄰位／其餘輸畀上一位（足球得失球式，可正可負，累計）
  const w=order[0],dw=league.drivers[w];dw.wins++;if(!capped)dw.fastest=dw.fastest==null?rounds:Math.min(dw.fastest,rounds)} // 只有真正達標封王先計入最速紀錄
/* 場地紀錄（跨賽季保存）：每個城市「最少輪次獲勝」嘅保持者 */
const RKEY='frontier-records-v1';
// 一次性新紀元重置（2016）：抹走舊賽制嘅聯賽歷史／拉力盃歷史／實力評級／場地紀錄／當前賽季，由 2016 年從頭開始
(function epoch2016(){try{if(localStorage.getItem('frontier-epoch')!=='2016'){
  [HISTKEY,RALLYKEY,RATKEY,RKEY,LKEY,LIVEKEY].forEach(k=>{try{localStorage.removeItem(k)}catch{}});
  localStorage.setItem('frontier-epoch','2016');
}}catch{}})();
function loadRecords(){try{return JSON.parse(localStorage.getItem(RKEY))||{}}catch{return{}}}
function saveRecords(){try{localStorage.setItem(RKEY,JSON.stringify(records))}catch{}}
let records=loadRecords();
// 一次性：將舊中文站名紀錄併入英文站名（保留較快嗰個）
const CN2EN={'摩納哥':'Monaco','新加坡':'Singapore','鈴鹿':'Suzuka','蒙薩':'Monza','銀石':'Silverstone','上海':'Shanghai','墨爾本':'Melbourne','聖保羅':'Interlagos','阿布達比':'Abu Dhabi','蒙特利爾':'Montreal','拉斯維加斯':'Las Vegas','邁阿密':'Miami','奧斯汀':'Austin','巴林':'Bahrain','吉達':'Jeddah','伊莫拉':'Imola','斯帕':'Spa','布達佩斯':'Budapest','贊德福特':'Zandvoort','墨西哥城':'Mexico City'};
(function mergeRecords(){let changed=false;for(const cn in CN2EN){if(records[cn]){const en=CN2EN[cn];if(!records[en]||records[cn].rounds<records[en].rounds)records[en]=records[cn];delete records[cn];changed=true}}if(changed)saveRecords()})();
// 注意：唔再載入時自動清理任何紀錄（保住玩家寶貴舊紀錄）。改為手動清理按鈕 cleanTimeoutRecords()，撳前會列明＋確認。
const CAP10=[88,89,30,31,28,29,24,25,20,21],CAP12=[99,100,40,41,38,39,30,31,25,26]; // 10/12 分島歷代圈數上限（含收尾 +1 值）
function timeoutRecordKeys(){const big=new Set();[...CITY_POOL,...SPECIAL_CITIES].forEach(([c,sk])=>{if(islandBig(sk))big.add(c)});
  return Object.keys(records).filter(c=>{const r=records[c];if(!r)return false;if(typeof r.score==='number')return false;return (big.has(c)?CAP12:CAP10).indexOf(r.rounds)>=0})}
function cleanTimeoutRecords(){
  const keys=timeoutRecordKeys();
  if(!keys.length){toast('冇發現逼和污染紀錄 👍');return}
  const list=keys.map(c=>`${c}（${records[c].rounds}輪）`).join('\n');
  if(!window.confirm(`以下 ${keys.length} 條舊紀錄嘅輪數啱好等於嗰站圈數上限，可能係逼和（非滿分）造成。\n確定清走？其餘紀錄會保留。\n\n${list}`))return;
  keys.forEach(c=>delete records[c]);saveRecords();renderRecords();toast(`已清走 ${keys.length} 條逼和紀錄`);
}
function resolveStation(){
  const ri=league.round,melee=isMelee(ri),shapeKey=melee?'mega':league.cities[ri][1],axial=SHAPES[shapeKey],city=league.cities[ri][0],gold=!melee&&shapeKey==='gold',sCap=stationCap(ri),PTAB=melee?MELEE_PTS:PTS,results=[];
  results.push(gameResult(game,bid=>raceDrivers[bid])); // 你嗰場
  for(const q of league.schedule[ri])if(!q.includes(0)){
    const opt=raceOpts(q,true);                              // 讀今站代價（上站種落）
    const half=q.map(di=>!!league.drivers[di].desertNext||!!league.drivers[di].halfNext); // 沙漠或填海資源減半
    q.forEach(di=>{league.drivers[di].lightNext=0;league.drivers[di].desertNext=false;league.drivers[di].halfNext=false}); // 消耗今站代價
    const modes=activatePacks(q,ri,city);                    // 今站用包 → 種下站代價
    if(melee)opt.deckMul=MELEE_DECK;                          // 大混戰牌庫 +40%
    results.push(simRace(q,axial,raceWeather,gold,sCap,opt,half,modes,ri));
  }
  for(const res of results)awardQuad(res,PTAB);                        // 名次分 + 得失分 + 最速紀錄
  // 只有真正達標封王（完成 10/12 滿分，非圈數上限逼和）先算「最速」同入場地紀錄
  const genuine=results.filter(r=>!r.capped);
  let minR=null,broke=false;
  if(genuine.length){
    minR=Math.min(...genuine.map(r=>r.rounds));                        // 本站最速封王輪次
    const fast=genuine.filter(r=>r.rounds===minR);
    for(const r of fast)league.drivers[r.order[0]].pts++;             // 最速封王 +1
    const champ=league.drivers[fast[0].order[0]],prev=records[city],winScore=fast[0].scores[0];
    if(!prev||minR<prev.rounds){records[city]={rounds:minR,name:champ.name,color:champ.color,score:winScore};saveRecords();broke=true}
  }
  league.drivers.forEach(d=>d.wonLast=false);                          // 上場贏家 → 下站扣一張資源
  for(const res of results)league.drivers[res.order[0]].wonLast=true;
  const stationWinners=new Set(results.map(r=>r.order[0]));            // 連勝熱度：本站頭名 +1，未奪頭名歸零
  league.drivers.forEach((d,i)=>{d.winStreak=stationWinners.has(i)?((d.winStreak||0)+1):0});
  const stationLast=new Set(results.map(r=>r.order[r.order.length-1])); // 墊底補償：本站包尾 +1，一唔包尾歸零
  league.drivers.forEach((d,i)=>{d.loseStreak=stationLast.has(i)?((d.loseStreak||0)+1):0});
  const roundEntry={round:ri+1,city,races:results.map(r=>({o:r.order.slice(),s:r.scores?r.scores.slice():null,rounds:r.rounds,capped:!!r.capped,fast:!r.capped&&minR!=null&&r.rounds===minR}))};
  (league.roundLog=league.roundLog||[]).push(roundEntry);
  const my=results[0],myFast=!my.capped&&minR!=null&&my.rounds===minR&&my.order[0]===0;
  return{city,minR,myFast,broke,recName:(records[city]&&records[city].name)||null}
}
function simRace(quad,axial,weather,gold,cap,opt,half,modes,ri){
  opt=opt||raceOpts(quad,true);half=half||quad.map(di=>!!league.drivers[di].desertNext);modes=modes||[null,null,null,null];if(ri==null)ri=league?league.round:-1;
  const g=makeGame(Math.random,{axial,...opt,halfStart:half,weather:weather||'clear',gold:!!gold,roundCap:cap});g.players.forEach((p,k)=>p.seasonPts=league.drivers[quad[k]].pts);
  applyGamePacks(g,quad,modes);
  for(const id of gridOrder(g)){const di=quad[id];let vid;
    if(half[id]){const legal=legalInitialSettlements(g);vid=legal.find(v=>g.tiles.some(t=>t.type==='desert'&&t.vertices.includes(v)))??legal[legal.length-1]}
    else vid=pickAiInitialSettlement(g,id);
    placeInitialSettlement(g,id,vid);const r=legalInitialRoads(g,id,vid);placeInitialRoad(g,id,r[Math.floor(Math.random()*r.length)])}
  g.phase='action';g.turn=0;let n=0;
  applyResPacks(g);                                   // 第 1 輪資源包
  while(g.winner===null&&n<600){
    for(let id=0;id<g.players.length&&g.winner===null;id++){aiTurn(g,id);
      if(g.winner===null&&g.round>10&&g.turboLeft&&g.turboLeft[id]>0){turboRoll(g,id,Math.random);g.turboLeft[id]--} // turbo：10 輪後額外收資源
      if(g.winner===null&&g.round>=3)aiTryReclaim(g,id,quad[id],ri)} // 填海派電腦喺計劃站造地（自我 gate，一次性）
    if(g.winner===null){g.round++;applyResPacks(g);if(g.round>(g.roundCap||30)){capWinner(g);break}}n++}
  return gameResult(g,bid=>quad[bid])
}

/* ============ 音效（用 Web Audio 即時合成，唔使外部檔案）============ */
let AC=null;
function initAudio(){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch{}unlockSpeech()}
function tone(freq,dur,type='sine',vol=.2,delay=0){if(muted||!AC)return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=freq;o.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.start(t);o.stop(t+dur+.02)}
function clack(vol=.28,delay=0){if(muted||!AC)return;const t=AC.currentTime+delay,len=.05,buf=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const src=AC.createBufferSource();src.buffer=buf;const g=AC.createGain(),f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=900;g.gain.value=vol;src.connect(f);f.connect(g);g.connect(AC.destination);src.start(t)}
function engineRev(){if(muted||!AC)return;const t=AC.currentTime,dur=.95;
  // 排氣噪音（exhaust rasp）：白噪音經帶通掃頻
  try{const nb=AC.createBuffer(1,Math.floor(AC.sampleRate*dur),AC.sampleRate),ch=nb.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
    const nz=AC.createBufferSource();nz.buffer=nb;const nf=AC.createBiquadFilter();nf.type='bandpass';nf.Q.value=5;
    nf.frequency.setValueAtTime(500,t);nf.frequency.exponentialRampToValueAtTime(3600,t+.55);nf.frequency.exponentialRampToValueAtTime(1900,t+dur);
    const ng=AC.createGain();ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.05,t+.08);ng.gain.exponentialRampToValueAtTime(.0001,t+dur);
    nz.connect(nf);nf.connect(ng);ng.connect(AC.destination);nz.start(t);nz.stop(t+dur)}catch{}
  // 引擎尖嘯：多諧波鋸齒 經共振帶通向上掃（似 V 引擎轉數飆升）
  const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.07);g.gain.exponentialRampToValueAtTime(.10,t+.55);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  const peak=AC.createBiquadFilter();peak.type='bandpass';peak.Q.value=3.2;peak.frequency.setValueAtTime(600,t);peak.frequency.exponentialRampToValueAtTime(4200,t+.55);peak.frequency.exponentialRampToValueAtTime(2600,t+dur);
  peak.connect(g);g.connect(AC.destination);const base=48,rise=7.2,down=4.2,oscs=[];
  [1,2,3,4,6,8].forEach((h,i)=>{const o=AC.createOscillator();o.type='sawtooth';const f0=base*h;
    o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*rise,t+.55);o.frequency.exponentialRampToValueAtTime(f0*down,t+dur);
    const og=AC.createGain();og.gain.value=.9/(i+1.6);o.connect(og);og.connect(peak);o.start(t);o.stop(t+dur);oscs.push(o)})}
const sfx={
  dice(){const a=document.getElementById('engineSfx');if(a&&!muted){try{a.currentTime=0;a.volume=.75;const pr=a.play();if(pr&&pr.catch)pr.catch(()=>engineRev());clearTimeout(a._t);a._t=setTimeout(()=>{try{a.pause()}catch{}},1500);return}catch{}}engineRev()},  // 真引擎聲（截 1.5 秒），失敗回退合成
  build(){tone(190,.16,'triangle',.32);tone(120,.22,'sine',.26,.05)},
  card(){tone(680,.11,'sine',.16);tone(920,.12,'sine',.14,.06)},
  coin(){tone(1046,.08,'square',.1);tone(1318,.1,'square',.09,.07)},
  win(){[523,659,784,1046].forEach((f,i)=>tone(f,.32,'triangle',.24,i*.13))}
};

/* ============ SVG 小工具 ============ */
function S(tag,attrs={},text=''){const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;return e}
function polygon(t){return t.vertices.map(id=>`${sx(game.vertices[id].x)},${sy(game.vertices[id].y)}`).join(' ')}

function buildPaints(){
  const defs=S('defs',{});
  game.players.forEach((p,id)=>{
    if(p.style==='grad'){const lg=S('linearGradient',{id:'paint'+id,x1:'0',y1:'0',x2:'1',y2:'1'});lg.append(S('stop',{offset:'0%','stop-color':p.color}));lg.append(S('stop',{offset:'100%','stop-color':p.alt||hexShade(p.color,.42)}));defs.append(lg)}
    else if(p.style==='stripe'){const pat=S('pattern',{id:'paint'+id,width:5,height:5,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});pat.append(S('rect',{width:5,height:5,fill:p.color}));pat.append(S('rect',{width:2.5,height:5,fill:p.alt||'#fff'}));defs.append(pat)}
    else if(p.style==='checker'){const pat=S('pattern',{id:'paint'+id,width:6,height:6,patternUnits:'userSpaceOnUse'});pat.append(S('rect',{width:6,height:6,fill:p.color}));pat.append(S('rect',{width:3,height:3,fill:p.alt||'#fff'}));pat.append(S('rect',{x:3,y:3,width:3,height:3,fill:p.alt||'#fff'}));defs.append(pat)}
  });
  return defs;
}
const paintFor=id=>{const p=game.players[id];return p.style==='grad'||p.style==='stripe'||p.style==='checker'?`url(#paint${id})`:p.color};
function roadArt(x1,y1,x2,y2,owner,f){
  const g=S('g',{class:'road','pointer-events':'none'}),w=9.5*f,cw=6.4*f;
  g.append(S('line',{x1,y1:y1+2.2*f,x2,y2:y2+2.2*f,stroke:'rgba(6,20,28,.32)','stroke-width':w,'stroke-linecap':'round'}));
  g.append(S('line',{x1,y1,x2,y2,stroke:'#0c2a38','stroke-width':w,'stroke-linecap':'round'}));
  g.append(S('line',{x1,y1,x2,y2,stroke:paintFor(owner),'stroke-width':cw,'stroke-linecap':'round'}));   // 間條／格仔車隊嘅道路都用返佢哋嘅圖案
  g.append(S('line',{x1,y1,x2,y2,stroke:'rgba(255,255,255,.32)','stroke-width':cw*.28,'stroke-linecap':'round'}));
  return g
}
function houseArt(owner,f){
  const g=S('g',{class:'piece','pointer-events':'none',transform:`scale(${f})`});
  g.append(S('ellipse',{cx:0,cy:8,rx:11,ry:3.6,fill:'rgba(6,20,28,.28)'}));
  g.append(S('path',{d:'M-8 7 V-2 L0 -11 L8 -2 V7 Z',fill:paintFor(owner),stroke:'#0c2a38','stroke-width':2.4,'stroke-linejoin':'round','paint-order':'stroke'}));
  g.append(S('path',{d:'M0 -11 L8 -2 V7 L0 7 Z',fill:'rgba(6,20,28,.22)'}));
  g.append(S('path',{d:'M-8 -2 L0 -11 L0 -6 L-8 0 Z',fill:'rgba(255,255,255,.30)'}));
  return g
}
function cityArt(owner,f){
  const g=S('g',{class:'piece','pointer-events':'none',transform:`scale(${f})`});
  g.append(S('ellipse',{cx:1,cy:9,rx:15,ry:4.2,fill:'rgba(6,20,28,.28)'}));
  g.append(S('path',{d:'M-12 8 V-1 L-5 -8 L2 -1 V-3 H11 V8 Z',fill:paintFor(owner),stroke:'#0c2a38','stroke-width':2.4,'stroke-linejoin':'round','paint-order':'stroke'}));
  g.append(S('path',{d:'M-5 -8 L2 -1 V8 L-5 8 Z',fill:'rgba(6,20,28,.20)'}));
  g.append(S('path',{d:'M2 -3 H11 V8 H2 Z',fill:'rgba(6,20,28,.13)'}));
  g.append(S('path',{d:'M-12 -1 L-5 -8 L-5 -3 L-12 3 Z',fill:'rgba(255,255,255,.28)'}));
  return g
}
function renderBoard(){
  svg.innerHTML='';svg.append(buildPaints());
  const xs=game.vertices.map(v=>v.x),ys=game.vertices.map(v=>v.y);
  const minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
  const W=560,H=520,pad=46;
  VS=Math.min((W-2*pad)/((maxx-minx)||1),(H-2*pad)/((maxy-miny)||1));
  VX=pad-minx*VS+((W-2*pad)-(maxx-minx)*VS)/2;
  VY=pad-miny*VS+((H-2*pad)-(maxy-miny)*VS)/2;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const f=Math.max(.6,Math.min(1.12,VS/49)),ccx=sx((minx+maxx)/2),ccy=sy((miny+maxy)/2);
  for(const t of game.tiles){
    const wz=(game.wzones&&t.zone!=null)?game.wzones[t.zone]:null;
    const g=S('g',{'data-tile':t.id,class:`tile ${t.type}${t.hub?' hub':''}${wz?' wx-'+wz:''}`});
    g.append(S('polygon',{points:polygon(t),class:'land'}));
    const cx=sx(Math.sqrt(3)*(t.q+t.r/2)),cy=sy(1.5*t.r);
    g.append(S('text',{x:cx,y:cy-6*f,class:'terrain','font-size':28*f},ICONS[t.type]||'🏝️'));
    if(t.id===game.robber)g.append(S('text',{x:cx,y:cy-6*f,class:'robber','font-size':26*f},'🏴‍☠️'));
    if(t.type!=='desert'){g.append(S('circle',{cx,cy:cy+14*f,r:14*f,class:`token n${t.num}`}));g.append(S('text',{x:cx,y:cy+19*f,class:`number n${t.num}`,'font-size':15*f},t.num))}
    g.onclick=()=>chooseTile(t.id);svg.append(g)
  }
  for(const p of game.ports){const e=game.edges[p.edge],a=game.vertices[e.a],b=game.vertices[e.b],mx=(sx(a.x)+sx(b.x))/2,my=(sy(a.y)+sy(b.y))/2,dx=mx-ccx,dy=my-ccy,len=Math.hypot(dx,dy)||1,x=mx+dx/len*24*f,y=my+dy/len*24*f,pg=S('g',{class:'port'});pg.append(S('circle',{cx:x,cy:y,r:17*f}));pg.append(S('text',{x,y:y+3*f,'font-size':15*f},p.kind==='any'?'⚓':ICONS[p.kind]));pg.append(S('text',{x,y:y+14*f,class:'ratio','font-size':9*f},p.ratio+':1'));svg.append(pg)}
  for(const e of game.edges){const a=game.vertices[e.a],b=game.vertices[e.b],x1=sx(a.x),y1=sy(a.y),x2=sx(b.x),y2=sy(b.y);
    const line=S('line',{x1,y1,x2,y2,class:'edge','data-edge':e.id,'stroke-width':10*f});line.onclick=()=>chooseEdge(e.id);svg.append(line);
    if(e.owner!==null)svg.append(roadArt(x1,y1,x2,y2,e.owner,f))}
  for(const v of game.vertices){const node=S('g',{class:'vertex','data-vertex':v.id,transform:`translate(${sx(v.x)} ${sy(v.y)})`});
    node.append(S('circle',{r:(v.owner!==null?13:10)*f,class:'hit'}));
    if(v.owner!==null)node.append(v.level===2?cityArt(v.owner,f):houseArt(v.owner,f));
    node.onclick=()=>chooseVertex(v.id);svg.append(node)}
  setHighlights()
}
function setHighlights(){
  svg.querySelectorAll('.legal').forEach(e=>e.classList.remove('legal'));
  if(mode==='robber')for(const id of legalRobberTiles(game))svg.querySelector(`[data-tile="${id}"]`)?.classList.add('legal-tile');
  else if(mode==='initSettle')for(const id of legalInitialSettlements(game))svg.querySelector(`[data-vertex="${id}"]`)?.classList.add('legal');
  else if(mode==='initRoad'&&setup)for(const id of legalInitialRoads(game,0,setup.vid))svg.querySelector(`[data-edge="${id}"]`)?.classList.add('legal');
  else if(mode==='road')for(const id of legalRoads(game,0))svg.querySelector(`[data-edge="${id}"]`)?.classList.add('legal');
  else if(mode==='settlement')for(const id of legalSettlements(game,0))svg.querySelector(`[data-vertex="${id}"]`)?.classList.add('legal');
  else if(mode==='city')for(const id of legalCities(game,0))svg.querySelector(`[data-vertex="${id}"]`)?.classList.add('legal')
  else if(mode==='demo'){const sLeft=demoAny?kitH.as:kitH.rs,rLeft=demoAny?kitH.ar:kitH.rr,cLeft=demoAny?kitH.ac:kitH.rc,prot=o=>rallyActive&&!canTarget(game,o,'demolish');
    if(sLeft>0)game.vertices.forEach(v=>{if(v.owner!=null&&v.owner!==0&&v.level===1&&!prot(v.owner)&&kitCanSettle(v.owner)&&game.vertices.filter(x=>x.owner===v.owner).length>1)svg.querySelector(`[data-vertex="${v.id}"]`)?.classList.add('legal')});
    if(cLeft>0)game.vertices.forEach(v=>{if(v.owner!=null&&v.owner!==0&&v.level===2&&!prot(v.owner)&&kitCanCity(v.owner)&&game.vertices.filter(x=>x.owner===v.owner).length>1)svg.querySelector(`[data-vertex="${v.id}"]`)?.classList.add('legal')});
    if(rLeft>0)game.edges.forEach(e=>{if(e.owner!=null&&e.owner!==0&&!prot(e.owner))svg.querySelector(`[data-edge="${e.id}"]`)?.classList.add('legal')})}
  else if(mode==='reclaim')for(const id of reclaimableVerts())svg.querySelector(`[data-vertex="${id}"]`)?.classList.add('legal')
  else if(mode==='lease')for(const id of leasableVerts())svg.querySelector(`[data-vertex="${id}"]`)?.classList.add('legal')
  else if(mode==='leaseout')for(const id of leaseOutVerts())svg.querySelector(`[data-vertex="${id}"]`)?.classList.add('legal')
  else if(mode==='taxpay'){const keep=game.vertices.filter(v=>v.owner===0&&v.level>=1).length>1;
    game.edges.forEach(e=>{if(e.owner===0)svg.querySelector(`[data-edge="${e.id}"]`)?.classList.add('legal')});
    if(keep)game.vertices.forEach(v=>{if(v.owner===0&&v.level>=1)svg.querySelector(`[data-vertex="${v.id}"]`)?.classList.add('legal')})}
}

/* ============ 棋盤點擊 ============ */
function chooseEdge(id){
  if(dragged)return;
  if(busy)return;
  if(mode==='taxpay'){const e=game.edges[id];if(!e||e.owner!==0){toast('🏛 撳你自己嘅航線上繳');return}
    const val=taxSurrenderPiece(game,0,{kind:'road',eid:id});if(val>0){sfx.build();flashEdge(id);taxOwe-=val;logSkill('🏛 你上繳咗一條航線抵稅（抵 '+val+' 份）');taxPayStep()}return}
  if(mode==='demo'){const rKey=demoAny?'ar':'rr';if(kitH[rKey]>0){const e=game.edges[id];if(e&&e.owner!=null&&e.owner!==0){if(!kitCanPay()){toast('💣 復蘇後拆卸要 '+kitDemoCost()+' 份資源，你唔夠');return}const o=demolishRoad(game,id);if(o!==false){kitPay();sfx.build();flashEdge(id);logSkill('💣 你拆咗 '+game.players[o].name+' 一條航線'+(kitDemoCost()?'（付 '+kitDemoCost()+' 資源）':''));commentary('demolish',{n:game.players[0].name,v:game.players[o].name},.7);if(humanKitEntry&&humanKitEntry.to==null&&raceDrivers)humanKitEntry.to=raceDrivers[o];kitH[rKey]--;rallyKitSpend();saveLeague();afterDemolish()}}}return}
  if(mode==='initRoad'){if(placeInitialRoad(game,0,id)){mode=null;render();flashEdge(id);sfx.build();setup.idx++;advanceSetup()}return}
  if(mode==='road'){const wasFree=game.freeRoads>0;if(placeRoad(game,0,id)){flashEdge(id);sfx.build();if(wasFree&&game.freeRoads>0){render();toast('免費築路：仲可以起多一條');return}mode=null;render()}}
}
function chooseTile(id){
  if(dragged)return;
  if(busy||mode!=='robber')return;
  const res=moveRobber(game,0,id);if(!res)return;
  mode=null;sfx.build();flashTile(id);render();
  if(res.steal){toast(`🏴‍☠️ 掠奪 ${game.players[res.steal.from].name} 一份${LABELS[res.steal.res]}`);commentary('steal',{n:game.players[0].name,v:game.players[res.steal.from].name},.8)}
  else toast('🏴‍☠️ 海盜就位，封鎖該島');
  if(kitArmed&&(kitH.rs>0||kitH.rr>0||kitH.rc>0))beginDemolish(false);   // 擲到 7：用「七組」拆卸
}
function demoPrompt(){const s=demoAny?kitH.as:kitH.rs,r=demoAny?kitH.ar:kitH.rr,c=demoAny?kitH.ac:kitH.rc,who=demoAny?'隨時組':'七組',parts=[];if(s>0)parts.push('村');if(c>0)parts.push('城(−2分)');if(r>0)parts.push('路');return`💣 拆卸包（${who}）：點擊拆 ${parts.join(' / ')||'已用完'}（同一對手最多 2 村或 1 城；或按跳過）。`}
function beginDemolish(anytime){demoAny=!!anytime;mode='demo';game.log=demoPrompt();render();toast('💣 拆卸包：揀一個目標')}
function afterDemolish(){const left=demoAny?(kitH.as+kitH.ar+kitH.ac):(kitH.rs+kitH.rr+kitH.rc);if(left>0){render()}else endDemolish()} // 同組仲有電就留喺拆卸模式
function endDemolish(){mode=null;if(!kitHasAny())kitArmed=false;render();commentData(0.6)}
function beginAnyDemolish(){if(busy||!kitArmed||kitAnyLeft()<=0||game.phase==='roll'||blocked(game)||(rallyActive&&game.round<=10)){if(rallyActive&&game.round<=10)toast('🔒 技能要 10 輪後先解鎖');return}beginDemolish(true)} // 隨時拆卸按鈕
let reclaimRes='wood',reclaimNum=8;
function beginReclaim(){if(busy||!landArmed||game.phase==='roll'||blocked(game)||(rallyActive&&game.round<=10)){if(rallyActive&&game.round<=10)toast('🔒 技能要 10 輪後先解鎖');return}const vs=reclaimableVerts();if(!vs.length){toast('🏝 你冇島邊港口村莊可以填海');return}if(vs.length===1){reclaimVid=vs[0];openReclaimChooser()}else{mode='reclaim';game.log='🏝 填海：點一個發光嘅港口村莊';render();toast('🏝 揀一個港口村莊')}}
function openReclaimChooser(){mode=null;reclaimRes='wood';reclaimNum=8;
  $('#reclaimRes').innerHTML=RESOURCES.map(r=>`<button type="button" data-r="${r}" class="${r===reclaimRes?'on':''}">${ICONS[r]} ${LABELS[r]}</button>`).join('');
  if(rallyActive){const c=reclaimCostRes(game),txt=RESOURCES.filter(r=>c[r]).map(r=>LABELS[r]+' '+c[r]).join('・');$('#reclaimNum').innerHTML=`<span class="rc-note">點數隨機抽（5／6／8／9）· 成本 ${txt} · 只加 1 村額度</span>`}
  else{$('#reclaimNum').innerHTML=[2,3,4,5,6,8,9,10,11,12].map(n=>`<button type="button" data-n="${n}" class="${n===reclaimNum?'on':''}">${n}</button>`).join('');
    $$('#reclaimNum button').forEach(b=>b.onclick=()=>{reclaimNum=+b.dataset.n;$$('#reclaimNum button').forEach(x=>x.classList.toggle('on',x===b))})}
  $$('#reclaimRes button').forEach(b=>b.onclick=()=>{reclaimRes=b.dataset.r;$$('#reclaimRes button').forEach(x=>x.classList.toggle('on',x===b))});
  $('#reclaimDialog').showModal();render();
}
function doReclaim(){if(reclaimVid==null){$('#reclaimDialog').close();return}
  if(rallyActive&&!canAfford(game.players[0],reclaimCostRes(game))){const c=reclaimCostRes(game);$('#reclaimDialog').close();toast('🏝 資源唔夠填海（要 '+RESOURCES.filter(r=>c[r]).map(r=>LABELS[r]+c[r]).join('・')+'）');return}
  const r=reclaimTile(game,reclaimVid,reclaimRes,reclaimNum);$('#reclaimDialog').close();if(r===false){toast('🏝 呢度填唔到海');return}
  const num=(typeof r==='object'?r.num:reclaimNum);
  if(rallyActive){game.landLeftHuman=(game.landLeftHuman||1)-1;if(game.landLeftHuman<=0)landArmed=false}else landArmed=false;
  reclaimVid=null;mode=null;sfx.build();if(league){league.landLog=league.landLog||[];league.landLog.push({d:0,round:league.round+1,res:reclaimRes,num})}logSkill('🏝 你填海造地：新增 '+LABELS[reclaimRes]+'（'+num+'）'+(rallyActive?('（成本 '+(r.cost||0)+' 份・仲剩 '+(game.landLeftHuman||0)+' 次）'):'')+(r&&r.portMoved?'　⚓ 原港口被新地覆蓋，已移到新島近海':''));saveLive();render()}
// 電腦填海：喺佢預先安排嘅站（第 13 站起、放棄拆卸嘅個性）造地
function aiTryReclaim(g,boardId,driverIdx,ri){
  const d=league&&league.drivers[driverIdx];
  if(!d||!d.kit||d.planLand!==ri)return false;
  let vid=null;for(const v of g.vertices){if(v.owner===boardId&&v.level>=1&&g.ports&&g.ports.some(p=>p.a===v.id||p.b===v.id)&&reclaimCandidates(g,v.id).length){vid=v.id;break}}
  if(vid==null)return false;
  const res=d.affinity||RESOURCES[Math.floor(Math.random()*RESOURCES.length)],num=[6,8][Math.floor(Math.random()*2)];
  if(reclaimTile(g,vid,res,num)===false)return false;
  d.kit=false;if(ri<league.cities.length-1)d.halfNext=true;            // 代價：下站資源減半
  league.landLog=league.landLog||[];league.landLog.push({d:driverIdx,round:ri+1,res,num,ai:true});
  return true;
}
function flashTile(id){const el=svg.querySelector(`[data-tile="${id}"]`);if(el){el.classList.add('just');setTimeout(()=>el.classList.remove('just'),800)}}
function beginRobber(msg){mode='robber';busy=false;game.log=msg||'揀一塊島放置海盜，封鎖佢生產。';$('#ticker').textContent=game.log;render();toast('🏴‍☠️ 揀一塊發光島嶼放海盜')}
function chooseVertex(id){
  if(dragged)return;
  if(busy)return;
  if(mode==='taxpay'){const v=game.vertices[id];if(!v||v.owner!==0||v.level<1){toast('🏛 撳你自己嘅村／城上繳');return}
    const wasCity=v.level===2,val=taxSurrenderPiece(game,0,{kind:wasCity?'city':'settle',vid:id});
    if(val>0){sfx.build();flashVertex(id);taxOwe-=val;logSkill('🏛 你上繳咗一座'+(wasCity?'港城':'村莊')+'抵稅（抵 '+val+' 份）');taxPayStep()}
    else toast('🏛 至少要保留一座建築');return}
  if(mode==='demo'){const v=game.vertices[id];if(!v||v.owner==null||v.owner===0)return;
    if(rallyActive&&(game.kitLeftHuman||0)<=0){toast('💣 拆卸已用晒（本局 2 次）');return}
    if((v.level===2||v.level===1)&&!kitCanPay()){toast('💣 復蘇後拆卸要 '+kitDemoCost()+' 份資源，你唔夠');return}
    const sKey=demoAny?'as':'rs',cKey=demoAny?'ac':'rc';
    if(v.level===2&&kitH[cKey]>0&&kitCanCity(v.owner)){const o=demolishCity(game,id);if(o!==false){kitPay();sfx.build();flashVertex(id);logSkill('💣 你拆咗 '+game.players[o].name+' 一座港城（−2 分）'+(kitDemoCost()?'（付 '+kitDemoCost()+' 資源）':''));commentary('demolish',{n:game.players[0].name,v:game.players[o].name},.95);if(humanKitEntry&&humanKitEntry.to==null&&raceDrivers)humanKitEntry.to=raceDrivers[o];kitH[cKey]--;kitMark(o,'c');rallyKitSpend();saveLeague();afterDemolish()}return}
    if(v.level===1&&kitH[sKey]>0&&kitCanSettle(v.owner)){const o=demolishSettlement(game,id);if(o!==false){kitPay();sfx.build();flashVertex(id);logSkill('💣 你拆咗 '+game.players[o].name+' 一座村莊'+(kitDemoCost()?'（付 '+kitDemoCost()+' 資源）':''));commentary('demolish',{n:game.players[0].name,v:game.players[o].name},.9);if(humanKitEntry&&humanKitEntry.to==null&&raceDrivers)humanKitEntry.to=raceDrivers[o];kitH[sKey]--;kitMark(o,'s');rallyKitSpend();saveLeague();afterDemolish()}return}
    return}
  if(mode==='leaseout'){const v=game.vertices[id];if(!v||v.owner!==0||v.level<1){toast('📤 揀你自己一座村/城');return}if(leaseRenter(game,v.id)!=null){toast('📤 呢座已經租緊');return}openLeaseOutOffer(id);return}
  if(mode==='lease'){const v=game.vertices[id];if(!v||v.owner==null||v.owner===0){toast('🤝 揀一個對手嘅村/城');return}
    if(leaseReservation(game,v.owner)==null){toast('🤝 '+game.players[v.owner].name+' 唔肯租（位置太前／快封王）');return}
    openLeaseOffer(id);return}
  if(mode==='reclaim'){if(!canReclaimVertex(id)){toast('🏝 揀一個發光嘅港口村莊');return}reclaimVid=id;openReclaimChooser();return}
  if(mode==='initSettle'){if(placeInitialSettlement(game,0,id)){setup.vid=id;mode='initRoad';render();flashVertex(id);sfx.build()}return}
  const ok=mode==='settlement'?placeSettlement(game,0,id):mode==='city'?placeCity(game,0,id):false;
  if(ok){mode=null;render();flashVertex(id);sfx.build()}
}

/* ============ 主畫面 ============ */
function modePrompt(){
  if(mode==='robber')return '揀一塊發光島嶼，放置海盜封鎖佢生產（並掠奪一份物資）。';
  if(mode==='taxpay')return '🏛 繳稅不足：撳你自己發光嘅航線（抵 '+(((game.rally&&game.rally.tax)||{}).road??4)+'）／村莊（抵 '+(((game.rally&&game.rally.tax)||{}).settle??6)+'）／港城（抵 '+(((game.rally&&game.rally.tax)||{}).city??9)+'）上繳，仲欠 '+taxOwe+' 份。至少保留一座建築，上繳到冇得再上繳餘數會豁免。';
  if(mode==='demo')return demoPrompt();
  if(mode==='reclaim')return '🏝 填海：點一個發光嘅港口村莊，喺佢旁邊海面造新地。';
  if(mode==='lease')return '🤝 租借：點一個對手嘅發光村/城，付一次性租金，租期內佢嘅產出歸你。';
  if(mode==='leaseout')return '📤 放租：點你自己發光嘅村/城，自己開價，睇邊個電腦肯租（產出歸租客、你暫時失分，但放租次數 +1）。';
  if(mode==='initSettle')return '開局：喺地圖揀一個發光交點，建立你嘅村莊。';
  if(mode==='initRoad')return '開局：再揀一條連住村莊嘅發光航線。';
  if(mode==='road'&&game.freeRoads>0)return `免費築路：喺發光航線起（仲有 ${game.freeRoads} 條）。`;
  const w=mode==='road'?'邊線':mode==='city'?'村莊':'交點';
  return `請喺地圖選擇發光嘅${w}；再按一次可取消。`
}
function render(){
  if(!game)return;checkWinner(game);if(rallyActive&&game.phase!=='setup')checkMilestones();const me=game.players[0];
  const action=game.phase==='action',blk=blocked(game),roadFree=game.freeRoads>0;
  // 獎盃易主提示
  if(prevArmy!==game.largestArmy){if(game.largestArmy!=null&&game.phase!=='setup'){toast(`${game.players[game.largestArmy].name} 奪得最大軍閥 🛡 +2`);commentary('army',{n:game.players[game.largestArmy].name})}prevArmy=game.largestArmy}
  if(prevLessor!==game.topLessor){if(game.topLessor!=null&&game.phase!=='setup')logSkill(`🏠 ${game.players[game.topLessor].name} 成為放租王（+2 分）`);prevLessor=game.topLessor}
  if(prevRoad!==game.longestRoad){if(game.longestRoad!=null&&game.phase!=='setup'){toast(`${game.players[game.longestRoad].name} 奪得最長道路 🏅 +2`);commentary('longroad',{n:game.players[game.longestRoad].name})}prevRoad=game.longestRoad}
  if(prevPort!==game.portKing){if(game.portKing!=null&&game.phase!=='setup'){toast(`${game.players[game.portKing].name} 成為港口王 👑 +2（擁 ${portCountOf(game,game.portKing)} 個港口）`);logSkill(`👑 ${game.players[game.portKing].name} 成為港口王（+2 分）`)}prevPort=game.portKing}
  if(commentaryOn&&game.phase!=='setup'&&game.winner===null){const ld=game.players.slice().sort((a,b)=>totalScore(game,b.id)-totalScore(game,a.id))[0];if(ld&&totalScore(game,ld.id)>0){if(prevLeader!=null&&prevLeader!==ld.id)commentary('lead',{n:ld.name});prevLeader=ld.id;if(!nearSaid&&totalScore(game,ld.id)>=(game.target||10)-1){nearSaid=true;commentary('nearwin',{n:ld.name},1,{priority:1})}const a2=game.players.slice().sort((x,y)=>totalScore(game,y.id)-totalScore(game,x.id));if(!closeSaid&&a2[1]&&totalScore(game,a2[0].id)>=3&&totalScore(game,a2[0].id)-totalScore(game,a2[1].id)<=1){closeSaid=true;commentary('close',{n:a2[0].name,n2:a2[1].name},.8)}}}
  $('#round').textContent=game.round;{const wfx=$('#weatherFx');if(wfx)wfx.className='fx-'+((rallyActive&&game.wzones)?'clear':(game.weather||'clear'))}{const cl=$('#cityLabel');if(cl)cl.textContent=''}
  {const vt=$('#venueTag');if(vt){const wstrip=(rallyActive&&game.wzones)?('<span class="vt-wz">'+game.wzones.map((w,i)=>WZ_TAG[i]+((WEATHER_META[w]||{}).icon||'')).join(' ')+'</span>'):'';vt.innerHTML=raceCity?('🏁 '+raceCity+' '+((rallyActive&&game.wzones)?'':((WEATHER_META[game.weather]||WEATHER_META[raceWeather]||{}).icon||''))+(raceStation?('<span class="vt-st">'+raceStation+'</span>'):'')+wstrip):''}}
  {const rl=$('#roundLeft');if(rl){const cap=game.roundCap||30,left=Math.max(0,cap-game.round+1);rl.textContent=' · 剩 '+left+' 輪'+(raceSprint?' ⚡':'')+(raceMelee?' ⚔':'');rl.className='rleft'+(raceSprint?' sprint':'')+(left<=5?' low':'')}}
  $('#score').textContent=totalScore(game,0);$('#cards').textContent=me.cards.length;
  $('#army').textContent=me.knights;$('#longest').textContent=longestRoadLength(game,0);
  {if(rallyActive){const others=game.players.filter(q=>!q.retired&&q.id!==0).map(q=>totalScore(game,q.id)),sec=others.length?Math.max(...others):0,need=(totalScore(game,0)-sec>=4)?game.target:game.target+((game.rally&&game.rally.hardBonus)||2);$('#target').textContent=need+(need===game.target?'✓':'')}else $('#target').textContent=game.target}$('#trophies').innerHTML=trophy(0);
  $('#handCount').textContent=me.cards.length;
  $('#ticker').textContent=mode?modePrompt():game.log;
  $('#dice').textContent=game.dice?game.dice.map(face).join(' '):'⚄ ⚂';
  $('#rivals').innerHTML=game.players.slice(1).map(p=>`<article class="rv${p.id}${game.turn===p.id&&busy?' active':''}"><span style="--pc:${p.color};background:${cssPaint(p)}">${p.name[0]}</span><div><b>${p.name} ${trophy(p.id)}</b><small>${(PERSONA_NAME[p.persona]||'').slice(0,3)} · ${totalScore(game,p.id)}分 · 🛣${longestRoadLength(game,p.id)} · ⚔${p.knights}</small></div></article>`).join('');
  {const lr=$('#liveRank');if(lr){const ord=game.players.map(p=>p.id).sort((a,b)=>((game.players[a].retired?1:0)-(game.players[b].retired?1:0))||totalScore(game,b)-totalScore(game,a)||countResources(game.players[b])-countResources(game.players[a]));lr.innerHTML='<b>即時排位</b>'+ord.map((id,i)=>{const rt=game.players[id].retired;return `<span class="lr-row${id===0?' me':''}${rt?' out':''}"><i>${rt?'⛔':i+1}</i><span class="dot" style="background:${cssPaint(game.players[id])}"></span><em>${game.players[id].name}</em><b>${rt?'OUT':totalScore(game,id)}</b></span>`}).join('')}}
  $('#resources').innerHTML=RESOURCES.map(r=>`<div data-res="${r}"><span>${ICONS[r]}</span><b>${me.resources[r]}</b><small>${LABELS[r]}</small></div>`).join('');
  // 只顯示當前階段主掣（慳位）
  const demo=mode==='demo';
  $('#kitSkip').hidden=!demo;
  $('#rollBtn').hidden=game.phase!=='roll'||demo;$('#endTurn').hidden=game.phase==='roll'||demo;
  $('#rollBtn').disabled=busy||game.phase!=='roll';
  $('#endTurn').disabled=busy||!action||blk;
  {const inplay=!!game&&!setup&&game.winner===null;$('#buildTab').hidden=!inplay;$('#skillTab').hidden=!inplay}
  $('#handBtn').disabled=busy||!me.cards.length;
  {const tb=$('#turboBtn'),tLeft=(game.turboLeft&&game.turboLeft[0])||0;if(tb){tb.hidden=demo||tLeft<=0;$('#turboCount').textContent=tLeft;tb.disabled=busy||!action||blk||game.round<=10}}
  {const db=$('#demoBtn'),aLeft=kitArmed?kitAnyLeft():0,lk=rallyActive&&game.round<=10;if(db){db.hidden=demo||aLeft<=0;$('#demoCount').textContent=aLeft;db.disabled=busy||!action||blk||lk}}
  {const rcb=$('#reclaimBtn'),lk=rallyActive&&game.round<=10;if(rcb){rcb.hidden=demo||mode==='reclaim'||!landArmed||reclaimableVerts().length===0;rcb.disabled=busy||!action||blk||lk}}
  {const xb=$('#exchangeBtn');if(xb){xb.hidden=!rallyActive||demo;if(rallyActive){const bd=rallyBundle(game,0)||{},ok=RESOURCES.filter(r=>me.resources[r]>=(bd[r]||0)).length,ea=bd.wood||2,sur=rallySurcharge(game,0);$('#exCost').textContent=ok+'/5'+(ea<2?'·半':'')+(sur>0?('+'+sur):'');xb.disabled=busy||!action||blk||!canExchange(game,0)}}}
  {const rdb=$('#raidBtn');if(rdb){const rl=(game.raidLeft&&game.raidLeft[0])||0;rdb.hidden=!rallyActive||demo||rl<=0;$('#raidCount').textContent=rl;rdb.disabled=busy||!action||blk||!canRaid(game,0)}}
  {const lb=$('#leaseBtn');if(lb){const ll=(game.players[0].leaseLeft)||0;lb.hidden=!rallyActive||demo||ll<=0;$('#leaseCount').textContent=ll;lb.disabled=busy||!action||blk;lb.classList.toggle('selected',mode==='lease')}}
  {const ob=$('#leaseOutBtn');if(ob){ob.hidden=!rallyActive||demo||game.round<=10||leaseOutVerts().length===0;ob.disabled=busy||!action||blk;ob.classList.toggle('selected',mode==='leaseout')}}
  {const stb=$('#statusBtn');if(stb)stb.hidden=!rallyActive}
  {const mb=$('#merchantBtn');if(mb){const show=rallyActive&&merchantActive(game)&&portBuildings(game,0)>=2&&!game.merchant.claimed.includes(0);mb.hidden=!show||demo;if(show){const nd=game.merchant.need;$('#merchantNeed').textContent=RESOURCES.filter(r=>nd[r]).map(r=>nd[r]+ICONS[r]).join('');mb.disabled=busy||!action||blk||!canMerchant(game,0)}}}
  {const pb=$('#powerBtn');if(pb){const k=rallyActive?powerKind(game,0):null;pb.hidden=!k||demo;if(k){$('#powerProg').textContent=(k==='gold'?(me.powerG||0):(me.powerR||0))+'/3'+(k==='gold'?'·金':'');pb.disabled=busy||!action||blk||!canPower(game,0)}}}
  {const gb=$('#gambleBtn');if(gb){const cfg=game.rally||{},unlock=rallyActive&&game.round>=(cfg.gambleRound||80)&&totalScore(game,0)>=(cfg.gambleScore||12);gb.hidden=!unlock||demo;if(unlock){$('#gambleInfo').textContent=(cfg.gambleCost||20)+'份→0/1/2分';gb.disabled=busy||!action||blk||!canGamble(game,0)}}}
  {const rb=$('#retireBtn');if(rb)rb.hidden=!((leagueActive||rallyActive)&&game.winner===null&&!setup)}  // 放棄本場（聯賽/季後賽/拉力賽進行中先顯示）
  {const pc=pieceCounts(game,0),cap=game.pieces||PIECES,rem={road:(cap.roads+(me.extraRoad||0))-pc.roads,settlement:(cap.settlements+(me.extraSettle||0))-pc.settlements,city:cap.cities-pc.cities},map={road:'#remRoad',settlement:'#remSettle',city:'#remCity'};
   for(const k in map){const el=$(map[k]);if(el){const n=Math.max(0,rem[k]);el.textContent='剩 '+n;el.classList.toggle('none',n<=0)}}}
  $$('[data-build]').forEach(b=>{const type=b.dataset.build,legal=type==='road'?legalRoads(game,0):type==='settlement'?legalSettlements(game,0):legalCities(game,0);const afford=(type==='road'&&roadFree)||canAfford(me,COSTS[type]);b.disabled=busy||!action||blk||!afford||!legal.length;b.classList.toggle('selected',mode===type)});
  const deckLeft=game.deck?game.deck.length:0,resv=(rallyActive&&game.deckReserve)?game.deckReserve.length:0,cardCost=cardCostFor(game,0),cardMul=(cardCost.grain||1);$('#cardBtn').disabled=busy||!action||blk||!canAfford(me,cardCost)||deckLeft===0;{const cb=$('#cardBtn small');if(cb)cb.textContent=(game.cardWave2?('要 '+cardMul+'糧'+cardMul+'羊'+cardMul+'礦'):'糧羊礦')+' · '+(deckLeft>0?('庫 '+deckLeft):'已空')+(resv?('（+'+resv+'待釋放）'):'')}
  $('#tradeBtn').disabled=busy||!action||blk||!RESOURCES.some(r=>me.resources[r]>=tradeRatio(me,r));
  if(blk)closeDrawers();
  renderBoard();showEnd();
  if(game.winner===null&&!busy&&!setup&&game.turn===0&&!mode&&(game.phase==='roll'||game.phase==='action'))saveLive();
}
function face(n){return['⚀','⚁','⚂','⚃','⚄','⚅'][n-1]}

/* ============ 骰仔動畫（有實體點數同碌動感）============ */
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function die(n,cls=''){return `<div class="die ${cls}">${Array.from({length:9},(_,i)=>`<i class="${PIPS[n].includes(i)?'on':''}"></i>`).join('')}</div>`}
async function animateDice(a,b){
  const roller=$('#diceRoller');roller.classList.add('show','rolling');sfx.dice();
  await new Promise(res=>{const start=performance.now(),dur=780;(function frame(t){if(t-start<dur){const r=()=>1+Math.floor(Math.random()*6);roller.innerHTML=die(r())+die(r());requestAnimationFrame(frame)}else{roller.classList.remove('rolling');roller.innerHTML=die(a,'land')+die(b,'land');res()}})(start)});
  await sleep(620);roller.classList.remove('show')
}

/* ============ 資源卡飛出 / 對手收成飄字 ============ */
async function animateProduction(){
  const prod=game.production||[];if(!prod.length)return;
  let flew=false,bonusType=null,pityType=null;
  for(const e of prod){if(e.pity){if(e.id===0)pityType=e.type;continue}if(e.id===0){for(let k=0;k<e.amount;k++){flyCard(e.tile,e.type,k*90,e.bonus);flew=true}if(e.bonus)bonusType=e.type}else floatGain(e.tile,e.type,e.amount,e.id,e.bonus)}
  if(flew)sfx.card();
  if(bonusType)toast(`⭐ 實力加成：額外 +1 ${LABELS[bonusType]}`);
  if(pityType)toast(`🎁 連續冇收成，補給 +1 ${LABELS[pityType]}`);
  await sleep(760)
}
function centerOf(tileId){const el=svg.querySelector(`[data-tile="${tileId}"]`);if(!el)return null;const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}}
function flyCard(tileId,type,delay=0,bonus=false){
  const from=centerOf(tileId),cell=$(`#resources [data-res="${type}"]`);if(!from||!cell)return;
  const to=cell.getBoundingClientRect(),tx=to.left+to.width/2,ty=to.top+to.height/2;
  const card=document.createElement('div');card.className='fly-card'+(bonus?' bonus':'');card.textContent=(bonus?'⭐':'')+ICONS[type];
  card.style.left=from.x+'px';card.style.top=from.y+'px';document.body.append(card);
  setTimeout(()=>{card.style.transform=`translate(${tx-from.x}px,${ty-from.y}px) scale(.4) rotate(9deg)`;card.style.opacity='.15'},20+delay);
  setTimeout(()=>{card.remove();cell.classList.add('bump');setTimeout(()=>cell.classList.remove('bump'),380)},680+delay)
}
function floatGain(tileId,type,amount,owner,bonus=false){
  const c=centerOf(tileId);if(!c)return;
  const g=document.createElement('div');g.className='gain'+(bonus?' bonus':'');g.style.color=game.players[owner].color;g.textContent=`${bonus?'⭐':''}${ICONS[type]}+${amount}`;
  g.style.left=c.x+'px';g.style.top=c.y+'px';document.body.append(g);setTimeout(()=>g.remove(),1100)
}
function flashVertex(vid){const el=svg.querySelector(`[data-vertex="${vid}"]`);if(el){el.classList.add('just');setTimeout(()=>el.classList.remove('just'),700)}}
function flashEdge(eid){const el=svg.querySelector(`[data-edge="${eid}"]`);if(el){el.classList.add('just');setTimeout(()=>el.classList.remove('just'),700)}}

/* ============ 開局選址流程 ============ */
async function beginSetup(){clearFeed();setup={idx:0,vid:null,order:gridOrder(game)};await advanceSetup()}
async function advanceSetup(){
  if(!setup)return;
  if(setup.idx>=setup.order.length){endSetup();return}
  const id=setup.order[setup.idx];game.turn=id;
  if(id===0){
    if(forceDesert){
      const legal=legalInitialSettlements(game);
      let vid=legal.find(v=>game.tiles.some(t=>t.type==='desert'&&t.vertices.includes(v)));
      if(vid==null)vid=legal[legal.length-1];
      placeInitialSettlement(game,0,vid);flashVertex(vid);sfx.build();
      const rs=legalInitialRoads(game,0,vid),eid=rs[Math.floor(Math.random()*rs.length)];placeInitialRoad(game,0,eid);flashEdge(eid);
      forceDesert=false;game.log='🏜️ 拆卸包代價：你被迫喺沙漠開局。';render();toast('🏜️ 沙漠開局（拆卸包代價）');await sleep(760);
      setup.idx++;advanceSetup();return;
    }
    mode='initSettle';game.log=`排位第 ${setup.idx+1} 位：輪到你揀選位置。`;render();return;
  }
  // 電腦自動選址，逐步顯示
  busy=true;mode=null;game.log=`${game.players[id].name} 正在選擇開局位置…`;render();await sleep(560);
  const drvIdx=raceDrivers?raceDrivers[id]:null,aiDesert=drvIdx!=null&&league&&league.drivers[drvIdx]&&league.drivers[drvIdx].desertNext;
  let vid;
  if(aiDesert){const legal=legalInitialSettlements(game);vid=legal.find(v=>game.tiles.some(t=>t.type==='desert'&&t.vertices.includes(v)))??legal[legal.length-1];league.drivers[drvIdx].desertNext=false}
  else vid=pickAiInitialSettlement(game,id);
  placeInitialSettlement(game,id,vid);render();flashVertex(vid);sfx.build();await sleep(560);
  const roads=legalInitialRoads(game,id,vid),eid=roads[Math.floor(Math.random()*roads.length)];placeInitialRoad(game,id,eid);render();flashEdge(eid);sfx.build();await sleep(520);
  setup.idx++;busy=false;advanceSetup()
}
function endSetup(){game.order=setup.order.slice();game.op=0;setup=null;mode=null;game.log='開局完成！按排位次序開始。';{const wm=WEATHER_META[raceWeather]||{};if(wm.name)toast(wm.icon+' 本站天氣：'+wm.name)}
  if(game.resAff)applyResPacks(game);                 // 第 1 輪資源包
  if(humanPack==='res')setTimeout(()=>logSkill('📦 你啟用資源包：前 6 輪每輪 +1 '+LABELS[league.drivers[0].affinity]),700);
  else if(humanPack==='turbo')setTimeout(()=>logSkill('⚡ 你啟用 Turbo 包：10 輪後有 5 次額外擲骰'),700);
  if(raceSprint){setTimeout(()=>{toast('⚡ SPRINT 站！今站只得 '+(game.roundCap||24)+' 輪，鬥快搶高分！');commentary('sprint',{n:(game.roundCap||24)},.95)},900)}
  commentary('start',{city:raceCity||'この島'},1,{interrupt:true});setTimeout(()=>commentWeather(),1500);setTimeout(()=>{if(!commentaryOn)return;if(league&&leagueActive){const rk=standingsSorted().findIndex(x=>x.i===0)+1;if(rk===1)return commentary('pressure',{n:league.drivers[0].name},.8);if(rk>=12)return commentary('comeback',{n:league.drivers[0].name},.8)}if(raceDrivers&&raceDrivers.length>1)commentForm(raceDrivers[1+Math.floor(Math.random()*(raceDrivers.length-1))],.6)},2800);schedule()}

/* ============ 玩家擲骰 ============ */
async function humanRoll(){
  if(busy||game.phase!=='roll')return;
  busy=true;mode=null;game.freeRoads=0;const n=roll(game);$('#ticker').textContent=game.log;
  await animateDice(game.dice[0],game.dice[1]);
  commentRoll(game.players[0].name,n);
  if(n===7){
    toast('🏴‍☠️ 海盜嚟襲！');
    for(const pid of pendingDiscards(game))if(pid!==0)autoDiscard(game,pid); // 對手自動棄牌
    render();
    if(discardNeeded(game,0)>0){busy=false;openDiscard();return} // 你自己揀要棄邊啲
    busy=false;beginRobber();return; // 之後你移動海盜
  }
  await animateProduction();
  if(game.winner===null&&game.round<=2&&game.earlyLeft&&game.earlyLeft[0]>0){const r=turboRoll(game,0,Math.random);game.earlyLeft[0]--;if(r.got.length){const sum={};r.got.forEach(x=>sum[x.type]=(sum[x.type]||0)+x.amount);toast('🎲 種子優勢：額外收 '+Object.entries(sum).map(([t,a])=>'+'+a+' '+LABELS[t]).join('、'))}} // 半決賽種子頭兩輪額外擲
  busy=false;render()
}
function humanTurbo(){
  if(busy||!game||game.phase!=='action'||blocked(game))return;
  if(!game.turboLeft||game.turboLeft[0]<=0){toast('⚡ Turbo 次數用晒');return}
  if(game.round<=10){toast('⚡ Turbo 要 10 輪後先用');return}
  const r=turboRoll(game,0,Math.random);game.turboLeft[0]--;
  if(r.got.length){const sum={};r.got.forEach(x=>sum[x.type]=(sum[x.type]||0)+x.amount);const txt=Object.entries(sum).map(([t,a])=>'+'+a+' '+LABELS[t]).join('、');sfx.coin();toast('⚡ Turbo 擲出 '+r.n+'：'+txt)}
  else{sfx.card();toast('⚡ Turbo 擲出 '+r.n+'：今鋪冇收成')}
  render();saveLive()
}

/* ============ 回合排程：跟排位次序輪流 ============ */
function describeAct(id,act){const n=game.players[id].name;return act.type==='city'?`${n} 將村莊升級成港城 🏛`:act.type==='settlement'?`${n} 建立新村莊 🏠`:act.type==='road'?`${n} 開拓新航線 🛣`:act.type==='card'?`${n} 抽取航海卡 🃏`:act.type==='trade'?`${n} 喺港口交換物資 ⚓`:`${n} 行動中…`}
function vValApp(vid){let s=0;for(const t of game.tiles)if(t.type!=='desert'&&t.vertices.includes(vid))s+=(t.num?6-Math.abs(7-t.num):0);return s}
async function playAiTurn(id){
  game.turn=id;game.phase='roll';game.freeRoads=0;game.log=`${game.players[id].name} 嘅回合，準備擲骰…`;render();await sleep(420);
  const n=roll(game);await animateDice(game.dice[0],game.dice[1]);
  commentRoll(game.players[id].name,n);
  if(n===7){toast('🏴‍☠️ 海盜嚟襲！');for(const pid of pendingDiscards(game))autoDiscard(game,pid);render();await sleep(360);const before=game.steal;await aiMoveRobber(id);if(game.steal)commentary('steal',{n:game.players[id].name,v:game.players[game.steal.from].name},.7);
    // 電腦用拆卸包（只喺佢預先安排嘅站；偏向拆領先者/人類）
    if(leagueActive&&!playoffStage&&game.packMode&&game.packMode[id]==='kit'&&(aiKitDriver===null||aiKitDriver===id)){
      const sc=b=>totalScore(game,b),rank=standingsSorted().map(d=>d.i),standOf=b=>rank.indexOf(raceDrivers?raceDrivers[b]:b);
      if(aiKitDriver===null){aiKitDriver=id;aiKitSettleLeft=true;aiKitRoadLeft=true;aiKitLogEntry=(league.kitLog||[]).slice().reverse().find(e=>e.ai&&raceDrivers&&e.d===raceDrivers[id]&&e.round===league.round+1)||null}
      if(aiKitDriver===id){let did=false;
        if(aiKitSettleLeft){let best=null,bk=-Infinity;game.vertices.forEach(v=>{if(v.owner!=null&&v.owner!==id&&v.level===1&&game.vertices.filter(x=>x.owner===v.owner).length>1){const k=sc(v.owner)*100-standOf(v.owner)*3+vValApp(v.id)+(game.players[v.owner].heat||0)*400;if(k>bk){bk=k;best=v.id}}});if(best!=null){const vo=game.vertices[best].owner;if(demolishSettlement(game,best)!==false){aiKitSettleLeft=false;did=true;flashVertex(best);if(aiKitLogEntry&&aiKitLogEntry.to==null&&raceDrivers)aiKitLogEntry.to=raceDrivers[vo];commentary('demolish',{n:game.players[id].name,v:game.players[vo].name},.9)}}}
        if(!did&&aiKitRoadLeft){let best=null,bk=-Infinity;for(const e of game.edges)if(e.owner!=null&&e.owner!==id){const k=sc(e.owner)*100-standOf(e.owner)*3+(game.players[e.owner].heat||0)*400;if(k>bk){bk=k;best=e.id}}if(best!=null){const ro=game.edges[best].owner;if(demolishRoad(game,best)!==false){aiKitRoadLeft=false;did=true;flashEdge(best);if(aiKitLogEntry&&aiKitLogEntry.to==null&&raceDrivers)aiKitLogEntry.to=raceDrivers[ro]}}}
        if(did){render();sfx.build();saveLeague();logSkill(`💣 ${game.players[id].name} 用拆卸包拆嘢！`);await sleep(760)}
      }
    }
  }
  await animateProduction();render();await sleep(440);
  let guard=0,act;
  while((act=aiPlan(game,id))&&guard++<9&&game.winner===null){const before=game.robber;if(!applyAiAction(game,id,act))break;game.log=describeAct(id,act);render();
    if(act.type==='road')flashEdge(act.eid);else if(act.type==='settlement'||act.type==='city')flashVertex(act.vid);
    else if(act.type==='knight'&&game.robber!==before){flashTile(game.robber);toast(`🏴‍☠️ ${game.players[id].name} 打出騎士移動海盜`)}
    act.type==='trade'?sfx.coin():(act.type==='card'||act.type==='knight'||act.type==='plenty'||act.type==='roadcard')?sfx.card():sfx.build();await sleep(600)}
  if(game.winner===null&&game.round>10&&game.turboLeft&&game.turboLeft[id]>0&&turboWorthwhile(id)){const r=turboRoll(game,id,Math.random);game.turboLeft[id]--;if(r.got.length){render();logSkill(`⚡ ${game.players[id].name} 用 Turbo 加速收資源`);await sleep(420)}} // 電腦 turbo（聰明判斷）
  if(game.winner===null&&game.round<=2&&game.earlyLeft&&game.earlyLeft[id]>0){turboRoll(game,id,Math.random);game.earlyLeft[id]--;render();await sleep(300)} // 半決賽種子：頭兩輪額外擲
  if(game.winner===null&&leagueActive&&!playoffStage&&raceDrivers&&game.round>=3){const nt=aiTryReclaim(game,id,raceDrivers[id],league.round);if(nt){render();sfx.build();flashTile(game.tiles.length-1);logSkill('🏝 '+game.players[id].name+' 填海造地！');saveLeague();await sleep(640)}} // 電腦填海
  if(rallyActive&&game.winner===null)await rallyAiActs(id);
  await sleep(220)
}
// 拉力賽：電腦用換分 / 劫分 / 拆卸 / 填海（制衡火力瞄準當前第一名）
const RAID_PERSONA={raider:0.85,balanced:0.55,trader:0.5,expander:0.45,builder:0.35};
// 第一批多元得分（一次性里程碑）：5 港路 +1、3 種資源港 +2、黃金地段 2 城 +2
function checkMilestones(){if(!rallyActive||!game)return;let any=false;
  for(const p of game.players){if(p.retired)continue;p.ms=p.ms||{};
    if(!p.ms.p5){const touched=new Set();game.ports.forEach((port,pi)=>{if(game.edges.some(e=>e.owner===p.id&&(e.a===port.a||e.b===port.a||e.a===port.b||e.b===port.b)))touched.add(pi)});if(touched.size>=5){p.ms.p5=true;p.score+=1;any=true;logSkill('🛣 '+p.name+' 路網經過 5 個港口（+1）')}}
    if(!p.ms.p3){const kinds=new Set();game.ports.forEach(port=>{if(port.kind!=='any'&&(game.vertices[port.a].owner===p.id||game.vertices[port.b].owner===p.id))kinds.add(port.kind)});if(kinds.size>=3){p.ms.p3=true;p.score+=2;any=true;logSkill('⚓ '+p.name+' 集齊 3 種資源港（+2 商業分）')}}
    if(!p.ms.ind){for(const t of game.tiles){if(!t.hub)continue;if(t.vertices.filter(vi=>game.vertices[vi].owner===p.id&&game.vertices[vi].level===2).length>=2){p.ms.ind=true;p.score+=3;any=true;logSkill('🏭 '+p.name+' 黃金地段 2 城（+3 工業分）');break}}}
  }
  if(any){checkWinner(game);if(game.winner!==null&&!endHandled)showEnd()}
}
// 電腦 Turbo 聰明判斷：資源荒、或落後、或快儲夠起城/換分先用（唔好亂燒）
function turboWorthwhile(id){const p=game.players[id];const tot=countResources(p);
  const lead=Math.max(...game.players.filter(q=>!q.retired).map(q=>totalScore(game,q.id)));
  const behind=lead-totalScore(game,id);
  if(tot<=3)return true;                                   // 資源荒
  if(behind>=3)return true;                                // 落後要追
  // 差少少資源就儲夠起港城（2糧3礦）→ 博一鋪
  const nearCity=(p.resources.ore>=2&&p.resources.grain>=1)||(p.resources.ore>=3);
  if(nearCity&&tot<=6)return true;
  return false}
// 電腦追里程碑（按個性分工，實現多元策略）；回傳有冇出手
function aiPursueMilestones(id){const g=game,p=g.players[id],per=p.persona||'balanced';p.ms=p.ms||{};
  const wantInd=per==='builder'||per==='balanced',wantCom=per==='trader'||per==='balanced',wantRoad=per==='expander'||per==='balanced';
  // 🏭 工業：黃金地段升／起城
  if(wantInd&&!p.ms.ind){for(const t of g.tiles){if(!t.hub)continue;const myV=t.vertices.filter(vi=>g.vertices[vi].owner===id);
    if(myV.filter(vi=>g.vertices[vi].level===2).length>=2)break;
    const up=myV.find(vi=>g.vertices[vi].level===1&&legalCities(g,id).includes(vi)&&canAfford(p,COSTS.city));
    if(up!=null){placeCity(g,id,up);return 1}
    const bd=t.vertices.find(vi=>legalSettlements(g,id).includes(vi)&&canAfford(p,COSTS.settlement));
    if(bd!=null){placeSettlement(g,id,bd);return 1}}}
  // ⚓ 商業：集 3 種資源港
  if(wantCom&&!p.ms.p3){const have=new Set();g.ports.forEach(port=>{if(port.kind!=='any'&&(g.vertices[port.a].owner===id||g.vertices[port.b].owner===id))have.add(port.kind)});
    if(have.size<3)for(const port of g.ports){if(port.kind==='any'||have.has(port.kind))continue;const vid=[port.a,port.b].find(v=>legalSettlements(g,id).includes(v)&&canAfford(p,COSTS.settlement));if(vid!=null){placeSettlement(g,id,vid);return 1}}}
  // 🛣 公路：朝未掂到嘅港口鋪路
  if(wantRoad&&!p.ms.p5){const touched=new Set();g.ports.forEach((port,pi)=>{if(g.edges.some(e=>e.owner===id&&(e.a===port.a||e.b===port.a||e.a===port.b||e.b===port.b)))touched.add(pi)});
    if(touched.size<5&&canAfford(p,COSTS.road)){const legal=legalRoads(g,id);
      // 優先揀掂到新港口嘅合法路
      let best=legal.find(eid=>{const e=g.edges[eid];return g.ports.some((port,pi)=>!touched.has(pi)&&(e.a===port.a||e.b===port.a||e.a===port.b||e.b===port.b))});
      if(best==null){ // 否則揀最近未掂港口嘅路（靠港口頂點距離）
        const targets=g.ports.map((port,pi)=>({pi,v:port.a})).filter(x=>!touched.has(x.pi));
        if(targets.length){const pv=g.vertices;let bd=Infinity;for(const eid of legal){const e=g.edges[eid];for(const tg of targets){const tv=pv[tg.v],ev=pv[e.a];const d=(tv.x-ev.x)**2+(tv.y-ev.y)**2;if(d<bd){bd=d;best=eid}}}}}
      if(best!=null){placeRoad(g,id,best);return 1}}}
  return 0}
async function rallyAiActs(id){
  // 0) 追里程碑（最多 2 個建造動作/回合）
  let mb=0;while(mb++<2&&game.winner===null&&aiPursueMilestones(id)){render();sfx.build();checkMilestones();await sleep(360);if(game.winner!==null)return}
  const p=game.players[id],per=p.persona||'balanced';
  // 1) 劫分突襲：落後時瞄準第一名出手
  if(canRaid(game,id)&&Math.random()<(RAID_PERSONA[per]||0.5)){const r=doRaid(game,id);if(r){render();sfx.build();logSkill('🏴 '+p.name+' 向第 '+r.rank+' 名 '+game.players[r.victim].name+' 劫走 1 分！');await sleep(560);if(game.winner!==null)return}}
  // 2) 拆卸：破壞型/突襲型偶爾拆領頭羊嘅城/村/路
  if(game.round>10&&game.rallyKit&&game.rallyKit[id]>0&&(per==='raider'||per==='balanced')&&Math.random()<0.4){
    const sc=b=>totalScore(game,b),lead=Math.max(...game.players.map(q=>sc(q.id)));
    let done=false;
    // 優先拆領頭羊嘅城
    const cityT=game.vertices.filter(v=>v.owner!=null&&v.owner!==id&&v.level===2&&canTarget(game,v.owner,'demolish')&&sc(v.owner)>=lead-1).sort((a,b)=>sc(b.owner)-sc(a.owner))[0];
    if(cityT){const o=demolishCity(game,cityT.id);if(o!==false){done=true;flashVertex(cityT.id);logSkill('💣 '+p.name+' 拆咗 '+game.players[o].name+' 一座港城（−2）')}}
    if(!done){const setT=game.vertices.filter(v=>v.owner!=null&&v.owner!==id&&v.level===1&&canTarget(game,v.owner,'demolish')&&game.vertices.filter(x=>x.owner===v.owner).length>1&&sc(v.owner)>=lead-1).sort((a,b)=>sc(b.owner)-sc(a.owner))[0];
      if(setT){const o=demolishSettlement(game,setT.id);if(o!==false){done=true;flashVertex(setT.id);logSkill('💣 '+p.name+' 拆咗 '+game.players[o].name+' 一座村莊')}}}
    if(done){game.rallyKit[id]--;render();sfx.build();await sleep(560);if(game.winner!==null)return}
  }
  // 3) 填海：建設型/開拓型造地
  if(game.round>10&&game.rallyLand&&game.rallyLand[id]>0&&(per==='builder'||per==='expander')&&Math.random()<0.5){
    const mine=game.vertices.filter(v=>v.owner===id&&onPort(game,v.id)&&reclaimCandidates(game,v.id).length>0);
    const need=[...RESOURCES].sort((a,b)=>p.resources[a]-p.resources[b])[0];   // 按缺口揀最缺嗰種資源
    if(mine.length){const t=reclaimTile(game,mine[0].id,need);if(t!==false){game.rallyLand[id]--;render();sfx.build();flashTile(game.tiles.length-1);logSkill('🏝 '+p.name+' 填海造地（'+LABELS[need]+'）');await sleep(560);if(game.winner!==null)return}}
  }
  // 4) 租借：精明型/貿易型偶爾租「肯放」嘅對手旺地。租電腦→出佢保留價成交；租人類→出中價問你肯唔肯
  if(game.round>10&&(game.players[id].leaseLeft||0)>0&&(per==='trader'||per==='balanced'||per==='expander')&&Math.random()<0.35){
    const defM=(game.rally.leaseDefMul||0.6);
    const cands=game.vertices.filter(v=>{if(v.owner==null||v.owner===id||v.level<1||leaseRenter(game,v.id))return false;
        if(v.owner===0)return canLease(game,id,v.id,defM);                    // 租人類：中價
        const res=leaseReservation(game,v.owner);return res!=null&&canLease(game,id,v.id,res)})  // 租電腦：佢保留價
      .sort((a,b)=>rentBase(game,b.id)-rentBase(game,a.id));
    if(cands.length){const tv=cands[0],ownerNm=game.players[tv.owner].name,bld=tv.level===2?'港城':'村莊';
      const mul=tv.owner===0?defM:leaseReservation(game,tv.owner),rent=rentFor(game,tv.id,mul);
      let ok=true;
      if(tv.owner===0)ok=window.confirm(`🤝 ${p.name} 想租你一座${bld} ${(game.rally.leaseTurns)||4} 輪，出價 ${rent} 份資源。\n租期內嗰座產出歸佢，你暫時失去嗰座勝利分（但你收租金 + 計你放租次數）。\n接受合約？`);
      if(ok){const r=doLease(game,id,tv.id,mul);if(r){render();sfx.coin();flashVertex(tv.id);logSkill('🤝 '+p.name+' 同 '+ownerNm+' 達成租約（'+r.rent+' 份・'+((game.rally.leaseTurns)||4)+' 輪）');await sleep(560);if(game.winner!==null)return}}
      else logSkill('🤝 你拒絕咗 '+p.name+' 嘅租約')}
  }
  // 5) 商船收購：有訂單又交得起就交（抵）
  if(canMerchant(game,id)){doMerchant(game,id);render();logSkill('🚢 '+p.name+' 完成商船訂單 +1 分');await sleep(420);if(game.winner!==null)return}
  // 6) 發電：有內陸雙城 + 資源有餘就充能（唔好燒到自己冇得起嘢）
  if(canPower(game,id)&&countResources(p)>=powerCost(game,id)+3){const r=doPower(game,id);if(r){render();sfx.build();if(r.scored)logSkill('🔋 '+p.name+' 發電'+(r.kind==='gold'?'（黃金）':'')+'儲夠，+'+r.scored+' 分！');await sleep(420);if(game.winner!==null)return}}
  // 7) 換分：手上夠資源就買（最多 2 次／回合，靜靜地做，睇即時排位反映）
  let t=0;while(t++<2&&game.winner===null&&canExchange(game,id))doExchange(game,id);
  // 8) 後期豪賭：夠分、第 80 輪後、手頭有大把 buffer 資源先博，而且唔係獨自領先先會賭
  if(game.winner===null&&canGamble(game,id)){const cost=(game.rally.gambleCost||20),lead=Math.max(...game.players.map(q=>totalScore(game,q.id)));
    if(countResources(p)>=cost+10&&totalScore(game,id)<=lead&&Math.random()<0.4){const r=doGamble(game,id);if(r){render();if(r.gain>0)sfx.coin();logSkill('🎲 '+p.name+' 豪賭 '+r.cost+' 份資源 → '+(r.gain===0?'冇分（槓龜）':'+'+r.gain+' 分'+(r.gain===2?'（極罕有大爆冷！）':''))); await sleep(460);if(game.winner!==null)return}}}
  render();
}
/* === 繳稅上繳：資源唔夠時，玩家自己揀邊啲路／村／城上繳（唔再一次過被政府拎走）=== */
let taxOwe=0,taxResolve=null;
function humanTaxSurrender(owe){return new Promise(res=>{taxOwe=owe;taxResolve=res;mode='taxpay';busy=false;
  if(!taxHasPiece()){toast('🏛 你冇得再上繳，餘數 '+owe+' 份豁免');finishTaxPay();return}
  render();});}
function taxHasPiece(){return game.edges.some(e=>e.owner===0)||game.vertices.filter(v=>v.owner===0&&v.level>=1).length>1;}
function taxPayStep(){saveLive();
  if(taxOwe<=0){toast('🏛 已繳足，多謝合作！');finishTaxPay();return}
  if(!taxHasPiece()){toast('🏛 你冇得再上繳，餘數 '+taxOwe+' 份豁免');finishTaxPay();return}
  toast('🏛 仲欠 '+taxOwe+' 份 — 繼續撳你嘅棋子上繳');render();}
function finishTaxPay(){mode=null;taxOwe=0;render();const r=taxResolve;taxResolve=null;if(r)r();}
function rallyKitSpend(){if(!rallyActive)return;game.kitLeftHuman=(game.kitLeftHuman||1)-1;if(game.kitLeftHuman<=0){kitH.as=kitH.ar=kitH.ac=0;kitArmed=false}}
/* === 拆卸復蘇成本：30 輪（第 2 批）起，每次拆卸要畀最低資源（當係抽卡入場費）=== */
function kitDemoCost(){return rallyActive&&game.round>=30?(RALLY_CFG.kitRevivalCost||4):0;}
function kitCanPay(){return countResources(game.players[0])>=kitDemoCost();}
function kitPay(){let need=kitDemoCost();if(need<=0)return;const p=game.players[0],ord=[...RESOURCES].sort((a,b)=>p.resources[b]-p.resources[a]);for(const r of ord){while(need>0&&p.resources[r]>0){p.resources[r]--;need--}}}
function humanExchange(){if(busy||!rallyActive)return;if(!canExchange(game,0)){const bd=rallyBundle(game,0)||{},e=bd.wood||2,sur=rallySurcharge(game,0);toast('🏦 換 1 分要每樣各 '+e+' 份'+(sur>0?('，再加 '+sur+' 份任何資源（越換越貴）'):'')+'（木磚糧羊礦要齊）');return}doExchange(game,0);sfx.coin();logSkill('🏦 你用一籃子資源換咗 1 勝利分！');render();if(game.winner!==null){showEnd();return}saveLive()}
function costStr(c){return RESOURCES.filter(r=>c[r]>0).map(r=>c[r]+' '+LABELS[r]).join('＋')}
/* ===== 🎲 後期豪賭：夠分（≥12）+ 第 80 輪後，一鋪傾 20 份資源博 0／1／2 分 ===== */
function humanGamble(){if(busy||!rallyActive)return;
  if(!canGamble(game,0)){const cfg=game.rally||{},need=cfg.gambleCost||20,mr=cfg.gambleRound||80,ms=cfg.gambleScore||12;
    if(game.round<mr)toast('🎲 豪賭要第 '+mr+' 輪之後先開放');
    else if(totalScore(game,0)<ms)toast('🎲 要夠 '+ms+' 分先可以豪賭');
    else toast('🎲 資源唔夠（要 '+need+' 份先落得注）');return}
  openGambleDialog()}
function openGambleDialog(){const cfg=game.rally||{},need=cfg.gambleCost||20,p0=Math.round((cfg.gambleP0??0.38)*100),p2=Math.round((cfg.gambleP2??0.05)*100),p1=100-p0-p2;
  $('#gambleBody').innerHTML='傾 <b>'+need+' 份資源</b>（由你最多嗰種起扣）落注，碰運氣搏勝利分。賭就係可能乜都冇 —— 睇彩數！';
  $('#gambleOdds').innerHTML='<div class="od z"><b>0 分</b><span>'+p0+'%</span></div><div class="od o"><b>1 分</b><span>'+p1+'%</span></div><div class="od t"><b>2 分</b><span>'+p2+'%・極罕</span></div>';
  $('#gambleRoll').hidden=true;$('#gambleResult').hidden=true;$('#gambleResult').className='gamble-result';
  const cf=$('#confirmGamble');cf.hidden=false;cf.disabled=false;cf.textContent='🎲 落注！（'+need+' 份）';$('#cancelGamble').hidden=false;
  $('#gambleDialog').showModal()}
function runGamble(){if(!canGamble(game,0)){$('#gambleDialog').close();toast('🎲 而家賭唔到');return}
  const cf=$('#confirmGamble');cf.disabled=true;$('#cancelGamble').hidden=true;
  const roll=$('#gambleRoll');roll.hidden=false;sfx.dice();let n=0;const faces=['🎲','🎰','✨','🔮','🎲'];
  const iv=setInterval(()=>{roll.textContent=faces[n++%faces.length]},110);
  setTimeout(()=>{clearInterval(iv);const r=doGamble(game,0);const res=$('#gambleResult');roll.hidden=true;cf.hidden=true;
    if(!r){$('#gambleDialog').close();render();return}
    res.hidden=false;res.className='gamble-result '+(r.gain===0?'lose':r.gain===2?'jackpot':'win');
    res.innerHTML=r.gain===0?('😵 '+r.cost+' 份資源化為烏有…冇分！'):r.gain===2?('🎉 大爆冷！<b>+2 分</b>！！'):('✅ 中咗 <b>+1 分</b>！');
    if(r.gain===2)sfx.win();else if(r.gain===1)sfx.coin();
    logSkill('🎲 你豪賭 '+r.cost+' 份資源 → '+(r.gain===0?'冇分（槓龜）':'+'+r.gain+' 分'+(r.gain===2?'（極罕有大爆冷！）':'')));
    render();saveLive();
    if(game.winner!==null){setTimeout(()=>{$('#gambleDialog').close();showEnd()},1000);return}
    setTimeout(()=>{$('#gambleDialog').close()},1500)},820)}
function doHumanRaid(victim){const r=doRaid(game,0,victim);if(r){sfx.build();logSkill('🏴 你向第 '+r.rank+' 名 '+game.players[r.victim].name+' 劫走 1 分！');render();if(game.winner!==null){showEnd();return}saveLive()}}
function humanRaid(){if(busy||!rallyActive)return;
  const all=raidCandidates(game,0);
  if(!all.length){if(!(game.raidLeft&&game.raidLeft[0]>0))toast('🏴 劫分次數用晒');else toast('🏴 要落後第一／第二名 4 分或以上先可以劫');return}
  const ok=all.filter(c=>canAfford(game.players[0],c.cost));
  if(!ok.length){const c=all[0];toast('🏴 資源唔夠（劫第 '+c.rank+' 名要 '+costStr(c.cost)+'）');return}
  if(ok.length===1){const c=ok[0];if(window.confirm(`劫第 ${c.rank} 名 ${game.players[c.victim].name}？\n成本 ${costStr(c.cost)}${c.rank===2?'（第二名雙倍）':''}，搶 1 分過嚟。`))doHumanRaid(c.victim);return}
  // 兩個目標都劫得起：揀邊個
  const c1=ok.find(c=>c.rank===1),c2=ok.find(c=>c.rank===2);
  if(window.confirm(`劫第 1 名 ${game.players[c1.victim].name}（成本 ${costStr(c1.cost)}）？\n\n撳「取消」改為劫第 2 名 ${game.players[c2.victim].name}（成本 ${costStr(c2.cost)}・雙倍）`))doHumanRaid(c1.victim);
  else if(window.confirm(`確定改劫第 2 名 ${game.players[c2.victim].name}？成本 ${costStr(c2.cost)}（雙倍）。`))doHumanRaid(c2.victim)}
function humanMerchant(){if(busy||!rallyActive)return;
  if(!canMerchant(game,0)){if(portBuildings(game,0)<2)toast('🚢 要有 2 個港口物業先接到商船訂單');else if(!merchantActive(game))toast('🚢 暫時冇商船訂單');else if(game.merchant.claimed.includes(0))toast('🚢 今張訂單你已交咗');else toast('🚢 資源唔夠交訂單');return}
  const nd=game.merchant.need,txt=RESOURCES.filter(r=>nd[r]).map(r=>nd[r]+LABELS[r]).join('＋');
  doMerchant(game,0);sfx.coin();logSkill('🚢 你完成商船訂單（'+txt+'）換 1 分！');render();if(game.winner!==null){showEnd();return}saveLive()}
function humanPower(){if(busy||!rallyActive)return;
  if(!canPower(game,0)){if(!powerKind(game,0))toast('🔋 要內陸同一地塊有 2 座城先發到電');else toast('🔋 資源唔夠（要 5 種各 1 張）');return}
  const r=doPower(game,0);if(r){sfx.build();if(r.scored)logSkill('🔋 你發電'+(r.kind==='gold'?'（黃金）':'')+'儲夠 3 次，+'+r.scored+' 分！');else logSkill('🔋 你發電充能（'+(r.kind==='gold'?r.g+'/3·金':r.r+'/3')+'）');render();if(game.winner!==null){showEnd();return}saveLive()}}
function leasableVerts(){if(!rallyActive)return[];return game.vertices.filter(v=>v.owner!=null&&v.owner!==0&&v.level>=1&&!leaseRenter(game,v.id)&&(game.players[0].leaseLeft||0)>0&&leaseWouldAccept(game,v.owner)).map(v=>v.id)}
// 租借談判：揀出價（低/中/高倍率），對方按保留價決定肯唔肯
function openLeaseOffer(vid){const v=game.vertices[vid],owner=v.owner,oNm=game.players[owner].name,bld=v.level===2?'港城':'村莊',cfg=game.rally||{};
  const turns=cfg.leaseTurns||4,res=leaseReservation(game,owner),me=game.players[0];
  const muls=[[cfg.leaseMinMul||0.5,'低價'],[cfg.leaseDefMul||0.6,'中價'],[cfg.leaseMaxMul||0.83,'公道價']];
  $('#leaseInfo').innerHTML=`向 <b>${oNm}</b> 租一座${bld}（租期 ${turns} 輪）。<br>揀一個出價 —— 一次性租金過數畀對方，租期內嗰座產出歸你、佢暫時失去嗰座分：`;
  $('#leaseOffers').innerHTML=muls.map(([m,lbl])=>{const rent=rentFor(game,vid,m),accept=leaseAcceptsOffer(game,owner,m),afford=countResources(me)>=rent;
    const dis=!accept||!afford;return `<button data-mul="${m}" class="offer${dis?' no':' yes'}" ${dis?'disabled':''}>${lbl}<b>${rent} 份</b><small>${!accept?'對方嫌低':(!afford?'你資源唔夠':'對方肯 ✓')}</small></button>`}).join('');
  $('#leaseHint').textContent=`提示：對方開價至少 ${Math.round((res||0)*100)}% 先肯。追緊「放租王」嘅對手通常收最低價都肯。`;
  $('#leaseOffers').querySelectorAll('button[data-mul]').forEach(b=>b.onclick=()=>{const m=+b.dataset.mul;$('#leaseDialog').close();const r=doLease(game,0,vid,m);if(r){mode=null;sfx.coin();flashVertex(vid);logSkill('🤝 你同 '+oNm+' 達成租約，租咗一座'+bld+'（'+r.rent+' 份租金・'+turns+' 輪）');render();if(game.winner!==null){showEnd();return}saveLive()}});
  $('#leaseDialog').showModal()}
function beginLease(){if(busy||!rallyActive||game.phase!=='action'||blocked(game))return;if(mode==='lease'){mode=null;game.log='收起租借。';render();return}const vs=leasableVerts();if(!vs.length){toast('🤝 冇啱嘅對手村城（要租金夠、未被租）');return}mode='lease';game.log='🤝 租借：點一個對手嘅發光村/城（租期 '+((game.rally&&game.rally.leaseTurns)||4)+' 輪，產出歸你、佢暫時失去嗰座分數）';render();toast('🤝 揀一個發光村城開價')}
/* ===== 放租（你做業主，掛牌出租自己物業，自己開價，搵電腦租客，儲放租次數爭「港口王」隔離嘅「放租王」）===== */
function leaseOutVerts(){if(!rallyActive)return[];return game.vertices.filter(v=>v.owner===0&&v.level>=1&&!leaseRenter(game,v.id)).map(v=>v.id)}
function openLeaseOutOffer(vid){const v=game.vertices[vid],bld=v.level===2?'港城':'村莊',cfg=game.rally||{},turns=cfg.leaseTurns||4;
  const muls=[[0.3,'蝕本搶租'],[0.4,'超低'],[0.5,'低價'],[0.6,'中價'],[0.75,'公道價']];
  $('#leaseInfo').innerHTML=`掛牌出租你一座<b>${bld}</b>（租期 ${turns} 輪）。<br>自己揀開價 —— 租期內嗰座產出歸租客、你暫時失去嗰座分，但你「放租次數 +1」（儲夠爭 🏠 放租王 +2）。越平越易有人租：`;
  $('#leaseOffers').innerHTML=muls.map(([m,lbl])=>{const rent=rentFor(game,vid,m),renter=findRenter(game,vid,m),dis=renter==null;
    return `<button data-mul="${m}" class="offer${dis?' no':' yes'}" ${dis?'disabled':''}>${lbl}<b>${rent} 份</b><small>${dis?'暫冇人租':('『'+game.players[renter].name+'』肯租 ✓')}</small></button>`}).join('');
  $('#leaseHint').textContent='提示：電腦只會喺「對自己抵」先肯租。你放得平，就賺到放租次數，但要犧牲嗰座嘅產出同分數 — 為自己利益諗嘅市場競爭。';
  $('#leaseOffers').querySelectorAll('button[data-mul]').forEach(b=>b.onclick=()=>{const m=+b.dataset.mul;$('#leaseDialog').close();const r=doLeaseOut(game,0,vid,m);
    if(r){mode=null;sfx.coin();flashVertex(vid);const rn=game.players[r.renter].name;logSkill('📤 你放租咗一座'+bld+'畀 '+rn+'（收 '+r.rent+' 份・'+turns+' 輪，放租次數 +1）');toast('📤 '+rn+' 租咗你一座'+bld+'！放租次數 +1');render();if(game.winner!==null){showEnd();return}saveLive()}
    else toast('📤 呢個價暫時冇電腦肯租，試下再平啲');});
  $('#leaseDialog').showModal()}
function beginLeaseOut(){if(busy||!rallyActive||game.phase!=='action'||blocked(game))return;if(mode==='leaseout'){mode=null;game.log='收起放租。';render();return}
  if(game.round<=10){toast('📤 10 輪後先可以放租');return}
  const vs=leaseOutVerts();if(!vs.length){toast('📤 你冇可放租嘅村/城（要有村城、未被租）');return}
  mode='leaseout';game.log='📤 放租：點你自己一座發光村/城，自己開價搵電腦租客';render();toast('📤 揀你自己一座村城掛牌')}
async function doEliminate(at){
  const res=eliminateLast(game);if(!res)return;
  const elimNm=game.players[res.elim].name,t1=game.players[res.r1].name,t2=game.players[res.r2].name;
  logSkill(`⛔ 第 ${at} 輪淘汰：${elimNm} 包尾出局！資產畀第 5／6 名瓜分 → ${t1}+${res.vp1}分、${t2}+${res.vp2}分`);
  toast(`⛔ ${at} 輪淘汰：${elimNm} 出局，資產歸第 5／6 名`);
  render();await sleep(1100);
  if(res.elim===0){toast('⛔ 你喺第 '+at+' 輪包尾被淘汰，盃賽對你結束。');game.cappedOut=true;game.winner=finishOrder(game)[0];game.phase='end'}
}
async function schedule(){
  if(!game||game.winner!==null){busy=false;render();if(game&&game.winner!==null)sfx.win();return}
  busy=true;
  while(game.op<game.order.length){
    const id=game.order[game.op];
    if(game.players[id].retired){game.op++;continue}  // 已淘汰：跳過
    if(game.round===1&&game.players[id].skipFirst){game.players[id].skipFirst=false;if(id===0)toast('🚧 拆卸代價：你首輪停擺');else toast('🚧 '+game.players[id].name+' 首輪停擺');game.op++;continue} // 拆卸代價：首輪停擺
    if(id===0){game.turn=0;game.phase='roll';game.freeRoads=0;busy=false;game.log=`排位第 ${game.op+1} 位 · 輪到你擲骰。`;render();return}
    await playAiTurn(id);
    if(game.winner!==null){busy=false;render();sfx.win();return}
    game.op++;
  }
  game.round++;game.op=0;
  // 拉力賽淘汰賽制：32 輪後、64 輪後，當前最後一名被迫退賽，資產由頭兩名瓜分
  if(rallyActive&&game.winner===null){
    if(game.round>32&&!game.elim32){game.elim32=true;await doEliminate(32);if(game.winner!==null){busy=false;render();sfx.win();return}}
    if(game.round>64&&!game.elim64){game.elim64=true;await doEliminate(64);if(game.winner!==null){busy=false;render();sfx.win();return}}
    // 每 20 輪強制繳稅：按建築所在數字島繳資源，唔夠就上繳棋子抵銷
    if(game.round%20===0&&game.taxedAt!==game.round){game.taxedAt=game.round;if(game.rally)game.rally.tax=effectiveTax();
      const active=game.players.filter(p=>!p.retired).length;const topN=game.round===20?6:Math.max(1,active-1);   // 20 輪收前 6；之後永遠豁免最尾一名（80 輪起淨返 8 隊 → 收前 7）
      const rep=applyTax(game,topN,new Set([0]));const mine=rep.find(r=>r.id===0);saveLive();   // 玩家唔自動上繳，交畀自己揀
      if(mine){if(mine.exempt)toast('🏛 第 '+game.round+' 輪繳稅：你喺尾段排名，獲豁免！');
        else if(mine.due>0){
          if((mine.owe||0)>0){toast('🏛 第 '+game.round+' 輪繳稅：共欠 '+mine.due+' 份'+(mine.rank?'（含名次稅 +'+mine.rank+'）':'')+'，資源扣咗 '+mine.paid+' 份，仲差 '+mine.owe+' 份要上繳棋子');
            render();await humanTaxSurrender(mine.owe);saveLive();}
          else toast('🏛 第 '+game.round+' 輪繳稅：共欠 '+mine.due+' 份'+(mine.rank?'（含名次稅 +'+mine.rank+'）':'')+'，資源找數搞掂');}}
      logSkill('🏛 第 '+game.round+' 輪繳稅（只收前 '+topN+' 名；尾名永久豁免。資源唔夠時你自己揀上繳邊啲棋子）');
      render();if(game.winner!==null){busy=false;sfx.win();return}}
    // 每 30 輪復蘇劫分／拆卸次數（還原到原本）
    if(game.round%30===0&&game.refreshAt!==game.round){game.refreshAt=game.round;
      game.raidLeft=game.players.map(()=>RALLY_CFG.raidUses);game.rallyKit=game.players.map(()=>RALLY_CFG.kit);
      game.kitLeftHuman=RALLY_CFG.kit;kitH.as=kitH.ar=kitH.ac=RALLY_CFG.kit;kitArmed=true;
      toast('🔄 第 '+game.round+' 輪：劫分、拆卸次數復蘇！');logSkill('🔄 第 '+game.round+' 輪：全員劫分／拆卸次數復蘇到原本（各 '+RALLY_CFG.raidUses+'／'+RALLY_CFG.kit+'）');}
    // 商船收購：每 8 輪一張新訂單（需 2 港物業先接到）
    if(game.round>10){ // 商船變奏：解鎖後間隔 5-10 輪一張（唔固定）
      if(game.merchantNext==null)game.merchantNext=game.round+1+Math.floor(Math.random()*3);
      if(game.round>=game.merchantNext){spawnMerchant(game);const nd=game.merchant.need,txt=RESOURCES.filter(r=>nd[r]).map(r=>nd[r]+LABELS[r]).join('＋');toast('🚢 商船到埗！交 '+txt+' 換 1 分（需 2 港物業，限 3 輪）');logSkill('🚢 商船訂單：'+txt+'（換 1 分）');game.merchantNext=game.round+5+Math.floor(Math.random()*6)}}
    // 牌庫釋放：50 輪後將剩餘 50 張混入牌庫
    if(game.deckReserve&&game.round>50){const rn=game.deckReserve.length;game.deck=shuffleDeck(game.deck.concat(game.deckReserve));game.deckReserve=null;game.cardWave2=true;toast('🃏 牌庫釋放！剩餘 '+rn+' 張混入 —— 由家開始每隊越抽越貴');logSkill('🃏 50 輪到，牌庫釋放剩餘 '+rn+' 張；第二輪抽卡每隊累加成本（1→2→3…組資源）')}
    // 區域天氣：稀疏變化（每 14-22 輪隨機一區轉天氣）
    if(game.wzones&&game.round>=(game.weatherNext||99)){const z=Math.floor(Math.random()*game.wzones.length),old=game.wzones[z];let nw=pickZoneWeather(),tr=0;while(nw===old&&tr++<6)nw=pickZoneWeather();game.wzones[z]=nw;const WM=WEATHER_META[nw]||{};toast((WM.icon||'')+' '+WZ_NAMES[z]+'天氣轉'+(WM.name||nw)+'！');logSkill((WM.icon||'')+' '+WZ_NAMES[z]+' 天氣轉'+(WM.name||nw));game.weatherNext=game.round+14+Math.floor(Math.random()*8)}
  }
  if(game.round>(game.roundCap||30)&&game.winner===null){
    if(rallyActive){ // 延長賽（暫定）：128 輪未分勝負 → 每 6 輪目標 −1（封底 22），逼出勝負；256 輪硬封頂
      if(game.round>256){capWinner(game);busy=false;render();sfx.win();return}
      const over=game.round-(game.roundCap||128);
      if(over===1){toast('⏱ 128 輪未有人到 30！進入延長賽');logSkill('⏱ 延長賽開始：之後每 6 輪目標 −1')}
      if((over-1)%6===0&&game.target>22){game.target--;toast('⏱ 延長賽：目標降到 '+game.target+' 分！');logSkill('⏱ 延長賽：目標降到 '+game.target+' 分');checkWinner(game);if(game.winner!==null){busy=false;render();sfx.win();return}}
    }else{capWinner(game);busy=false;render();sfx.win();return}
  }
  if(game.resAff&&game.round<=6&&game.winner===null){applyResPacks(game);if(game.resAff[0])toast('📦 資源包：+1 '+LABELS[game.resAff[0]])} // 資源包派資源（前 6 輪）
  // 天氣：跟本站預先計好嘅計劃變化（每站有氣候偏向、頻率有高有低）
  if(game.wplan&&game.winner===null){let changed=null;while(game.wpi<game.wplan.length&&game.wplan[game.wpi].round<=game.round){changed=game.wplan[game.wpi].w;game.wpi++}if(changed&&changed!==game.weather){game.weather=changed;const wm=WEATHER_META[game.weather]||{};toast(wm.icon+' 天氣轉'+wm.name+'！');commentary('weatherChange',{w:wm.name})}}
  if(game.isVolcano&&game.round%3===0&&game.winner===null){const cds=game.tiles.filter(t=>t.type!=='desert'&&t.id!==game.robber);if(cds.length){game.robber=cds[Math.floor(Math.random()*cds.length)].id;toast('🌋 火山爆發！海盜被震飛！');commentary('volcano',{})}}
  await schedule()
}
function endHumanTurn(){if(busy||game.phase!=='action')return;game.op++;schedule()}

async function aiMoveRobber(id){
  const t=aiChooseRobber(game,id),el=svg.querySelector(`[data-tile="${t}"]`);
  if(el){el.classList.add('legal-tile');await sleep(320)}
  const res=moveRobber(game,id,t);flashTile(t);sfx.build();render();
  if(res&&res.steal)toast(`🏴‍☠️ ${game.players[id].name} 掠奪 ${game.players[res.steal.from].name} 一份${LABELS[res.steal.res]}`);
  else toast(`🏴‍☠️ ${game.players[id].name} 移動海盜`);
  await sleep(440)
}

/* ============ 7 點棄牌對話框 ============ */
let discardSel={};
function openDiscard(){
  discardSel={wood:0,brick:0,grain:0,wool:0,ore:0};
  const need=discardNeeded(game,0);$('#discardNeed').textContent=need;$('#discardNeed2').textContent=need;
  renderDiscard();$('#discardDialog').showModal()
}
function renderDiscard(){
  const me=game.players[0];
  $('#discardList').innerHTML=RESOURCES.map(r=>`<div class="pick-row"><span>${ICONS[r]} ${LABELS[r]}</span><span class="stepper"><button data-dd="-" data-r="${r}">−</button><b>${discardSel[r]}</b><button data-dd="+" data-r="${r}">＋</button></span><small>持有 ${me.resources[r]}</small></div>`).join('');
  const chosen=RESOURCES.reduce((s,r)=>s+discardSel[r],0),need=discardNeeded(game,0);
  $('#discardChosen').textContent=chosen;$('#confirmDiscard').disabled=chosen!==need;
  $('#discardList').querySelectorAll('button[data-dd]').forEach(b=>b.onclick=()=>{
    const r=b.dataset.r;if(b.dataset.dd==='+'){if(discardSel[r]<me.resources[r]&&chosen<need)discardSel[r]++}else if(discardSel[r]>0)discardSel[r]--;renderDiscard()})
}
async function confirmDiscardAction(){
  if(!discardCards(game,0,discardSel))return;
  $('#discardDialog').close();render();beginRobber()
}

/* ============ 手牌對話框 ============ */
const CARD_META={騎士:{icon:'🛡️',desc:'移動海盜並掠奪一份物資'},豐收:{icon:'🌾',desc:'即時取得任選兩份資源'},築路:{icon:'🛣️',desc:'免費建造兩條航線'},勝利點:{icon:'🏆',desc:'抽到即計 1 分'}};
function openHand(){renderHand();$('#handDialog').showModal()}
function renderHand(){
  const me=game.players[0],action=game.phase==='action'&&!busy&&!blocked(game);
  const dc=deckCounts(game),total=dc.騎士+dc.豐收+dc.築路+dc.勝利點;
  const deckLine=`<div class="deckleft"><b>🎴 牌庫剩餘 ${total}</b><span>🛡️騎士 ${dc.騎士}</span><span>🏆勝利點 ${dc.勝利點}</span><span>🛣️築路 ${dc.築路}</span><span>🌾豐收 ${dc.豐收}</span></div>`;
  if(!me.cards.length){$('#handList').innerHTML='<p class="hint">你暫時未有航海卡。喺回合中「抽卡」可獲得。</p>'+deckLine;return}
  const counts={};me.cards.forEach(c=>counts[c]=(counts[c]||0)+1);
  $('#handList').innerHTML=Object.entries(counts).map(([c,n])=>{
    const m=CARD_META[c],playable=c!=='勝利點';
    const btn=c==='勝利點'?'<span class="tag">已計分</span>':`<button class="use" data-card="${c}" ${action?'':'disabled'}>使用</button>`;
    return `<div class="hand-card"><div class="hc-face">${m.icon}</div><div class="hc-body"><b>${c}${n>1?` ×${n}`:''}</b><small>${m.desc}</small></div>${btn}</div>`
  }).join('')+deckLine;
  if(!action&&me.cards.some(c=>c!=='勝利點'))$('#handList').insertAdjacentHTML('beforeend','<p class="hint">要喺你嘅回合（擲完骰、未結束）先可以打出。</p>');
  $('#handList').querySelectorAll('button.use').forEach(b=>b.onclick=()=>playHandCard(b.dataset.card))
}
function playHandCard(card){
  const me=game.players[0],idx=me.cards.indexOf(card);if(idx<0)return;
  if(card==='豐收'){$('#handDialog').close();openPlenty(idx);return}
  const r=playCard(game,0,idx);if(!r)return;
  $('#handDialog').close();sfx.card();render();
  if(card==='騎士')beginRobber(`⚔ 打出騎士（軍隊 ${me.knights}）：揀一塊島放海盜並掠奪。`);
  else if(card==='築路'){mode='road';toast('免費築路：喺發光航線建造兩條');render()}
}
function openPlenty(idx){
  const opts=RESOURCES.map(r=>`<option value="${r}">${ICONS[r]} ${LABELS[r]}</option>`).join('');
  $('#plentyA').innerHTML=opts;$('#plentyB').innerHTML=opts;$('#plentyDialog').dataset.idx=idx;$('#plentyDialog').showModal()
}
function confirmPlentyAction(){
  const idx=+$('#plentyDialog').dataset.idx,picks=[$('#plentyA').value,$('#plentyB').value];
  if(playCard(game,0,idx,{picks})){sfx.card();$('#plentyDialog').close();render();toast(`豐收：+${LABELS[picks[0]]}、+${LABELS[picks[1]]}`)}
}

/* ============ 其他 UI ============ */
function fillTrades(){const p=game.players[0];$('#tradeFrom').innerHTML=RESOURCES.map(r=>`<option value="${r}">${ICONS[r]} ${LABELS[r]}（${tradeRatio(p,r)}:1）</option>`).join('');$('#tradeTo').innerHTML=RESOURCES.map(r=>`<option value="${r}">${ICONS[r]} ${LABELS[r]}</option>`).join('')}
let pan={x:0,y:0};
function clampPan(){const vp=$('#viewport'),mx=Math.max(0,(scale-1)*vp.clientWidth/2+24),my=Math.max(0,(scale-1)*vp.clientHeight/2+24);pan.x=Math.max(-mx,Math.min(mx,pan.x));pan.y=Math.max(-my,Math.min(my,pan.y))}
function applyTransform(){$('#mapMover').style.transform=`translate(${pan.x}px,${pan.y}px) scale(${scale})`;$('#viewport').style.cursor=scale>1?'grab':''}
function zoom(d){scale=Math.max(.72,Math.min(2.4,scale+d));clampPan();applyTransform();$('#zoomValue').textContent=Math.round(scale*100)+'%'}
function showEnd(){
  if(!game||game.winner===null||endHandled)return;endHandled=true;clearLive();
  commentary('win',{n:game.players[game.winner].name,city:raceCity||'このステージ'});
  // 超級拉力錦標賽（獨立杯賽）
  if(rallyActive){
    rallyActive=false;clearLive();
    const ord=finishOrder(game),myPos=ord.indexOf(0),champ=game.players[ord[0]];
    if(!rallyExhibition&&league&&rallyDrivers){league.drivers.forEach(d=>d.rallyTop4=false);ord.slice(0,4).forEach(bid=>{const di=rallyDrivers[bid];if(league.drivers[di])league.drivers[di].rallyTop4=true});league.rallyPlayed=true;league.rallyChampion=league.drivers[rallyDrivers[ord[0]]].name;saveLeague()}
    if(!rallyExhibition)recordRally(champ,game.cappedOut?null:game.round);
    const medal=['🥇','🥈','🥉'][myPos]||('第 '+(myPos+1)+' 名');
    $('#endTitle').textContent=(rallyExhibition?'試玩拉力盃 · ':'超級拉力盃 · ')+medal;
    const top5=ord.slice(0,5).map((bid,i)=>`${['🥇','🥈','🥉','4.','5.'][i]} ${game.players[bid].name} ${totalScore(game,bid)}分`).join('　');
    $('#endText').textContent=(game.winner===0?'你贏咗拉力盃 🏆！':`${champ.name} 封盃。`)+`（${game.round} 輪${game.cappedOut?'·逼和':''}）　前五：${top5}`+(rallyExhibition?'　（試玩，唔影響任何紀錄）':'　🎖 頭 4 名若打入季後賽準決賽，開局 +1 勝利點。成績唔影響聯賽積分。');
    const ex=rallyExhibition;
    $('#playAgain').textContent=ex?'再玩一次 →':'返回聯賽 →';$('#playAgain').onclick=()=>{$('#endDialog').close();if(ex){rallyActive=false;$('#startDialog').showModal()}else{renderHub();$('#leagueDialog').showModal()}};
    presentEnd();return;
  }
  // 季後賽（淘汰賽）人類嗰場
  if(leagueActive&&playoffStage){
    const P=league.playoff,st=playoffStage;
    const ord=finishOrder(game),orderDrivers=ord.map(bid=>raceDrivers[bid]),myPos=orderDrivers.indexOf(0);
    const scoreByDriver={};ord.forEach(bid=>{scoreByDriver[raceDrivers[bid]]=totalScore(game,bid)});
    if(st==='semi'){P.semiResult=orderDrivers;P.semiScore=scoreByDriver}
    else{P.finalResult=orderDrivers;P.finalScore=scoreByDriver;P.finalCapped=!!game.cappedOut;P.finalWinner=game.cappedOut?null:raceDrivers[game.winner];P.finalRounds=game.cappedOut?null:game.round}
    playoffStage=null;leagueActive=false;
    $('#endTitle').textContent=`${stageName(st)} · 第 ${myPos+1} 名`;
    if(st==='semi'){const adv=myPos<4;$('#endText').textContent=adv?`8 強超級大混戰排第 ${myPos+1}，晉級總決賽 🏁！`:`8 強混戰排第 ${myPos+1}，季後賽止步，睇埋總決賽結果。`;saveLeague()}
    else{const out=resolveFinal(P);  // 裁決總決賽
      if(out==='replay')$('#endText').textContent=`總決賽 38 輪內冇人攞到 12 分滿分 —— 需要重賽！返去再打多場總決賽。`;
      else if(out==='semichamp')$('#endText').textContent=`重賽都仲係冇人到 12 分，改由準決賽冠軍 ${league.drivers[P.semiResult[0]].name} 做總冠軍 🏆！`;
      else $('#endText').textContent=(P.champion===0)?`你攞到 12 分滿分，你係總冠軍 🏆！`:`總決賽由 ${league.drivers[P.champion].name} 攞到 12 分封王。你第 ${myPos+1} 名。`;}
    $('#playAgain').textContent='返回季後賽 →';
    $('#playAgain').onclick=()=>{$('#endDialog').close();renderHub();$('#leagueDialog').showModal()};
    presentEnd();return;
  }
  // 常規賽人類嗰站
  if(leagueActive){
    const PTAB=isMelee(league.round)?MELEE_PTS:PTS;
    const myPos=finishOrder(game).indexOf(0),basePts=myPos===0?firstPlacePts(!!game.cappedOut,totalScore(game,0),PTAB[0]):(myPos<PTAB.length?PTAB[myPos]:0);
    const R=resolveStation();
    league.round++;if(league.round>=league.cities.length)enterPlayoff();saveLeague();leagueActive=false;
    const medal=['🥇','🥈','🥉'][myPos]||('第'+(myPos+1)),gain=basePts+(R.myFast?1:0);
    $('#endTitle').textContent=`${R.city}分站 · ${medal} 第 ${myPos+1} 名`;
    let txt=`「${league.drivers[0].name}」今站攞 ${gain} 分（名次 ${basePts}${R.myFast?' + 最速 1':''}）。`;
    if(R.myFast)txt+=` 你係本站最快，${R.minR} 輪封王${R.broke?'，仲刷新場地紀錄 🏁':''}！`;
    txt+=league.playoff?' 常規賽完結，進入季末大獎盃！':' 返回聯賽睇總榜同下一站。';
    $('#endText').textContent=txt;
    $('#playAgain').textContent=league.playoff?'季末大獎盃 🏆':'返回聯賽榜 →';
    $('#playAgain').onclick=()=>{$('#endDialog').close();renderHub();$('#leagueDialog').showModal()};
    presentEnd();return;
  }
  const p=game.players[game.winner];
  $('#endTitle').textContent=game.winner===0?'你征服咗群島！':`${p.name} 勝出`;
  $('#endText').textContent=game.cappedOut?`輪次上限（${game.roundCap} 輪）到！${p.name} 以 ${totalScore(game,game.winner)} 分（最高）封王。`:`經過 ${game.round} 輪，${p.name} 率先取得 ${totalScore(game,game.winner)} 勝利點。`;
  $('#playAgain').textContent='再玩一次';$('#playAgain').onclick=()=>location.reload();
  presentEnd()
}
// 顯示結算畫面；若剛放棄咗要直接返主頁，就唔開畫面，直接 reload
function presentEnd(){if(exitHomeAfterEnd){exitHomeAfterEnd=false;location.reload();return}if(!$('#endDialog').open)$('#endDialog').showModal()}
// 放棄本場：當最後一名完成本站，然後返主頁
function retireRace(){
  if(!game||game.winner!==null||setup||!(leagueActive||rallyActive))return;
  if(!window.confirm('確定放棄本場？你會以最後一名完成，然後返主頁。'))return;
  game.players[0].retired=true;game.cappedOut=true;           // 退賽：排最後、唔入場地紀錄
  const ord=finishOrder(game);game.winner=ord[0];game.phase='end';busy=false;mode=null;
  exitHomeAfterEnd=true;endHandled=false;showEnd();           // 正常結算（人類排尾 0 分、更新總榜）後自動返主頁
}
/* ---- 季後賽（前 8 名大獎盃）---- */
function enterPlayoff(){
  league.drivers.forEach(d=>d.wonLast=false);            // 季後賽唔帶常規賽扣分
  const seed=standingsSorted().slice(0,8).map(d=>d.i);   // 前 8 車手（種子序＝常規賽名次）
  league.playoff={seeds:seed,semiResult:null,semiScore:null,finalists:null,finalResult:null,finalScore:null,finalRounds:null,finalCapped:false,finalWinner:null,finalReplayed:false,champion:null};
}
const stageName=st=>st==='final'?'總決賽':'半決賽（8 強超級大混戰）';
// 季後賽種子優勢：常規前 4 半決賽帶 1 勝利點；前 2 頭兩輪各多一次擲骰
function seedStartVP(di){const r=league.playoff.seeds.indexOf(di);return((r>=0&&r<4)?1:0)+((league.drivers[di]&&league.drivers[di].rallyTop4)?1:0)}  // 常規前4 +1；拉力盃前4 再 +1
function seedEarly(di){const r=league.playoff.seeds.indexOf(di);return(r>=0&&r<2)?2:0}
// headless 模擬一場季後賽（N 人），回傳 {order:[driverIdx…], scores:[對應分數…]}
function simRacePlayoff(parts,shape,withSeedAdv){
  const names=parts.map(di=>league.drivers[di].name),colors=parts.map(di=>league.drivers[di].color),
    strengths=parts.map(di=>league.drivers[di].strength),personas=parts.map(di=>league.drivers[di].persona||'balanced'),
    bonusRes=parts.map(di=>bonusFor(league.drivers[di])),
    startVP=parts.map(di=>withSeedAdv?seedStartVP(di):0);
  const g=makeGame(Math.random,{axial:SHAPES[shape],names,colors,strengths,personas,bonusRes,startVP,weather:pickWeather('_final'),deckMul:shape==='mega'?MELEE_DECK:1});
  g.earlyLeft=withSeedAdv?parts.map(di=>seedEarly(di)):null;
  for(const id of gridOrder(g)){const vid=pickAiInitialSettlement(g,id);if(vid==null)continue;placeInitialSettlement(g,id,vid);const r=legalInitialRoads(g,id,vid);if(r.length)placeInitialRoad(g,id,r[Math.floor(Math.random()*r.length)])}
  g.phase='action';g.turn=0;let n=0;
  while(g.winner===null&&n<3000){for(let id=0;id<g.players.length&&g.winner===null;id++){aiTurn(g,id);if(g.earlyLeft&&g.earlyLeft[id]>0&&g.round<=2){turboRoll(g,id,Math.random);g.earlyLeft[id]--}}if(g.winner===null){g.round++;if(g.round>(g.roundCap||40)){capWinner(g);break}}n++}
  const ord=finishOrder(g);return{order:ord.map(k=>parts[k]),scores:ord.map(k=>totalScore(g,k)),capped:!!g.cappedOut,rounds:g.round,winner:(!g.cappedOut&&g.winner!=null)?parts[g.winner]:null};
}
function finalizeChampion(){league.done=true;driftRatings();archiveSeason();saveLeague()}
// 總決賽裁決：有人到 12 分 → 佢做冠軍；38 輪逼和 → 重賽；重賽都逼和 → 準決賽冠軍做總冠軍
function resolveFinal(P){
  if(!P.finalCapped){P.champion=(P.finalWinner!=null?P.finalWinner:P.finalResult[0]);finalizeChampion();return 'champ'}
  if(!P.finalReplayed){P.finalReplayed=true;P.finalResult=null;P.finalScore=null;P.finalCapped=false;P.finalWinner=null;P.finalRounds=null;saveLeague();return 'replay'}
  P.champion=P.semiResult[0];finalizeChampion();return 'semichamp';
}
// 推進季後賽：AI-only 嘅場即刻模擬；遇到人類嗰場就停低等出賽；全部完成就用加權定冠軍。
function playoffStagePending(){
  const P=league.playoff;
  if(P&&!P.seeds)enterPlayoff();                          // 舊格式存檔：重建新制
  if(!P.semiResult){                                     // 半決賽：8 強超級大混戰
    if(P.seeds.includes(0))return{stage:'semi',participants:P.seeds.slice()};
    const r=simRacePlayoff(P.seeds,'mega',true);P.semiResult=r.order;P.semiScore={};r.order.forEach((di,i)=>P.semiScore[di]=r.scores[i]);
  }
  if(!P.finalists)P.finalists=P.semiResult.slice(0,4);   // 半決賽前 4 入總決賽
  if(!P.finalResult){                                   // 總決賽：4 人，各從 0 分開始
    if(P.finalists.includes(0))return{stage:'final',participants:P.finalists.slice()};
    const r=simRacePlayoff(P.finalists,'big',false);P.finalResult=r.order;P.finalScore={};r.order.forEach((di,i)=>P.finalScore[di]=r.scores[i]);P.finalCapped=r.capped;P.finalWinner=r.winner;P.finalRounds=r.capped?null:r.rounds;
  }
  if(P.champion==null){const out=resolveFinal(P);if(out==='replay')return playoffStagePending();}  // 逼和 → 重賽
  return null;
}
function playPlayoffRace(pending){
  const others=pending.participants.filter(i=>i!==0);raceDrivers=[0,...others];
  const semi=pending.stage==='semi';
  initAudio();endHandled=false;prevArmy=null;prevRoad=null;prevPort=null;leagueActive=true;playoffStage=pending.stage;kitArmed=false;landArmed=false;reclaimVid=null;forceDesert=false;kitH={rs:0,rr:0,as:0,ar:0,rc:0,ac:0};humanPack=null;raceSprint=false;raceMelee=semi;aiKitDriver=null;aiKitLogEntry=null;humanKitEntry=null;raceCity=stageName(pending.stage);raceStation='季後賽';prevLeader=null;nearSaid=false;closeSaid=false;
  const opt=raceOpts(raceDrivers,false);deClash(opt);     // 季後賽：避免撞色
  opt.startVP=raceDrivers.map(di=>semi?seedStartVP(di):0); // 半決賽：常規前 4 帶 1 分；總決賽：全部 0
  const sk=semi?'mega':'big';
  raceWeather=pickWeather('_final');
  game=makeGame(undefined,{axial:SHAPES[sk],...opt,weather:raceWeather,deckMul:semi?MELEE_DECK:1});
  game.earlyLeft=semi?raceDrivers.map(di=>seedEarly(di)):null;   // 半決賽：常規前 2 頭兩輪各多擲一次
  game.wplan=buildWeatherPlan('_final',raceWeather,game.roundCap);game.wpi=0;
  game.players.forEach((p,k)=>p.seasonPts=league.drivers[raceDrivers[k]]?league.drivers[raceDrivers[k]].pts:0);
  $('#playerLabel').textContent=opt.names[0];$('#leagueDialog').close();beginSetup();
}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),1600)}
// 技能使用提示：中央 toast + 棋盤左上浮動（幾秒自動散、最多 3 條）+ 📜 全場記錄
let feedLog=[];
function logSkill(t,quiet){if(!quiet)toast(t);
  feedLog.push(t);if(feedLog.length>80)feedLog.shift();
  const f=$('#skillFeed');if(f){const d=document.createElement('div');d.textContent=t;f.appendChild(d);
    while(f.children.length>3)f.removeChild(f.firstChild);
    setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),420)},4500);}
  updateLogBtn()}
function clearFeed(){feedLog=[];const f=$('#skillFeed');if(f)f.innerHTML='';updateLogBtn()}
function updateLogBtn(){const b=$('#logBtn');if(b){b.hidden=feedLog.length===0;const c=$('#logCount');if(c)c.textContent=feedLog.length}}
function renderStatus(){const el=$('#statusBody');if(!el||!game)return;
  const ord=game.players.map(p=>p.id).sort((a,b)=>((game.players[a].retired?1:0)-(game.players[b].retired?1:0))||totalScore(game,b)-totalScore(game,a));
  const dem=id=>id===0?(game.kitLeftHuman||0):((game.rallyKit&&game.rallyKit[id])||0);
  const lnd=id=>id===0?(game.landLeftHuman||0):((game.rallyLand&&game.rallyLand[id])||0);
  const tur=id=>(game.turboLeft&&game.turboLeft[id])||0,lea=id=>game.players[id].leaseLeft||0,rai=id=>(game.raidLeft&&game.raidLeft[id])||0;
  el.innerHTML=`<div class="st-h"><span class="st-nm">車隊</span><b>分</b><span>⚡</span><span>💣</span><span>🏝</span><span>🤝</span><span>🏴</span></div>`+
    ord.map((id,i)=>{const rt=game.players[id].retired,lo=game.players[id].leasedOut||0,king=game.topLessor===id;return `<div class="st-row${id===0?' me':''}${rt?' out':''}"><span class="st-nm"><i>${rt?'⛔':i+1}</i><span class="dot" style="background:${cssPaint(game.players[id])}"></span>${game.players[id].name}${king?' 🏠':''}${lo>0?`<small class="lo">放租${lo}</small>`:''}</span><b>${rt?'—':totalScore(game,id)}</b><span>${rt?'—':tur(id)}</span><span>${rt?'—':dem(id)}</span><span>${rt?'—':lnd(id)}</span><span>${rt?'—':lea(id)}</span><span>${rt?'—':rai(id)}</span></div>`}).join('')+`<div class="st-foot">🏠 放租王：放租 ${RALLY_CFG.lessorMin} 次或以上、最多者得，+2 分</div>`}
function openLog(){const el=$('#logList');if(el)el.innerHTML=feedLog.length?feedLog.slice().reverse().map(x=>`<div class="logrow">${x}</div>`).join(''):'<p style="text-align:center;color:#8aa">仲未有技能使用紀錄</p>';$('#logDialog').showModal()}

/* ============ 日文實況旁述（免費・瀏覽器語音）============ */
let commentaryOn=(localStorage.getItem('frontier-commentary')??'1')==='1',jaVoice=null,raceCity='',raceStation='',raceWeather='clear',raceSprint=false,raceMelee=false,exitHomeAfterEnd=false,prevLeader=null,nearSaid=false,closeSaid=false;
let _spkUnlocked=false;
function pickJaVoice(){try{const vs=window.speechSynthesis.getVoices();jaVoice=vs.find(v=>/^ja/i.test(v.lang))||vs.find(v=>/japan|日本|Kyoko|Otoya|Hattori|O-ren/i.test(v.name))||null}catch{}}
if(typeof window!=='undefined'&&window.speechSynthesis){pickJaVoice();window.speechSynthesis.onvoiceschanged=pickJaVoice}
function unlockSpeech(){try{if(_spkUnlocked||typeof window==='undefined'||!window.speechSynthesis)return;_spkUnlocked=true;window.speechSynthesis.resume();const u=new SpeechSynthesisUtterance(' ');u.volume=0;window.speechSynthesis.speak(u)}catch{}}   // iOS：喺首次用戶互動暖身解鎖語音
// 車廠名日文假名讀音（令語音旁述唔會逐個字母串讀）
const NAME_KANA={Toyota:'トヨタ',Mercedes:'メルセデス',BMW:'ビーエムダブリュー',Volkswagen:'フォルクスワーゲン',Ford:'フォード',Honda:'ホンダ',Nissan:'ニッサン',Hyundai:'ヒュンダイ',Audi:'アウディ',Porsche:'ポルシェ',Ferrari:'フェラーリ',Mazda:'マツダ',Subaru:'スバル',Kia:'キア',Volvo:'ボルボ',Peugeot:'プジョー',Renault:'ルノー',Chevrolet:'シボレー',Tesla:'テスラ'};
function kanaize(t){let s=t;for(const en in NAME_KANA)s=s.split(en).join(NAME_KANA[en]);return s}
// 旁述隊列：一句（字幕＋語音）講完先到下一句，句子唔會被下一次事件斬斷；塞車就掉走舊嘅低優先句追上節奏
let _cQ=[],_cBusy=false;
function _cClear(){_cQ=[];_cBusy=false;try{if(typeof window!=='undefined'&&window.speechSynthesis)window.speechSynthesis.cancel()}catch{}}
function _cPump(){
  if(_cBusy||!_cQ.length)return;
  const it=_cQ.shift();_cBusy=true;showComment(it.text);
  let fired=false;const done=()=>{if(fired)return;fired=true;if(!_cBusy)return;_cBusy=false;setTimeout(_cPump,150)};
  let voiced=false;
  try{if(commentaryOn&&typeof window!=='undefined'&&window.speechSynthesis){
    try{window.speechSynthesis.resume()}catch{}                                        // iOS：解除自動暫停（無聲主因）
    if(!jaVoice)pickJaVoice();
    const u=new SpeechSynthesisUtterance(kanaize(it.text));u.lang='ja-JP';if(jaVoice)u.voice=jaVoice;u.rate=it.rate||0.95;u.pitch=1.08;u.onend=done;u.onerror=done;
    window.speechSynthesis.speak(u);voiced=true;
    setTimeout(done,Math.min(10000,2000+it.text.length*150));                           // 看門狗：onend 唔 fire（iOS）都唔會卡死隊列
  }}catch{}
  if(!voiced)setTimeout(done,Math.min(4200,1100+it.text.length*65));   // 冇語音：用估算時長讓字幕行完
}
function enqueueComment(text,opts={}){
  if(!text||!commentaryOn)return;const{priority=0,rate=0.95,interrupt=false}=opts;
  if(interrupt){_cClear();_cQ.push({text,priority,rate});_cPump();return}
  if(_cQ.length>=2){_cQ=_cQ.filter(x=>x.priority>=1);if(_cQ.length>=3)_cQ.shift()}  // 塞車：淨留重要句，用短嘅過度追上
  _cQ.push({text,priority,rate});_cPump();
}
function speakJa(t){enqueueComment(t)}   // 向後兼容
function showComment(t){const el=$('#commentary');if(!el)return;el.textContent='🎙 '+t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),4600)}
const _lastCat={};
function pick(cat,arr){if(!arr||!arr.length)return'';let i=Math.floor(Math.random()*arr.length);if(arr.length>1&&i===_lastCat[cat])i=(i+1)%arr.length;_lastCat[cat]=i;return arr[i]}
function fillC(t,ctx){return t.replace(/\{(\w+)\}/g,(_,k)=>ctx[k]!=null?ctx[k]:'')}
// 超級拉力盃專屬旁述：更癲、生存淘汰賽氛圍（拉力賽時優先用，其餘類別 fallback 返一般 LINES）
const LINES_RALLY={
 start:[
  '超級ラリーカップ、ここに開幕ッ！１０台のマシンが火花を散らす頂上決戦だァ！',
  'サバイバルラリー、スタート！脱落・徴税・強奪…何でもありの死闘が始まる！',
  '聖域なき超級ラリー！全チーム、アクセル全開ェ、ここはタフな消耗戦だ！',
  'さあ運命の超級ラリー！勝ち抜くのは一台のみ、総力戦の火蓋が切られた！'],
 rollBig:[
  '{num}ッ！特別ステージで大量補給、一気にタイムを削るぞォ！',
  'ビッグナンバー{num}！このラリーでこれは効く、ライバルを突き放せ！',
  '{num}来たァ！怒涛の生産ラッシュ、{n}が牙を剥く！'],
 rollMid:[
  '{num}。長丁場のラリー、ここは燃料温存で手堅く刻む。',
  '{num}か。消耗戦だけに、一つ一つの補給が命綱です。'],
 rollSmall:[
  '{num}…サバイバルラリーで補給ゼロは痛恨だ、耐えろ{n}！',
  '渋い{num}。この過酷なラリー、ここが我慢のしどころ！'],
 robber7:[
  '魔の７ッ！このカオスなラリーで海賊とは、もう何が起きてもおかしくない！',
  'セブン！ただでさえ過酷なラリーが、さらに荒れ狂うゥ！'],
 steal:[
  '強奪ァ！{n}が{v}から資源をもぎ取った、ラリーは弱肉強食だ！',
  '容赦なし！{n}の一撃、{v}が泣きを見るゥ！'],
 lead:[
  '{n}がトップに立ったァ！だがこのラリー、徴税と脱落が待ち受ける、油断は禁物！',
  '首位は{n}！しかし超級ラリーに安全圏なし、いつ引きずり降ろされるか！'],
 nearwin:[
  '{n}、優勝目前ッ！超級ラリー制覇まであと一歩、スタンド総立ちだァ！',
  'あと一歩、{n}ッ！この死闘を制するのは誰だ、固唾を飲む展開ェ！']};
function commentary(cat,ctx={},chance=1,opts={}){if(!commentaryOn||!game)return;const pool=(rallyActive&&LINES_RALLY[cat])?LINES_RALLY[cat]:LINES[cat];if(!pool)return;if(Math.random()>chance)return;const line=fillC(pick(cat,pool),ctx);if(line)enqueueComment(line,opts)}
// 近況：由賽季數據砌一句
function formPhrase(di){
  if(!league||!league.drivers[di])return'';
  const d=league.drivers[di],rank=standingsSorted().findIndex(x=>x.i===di)+1;
  const recent=(league.roundLog||[]).slice(-3),wins=recent.filter(r=>r.teams.some(t=>t.d===di&&t.pos===0)).length;
  const bits=[];
  if(wins>=2)bits.push(`直近${recent.length}戦${wins}勝、絶好調！`);
  else if(rank===1)bits.push('総合首位を走る王者です！');
  else if(rank<=3)bits.push(`総合${rank}位、優勝争いの真っ只中！`);
  else if(rank>=15)bits.push('今季は下位に沈んでいますが、意地を見せられるか。');
  if(d.strength>=5)bits.push('名門中の名門、王者の風格。');
  else if(d.strength<=2)bits.push('資金難のチームですが、番狂わせなるか！');
  return bits.length?d.name+'、'+bits[Math.floor(Math.random()*bits.length)]:'';
}
function commentForm(di,chance=.5){if(!commentaryOn||Math.random()>chance)return;const p=formPhrase(di);if(p)enqueueComment(p)}
// 即場數據旁述：牌庫／道路／拆卸隊數／目前排名可得季分／拉力盃資格
function dataLine(){
  if(!game)return'';const o=[];
  if(game.deck){const dl=game.deck.length,rv=(rallyActive&&game.deckReserve)?game.deckReserve.length:0;o.push(`航海カードは残り${dl}枚${rv?`、さらに${rv}枚が後半解放を待っています`:''}！`)}
  {const ld=finishOrder(game)[0],sc=totalScore(game,ld),t=game.target||10;if(sc>0&&t-sc>0&&t-sc<=5)o.push(`首位${game.players[ld].name}、優勝まであと${t-sc}点！`)}
  {const alive=game.players.filter(p=>!p.retired);if(alive.length){const p=alive[Math.floor(Math.random()*alive.length)],cap=((game.pieces&&game.pieces.roads)||15)+(p.extraRoad||0),left=cap-p.roads;if(left>=0)o.push(`${p.name}が建設できる航路は残り${left}本です！`)}}
  if(league&&leagueActive){const k=league.drivers.filter(d=>d.kit===false).length;if(k>0)o.push(`今季これまで${k}チームが解体パックを切りました！`)}
  if(league&&leagueActive){const rank=standingsSorted().findIndex(x=>x.i===0)+1,pos=finishOrder(game).indexOf(0),tab=raceMelee?[5,3,2,1]:[3,1],gp=pos<0?0:(pos===0?tab[0]:(pos<tab.length?tab[pos]:0));
    if(gp>0)o.push(`${league.drivers[0].name}、今の${pos+1}位なら${gp}ポイント獲得です！`);
    if(!league.rallyPlayed){if(rank<=10)o.push(`${league.drivers[0].name}は総合${rank}位、ラリーカップ出場圏内をキープ！`);else o.push(`${league.drivers[0].name}は総合${rank}位、トップ10入りでラリーカップ出場権です！`)}
  }
  return o.length?o[Math.floor(Math.random()*o.length)]:'';
}
function commentData(chance=1){if(!commentaryOn||Math.random()>chance)return;const t=dataLine();if(t)enqueueComment(t,{priority:0})}
function commentRoll(nm,num){
  if(!commentaryOn)return;
  if(num===7){commentary('robber7',{n:nm},1,{priority:1});return}
  const cat=num>=9?'rollBig':num<=5?'rollSmall':'rollMid';
  commentary(cat,{n:nm,num},num===8||num===6?.55:.4);
  commentData(0.14);
}
const LINES={
 start:[
  'さあ、{city}グランプリ！開拓者たちの戦いが今、始まります！',
  '舞台は{city}！レース開始のゴングが鳴りました！',
  '{city}に着きました！各チーム、最高のスタートを狙います！',
  '観客の期待を背に、{city}ステージ、スタートです！',
  'エンジン全開！{city}での熱い一戦、まいりましょう！',
  '運命の{city}。ここでの一勝が、シーズンを大きく左右します！',
  '波の音が響く{city}。さあ、開拓レースの幕開けだ！'],
 grid:[
  'あなたはグリッド{rank}番手からのスタート。ここから巻き返せるか！',
  'ポールポジションを逃し、{rank}番グリッド。腕の見せどころです！',
  '{rank}番手発進。序盤の立ち回りが鍵を握ります！'],
 rollBig:[
  '{num}！大きい数字だ、資源がどっと流れ込みます！',
  'おおっと{num}！これは美味しい、生産ラッシュ！',
  '{num}が出た！{n}、笑いが止まらないぞ！',
  'ビッグナンバー{num}！島が一斉に動き出す！',
  '{num}！絶好の目、ここで一気に加速だ！',
  'さあ来た{num}！物資の雨が降り注ぐ！'],
 rollMid:[
  '{num}。手堅く資源を積み上げていきます。',
  '{num}が出ました。着実な一手ですね。',
  '{num}。悪くない、コツコツと差を詰めます。',
  '{num}か…可もなく不可もなく、といったところ。'],
 rollSmall:[
  'うーん{num}。渋い目が出てしまいました。',
  '{num}…これは厳しい、資源が動きません。',
  '小さい{num}。ここは我慢の時間帯です。',
  '{num}。恵まれない目、{n}にとっては痛い！'],
 robber7:[
  '７だァ！海賊の登場、盤面が凍りつく！',
  'セブン！これは荒れる、略奪の時間です！',
  'でました魔の７！誰かの物資が奪われる…！',
  '７！海賊船が動く、緊張が走ります！',
  '運命の７。手札の多いチーム、戦々恐々です！'],
 steal:[
  '略奪成功！{n}が{v}から資源をかすめ取った！',
  'やられた！{v}、目の前で一枚持っていかれる！',
  '海賊の一撃！{n}、ちゃっかり得をしました！'],
 build:[
  '{n}、新たな村を築いた！着実に領土拡大です！',
  'ナイスビルド！{n}の勢力がまた一つ増えました！',
  '{n}、開拓の一手！ポイントを積み上げる！'],
 city:[
  '村が都市に昇格！{n}、生産力が倍増だ！',
  '{n}、港町を建設！これは大きい、収入源が跳ね上がる！',
  '堂々の都市化！{n}、本気を見せてきました！'],
 longroad:[
  '最長交易路、{n}が奪取ォ！ボーナス２点、大きい！',
  'なんと{n}、最長ルート完成！道は正義だ！',
  '交易路の王者は{n}！陸路を制する者がレースを制す！'],
 army:[
  '騎士団の力！{n}、最大兵力の称号を掌握！',
  '{n}、騎士を集めに集めた！軍事力で２点ゲット！',
  '力こそパワー！{n}が最大騎士団の主に！'],
 demolish:[
  'なんということでしょう！{n}が解体キット炸裂、{v}の建物が消えた！',
  '衝撃の一撃！{n}、{v}の村を破壊ァ！これは荒れるぞ！',
  '容赦なし！{n}が{v}を狙い撃ち、解体だ！',
  'まさかの解体キット！{v}、まさかの被害に絶句！',
  '{n}、ここで奥の手！{v}の建設を叩き潰した！'],
 lead:[
  '順位が動いた！{n}がトップに躍り出たァ！',
  '{n}、ついに首位！観客総立ちです！',
  'リード交代！{n}が先頭に立ちました！',
  'これは展開が変わる、{n}が主導権を握った！'],
 nearwin:[
  '{n}、優勝まであと一歩！王手だ、王手がかかった！',
  'リーチ！{n}、次のポイントで決まるぞ！',
  '緊張の局面、{n}が優勝目前です！'],
 win:[
  'チェッカーフラッグ！{n}、{city}を制した！見事な勝利です！',
  'ウィナー、{n}！最後まで危なげない走りでした！',
  '勝ったァ！{n}、栄光のゴールへ飛び込んだ！',
  'ゴール！{n}の優勝です！素晴らしいレースでした！',
  '{n}、してやったり！{city}の勝者となりました！'],
 gossip:[
  '噂によると{n}、新型エンジンを投入したとか…真偽やいかに！',
  'ここだけの話、{n}のチーム内は今、和気あいあいだそうですよ。',
  'パドックの噂では、{n}に移籍のオファーが殺到しているとか。',
  '{n}のマシン、今朝の走行で好感触との情報が入っています。',
  '関係者曰く、{n}は今季、優勝を至上命令とされているようです。',
  '{n}のスポンサー、シーズン終盤に大型契約の噂も…目が離せません！'],
 comeback:[
  '{n}、下位に沈んでいますが、ここから怒涛の追い上げなるか！',
  '崖っぷちの{n}、意地のドライビングを見せられるか！',
  '{n}、失うものはない…思い切った戦略に出るぞ！',
  '苦しいシーズンの{n}、この一戦で流れを変えたい！'],
 pressure:[
  'ランキング首位の{n}、王者の重圧の中でどう戦うか！',
  '{n}、トップの座を守れるか…ライバルの猛追を受けています！',
  '首位{n}、ここで足をすくわれるわけにはいきません！',
  '視線を集める{n}、勝って当然と言われるプレッシャーの中で。'],
 close:[
  'なんという接戦！{n}と{n2}、譲らぬ首位争いだ！',
  'わずかな差！{n}と{n2}、火花散る攻防です！',
  '目が離せない！トップ争いは{n}と{n2}、大接戦！',
  'この一手で順位が入れ替わる、{n}対{n2}、痺れる展開！']
};
function commentWeather(){if(!commentaryOn||!game)return;const m={rain:'これは大雨！ウェットコンディションの戦いだ！タイヤ選択が明暗を分ける！',drought:'カラカラの乾燥地帯、農作物も家畜も苦しい…資源確保が鍵だ！',wind:'心地よい追い風！取引が有利に運びそうですよ！',clear:'雲ひとつない快晴！絶好のレース日和です！'}[raceWeather];if(m)enqueueComment(m,{priority:1})}
const _EX={
 weatherChange:['天候急変！{w}に変わったぞ！レース展開に影響必至！','おっと空模様が一変、{w}だ！','コンディションが動いた…{w}に切り替わりました！'],
 sprint:['これはスプリント戦だ！わずか{n}ラウンド、一気に点を稼げ！','短期決戦！{n}ラウンドしかない、スロースタートは命取りだ！','スプリント！{n}ラウンドで勝負が決まる、攻めあるのみ！'],
 volcano:['ドドドッ！火山が火を噴いた！盤上は大混乱だ！','噴火ァ！海賊が吹き飛ばされたぞ！','大地が揺れる…火山島の洗礼だ！'],
 rollBig:['{num}！ドーンと来た、資源が津波のように押し寄せる！','よっしゃ{num}！{n}、この波に乗れ！','{num}、大当たり！倉庫がパンパンだ！'],
 rollSmall:['またしても{num}…{n}、ツキに見放されたか。','{num}、静かな展開…嵐の前の静けさか。'],
 robber7:['出た必殺の７！さあ誰が泣きを見る！','７！盤上に激震が走ります！'],
 build:['{n}、コツコツと着実に！これぞ王道の開拓だ！','いい仕事だ{n}！布石が効いてくるぞ！'],
 city:['{n}、大都市が完成ォ！威風堂々です！','これは効く！{n}の都市化、地力が違う！'],
 longroad:['{n}の交易路、圧巻の長さだ！','道を極めし者、{n}！'],
 army:['{n}の騎士団、まさに鉄壁！','武力で黙らせる、{n}！'],
 demolish:['解体ァ！{n}が{v}の夢を打ち砕いた！','{n}、鬼の一手…{v}、言葉を失う！','これは遺恨が残るぞ、{n}が{v}を破壊！'],
 lead:['流れが変わった、{n}が最前線へ！','{n}、視界良好、独走の構えだ！'],
 win:['{n}、栄冠を掴んだァ！最高のフィニッシュ！','鳥肌モノのゴール、{n}の勝利！','{n}、歴史にその名を刻んだ！'],
 gossip:['{n}、深夜までマシン調整との情報も…執念です。','{n}のエース、絶好調をアピールしています。','小耳に挟みましたが、{n}、新スポンサーと交渉中とか。']};
for(const k in _EX)LINES[k]=(LINES[k]||[]).concat(_EX[k]);
// v5.2：再補一批簡短句（短促、實況感）
const _SHORT={
  rollBig:['{num}！大漁だ！','ドン！{num}！','よし{num}！','{num}、きた！','資源ラッシュ、{num}！'],
  rollMid:['{num}。','{num}、まずまず。','ふむ、{num}。','{num}ね。'],
  rollSmall:['{num}…渋い。','うーん{num}。','{num}、薄いなあ。','おっと{num}。'],
  robber7:['７！','海賊だ！','出た、７！','げっ、７！'],
  steal:['略奪！','頂いた！','{n}、ちゃっかり！'],
  build:['村、完成！','{n}、一手！','いいね、建設！','着々と。'],
  city:['都市化！','{n}、昇格だ！','デカい一手！'],
  longroad:['最長路、{n}！','道の王者だ！'],
  army:['騎士団、{n}！','武力制圧！'],
  demolish:['解体ァ！','{n}、破壊！','{v}、崩れた！','ドカン！'],
  lead:['首位交代、{n}！','{n}、前へ！','逆転だ！'],
  nearwin:['{n}、王手！','あと一歩、{n}！','リーチ！'],
  win:['優勝、{n}！','ゴール！{n}！','{n}、勝った！','フィニッシュ！'],
  weatherChange:['天候一変、{w}！','{w}に！','空が動いた、{w}！'],
  volcano:['噴火ァ！','ドドド…火山だ！','大地が揺れる！'],
};
for(const k in _SHORT)LINES[k]=(LINES[k]||[]).concat(_SHORT[k]);
// v5.3：諷刺・抵死・毒舌句
const _SNARK={
  rollSmall:['また{num}？サイコロ、壊れてませんか？','{num}…{n}、神に見放されたようです。','{num}。これはもう才能ですね、悪い意味で。','{num}、観客も苦笑いです。'],
  rollBig:['{num}！たまには良いこともあるんですね、{n}！','おっ{num}、まぐれ当たりか！','{num}！解説泣かせの大盤振る舞いだ！'],
  robber7:['７！誰かの計画が音を立てて崩れます。','７。泣く人、笑う人、人生模様です。','また７か、好きだねぇ。'],
  steal:['{n}、人のものほど美味しいようで。','略奪！{v}、顔が引きつってますよ。','{n}、堂々たる火事場泥棒です。'],
  demolish:['{n}、友達は多くなさそうですね。','無慈悲！{v}の努力が一瞬で粗大ゴミに。','{n}、これは恨み、買いましたね。','容赦なし。{v}、涙目です。'],
  nearwin:['{n}、ここまで来て転ばないでくださいよ？','王手。緊張で手が震えてなければいいですが。'],
  lead:['{n}が首位に。いつまで保つでしょうねぇ。','{n}トップ！油断して全部失うまでがお約束。'],
  build:['{n}、ようやく一手。長かったですね。','やっと建てた。考える時間、長すぎません？'],
  gossip:['{n}、強気の発言の割に結果が伴いませんね。','関係者曰く「{n}は口だけは一流」とのこと。','{n}、SNSのフォロワーだけは順調だそうです。','噂では{n}、作戦会議が昼寝だったとか。','{n}のスポンサー、そろそろ逃げ腰との情報も。'],
  win:['{n}、勝ちました。本人が一番驚いています。','優勝{n}！どうせ次は負けるんですけどね。'],
};
for(const k in _SNARK)LINES[k]=(LINES[k]||[]).concat(_SNARK[k]);


/* ---- 聯賽榜介面 ---- */
function renderStandingsPanel(){
  const rows=standingsSorted().map((d,idx)=>`<div class="strow${d.i===0?' me':''}"><b class="rk">${idx+1}</b><span class="nm"><span class="dot" style="background:${cssPaint(d)}"></span><span class="nmtxt">${d.name}</span><i class="st">${d.strength}★${d.strength>=4?RESICON[d.affinity]:''}</i>${heatOf(d)>0?`<i class="heat" title="連勝 ${d.winStreak} 場，被全場針對">🔥${heatOf(d)}</i>`:''}</span><span class="c">${d.wins}</span><span class="c">${(d.margin||0)>0?'+':''}${d.margin||0}</span><span class="c">${d.kit===false?'💣':''}</span><b class="pts">${d.pts}</b></div>`).join('');
  $('#standings').innerHTML=`<div class="strow head"><b class="rk">#</b><span class="nm">車手</span><span class="c">勝</span><span class="c">得失</span><span class="c">💣</span><b class="pts">分</b></div>`+rows;
}
let hubRound=-1;
function renderHub(){
  if(league.playoff){renderPlayoffHub();return;}
  if(hubRound!==league.round){hubRound=league.round;humanPack=null;humanKitCity=false;humanHeadStart=false}  // 新一站：重設技能包同特權選擇
  const [city,ly]=league.cities[league.round],quad=humanQuad(),opp=quad.filter(i=>i!==0).map(i=>`<span class="dchip" style="--dc:${league.drivers[i].color}"><span class="csw" style="background:${cssPaint(league.drivers[i])}"></span>${league.drivers[i].name} <i class="st">${'★'.repeat(league.drivers[i].strength)}${league.drivers[i].strength>=4?RESICON[league.drivers[i].affinity]:''}</i>${heatOf(league.drivers[i])>0?`<i class="heat">🔥${heatOf(league.drivers[i])}</i>`:''}<span class="kitflag">${league.drivers[i].planLand>=0?'🏝填海派':'💣拆卸派'}${league.drivers[i].kit?'':'·已用'}</span><span class="persona">${PERSONA_NAME[league.drivers[i].persona]||''}</span></span>`).join('');
  $('#leagueTitle').textContent=`第 ${league.round+1} / ${league.cities.length} 站`;
  $('#leagueSub').textContent=`${city}分站 · ${isMelee(league.round)?'⚔ 大混戰（6-7 隊・超大島・42 輪・前四 5/3/2/1）':SHAPE_NAME[ly]}`;
  $('#nextRace').innerHTML=`<div class="nr-city">🏁 ${city}</div><div class="nr-you"><span class="dchip you" style="--dc:${league.drivers[0].color}"><span class="csw" style="background:${cssPaint(league.drivers[0])}"></span>你：${league.drivers[0].name} <i class="st">${'★'.repeat(league.drivers[0].strength)}${league.drivers[0].strength>=4?RESICON[league.drivers[0].affinity]:''}</i></span></div><div class="nr-vs">對陣</div><div class="nr-opp">${opp}</div>`;
  {const meHeat=heatOf(league.drivers[0]),hotOpp=quad.filter(i=>i!==0&&heatOf(league.drivers[i])>0);
   if(meHeat>0)$('#nextRace').innerHTML+=`<div class="heat-note me">🔥 你已連勝 ${league.drivers[0].winStreak} 場！本站全場會特別針對你：起始資源 -${1+meHeat}、海盜同拆卸包更常搵你。再攞頭名針對會再升級，失落頭名即歸零。</div>`;
   if(hotOpp.length)$('#nextRace').innerHTML+=`<div class="heat-note">🔥 ${hotOpp.map(i=>league.drivers[i].name+'（連勝'+league.drivers[i].winStreak+'）').join('、')} 正值連勝，本站會被重點針對。</div>`;}
  $('#raceBtn').style.display='';$('#raceBtn').textContent='出賽 →';
  const me0=league.drivers[0],packs=[];
  if(me0.kit)packs.push(['kit','💣 拆卸包','拆 3 村 3 路（2 村 2 路要擲 7、1 村 1 路隨時；可拆 2 家，同一家最多 2 村）；代價：下站沙漠＋首輪停擺']);
  if(me0.resPack)packs.push(['res','📦 資源包','前 6 輪每輪 +1 '+LABELS[me0.affinity]+'；代價：下站起始資源 −2']);
  if(me0.turboPack)packs.push(['turbo','⚡ Turbo 包','10 輪後 5 次額外擲骰收資源；代價：下站起始資源 −2']);
  if(landEligible())packs.push(['land','🏝 填海','喺你島邊港口村莊旁嘅海面加一塊自選資源、自選骰點嘅地（對手亦可鋪路過嚟）；用咗即放棄拆卸包；代價：下站資源減半（唔使沙漠）']);
  let picker;
  if(packs.length){picker='<div class="packpick"><div class="pp-title">🎒 技能包（每站只可揀一個，成季每款限一站）</div>';
    picker+=`<button type="button" class="pp-opt${humanPack===null?' on':''}" data-pack="none">唔用</button>`;
    for(const[k,label,desc]of packs)picker+=`<button type="button" class="pp-opt${humanPack===k?' on':''}" data-pack="${k}">${label}<small>${desc}</small></button>`;
    if(humanPack==='kit')picker+=`<label class="pp-city"><input type="checkbox" id="kitCityChk"${humanKitCity?' checked':''}> 攻城模式：改拆 2 城（各 −2 分）+ 3 路（1 城 1 路要 7、1 城 2 路隨時；同一家最多 1 城）</label>`;
    picker+='</div>';
  }else picker='<div class="kit-used">🎒 你嘅技能包本季已用晒</div>';
  if(compVP(me0)>0)picker+=`<div class="comp-note">🆙 你連續包尾 ${me0.loseStreak} 場，本站帶 ${compVP(me0)} 分開局！一唔包尾即清零。</div>`;
  if(me0.strength>=5){const hl=me0.headLeft||0;
    if(hl>0)picker+=`<button type="button" id="headStartBtn" class="pp-opt headstart${humanHeadStart?' on':''}" style="margin-top:6px">🎯 五星特權：本站帶 1 分開始<small>${humanHeadStart?'✓ 已選用本站':'撳一下用喺今場'} · 本季仲剩 ${hl}/5 次</small></button>`;
    else picker+=`<div class="comp-note dim">🎯 五星特權「帶 1 分開始」本季 5 次已用晒。</div>`;}
  $('#nextRace').innerHTML+=picker;
  // 季中超級拉力盃入口（聯賽過半開放，限總榜前 10 名；一季一次）
  {const half=Math.floor(league.cities.length/2),myRank=standingsSorted().findIndex(d=>d.i===0)+1;
   if(league.rallyPlayed)$('#nextRace').innerHTML+=`<div class="cup-note">🏆 季中拉力盃已賽${league.rallyChampion?'：冠軍 '+league.rallyChampion:''}（頭 4 名準決賽 +1 分）</div>`;
   else if(league.round>=half){
     if(myRank<=10)$('#nextRace').innerHTML+=`<button type="button" id="rallyCupBtn" class="wide rallybtn" style="margin-top:8px">🏆 打季中超級拉力盃（前 10 名 · 10 隊混戰）</button>`;
     else $('#nextRace').innerHTML+=`<div class="cup-note">🏆 季中拉力盃開放緊，但淨限總榜前 10 名（你而家第 ${myRank}，追上去就玩到）。</div>`;
   }else $('#nextRace').innerHTML+=`<div class="cup-note dim">🏆 季中超級拉力盃將於聯賽過半（第 ${half+1} 站）開放畀前 10 名。</div>`;}
  $$('.pp-opt').forEach(b=>{if(b.id==='headStartBtn')return;b.onclick=()=>{const v=b.dataset.pack;humanPack=(v==='none')?null:v;if(humanPack!=='kit')humanKitCity=false;renderHub()}});
  {const hb=$('#headStartBtn');if(hb)hb.onclick=()=>{humanHeadStart=!humanHeadStart;renderHub()}}
  {const rcb=$('#rallyCupBtn');if(rcb)rcb.onclick=()=>{if(window.confirm('出戰季中超級拉力盃？\n\n• 前 10 名車隊、超大島、目標 30 分、持久戰\n• 全技能包多次用 + 換分／劫分／租借\n• 成績唔影響聯賽積分\n• 頭 4 名若打入季後賽準決賽，準決賽開局 +1 勝利點'))startRally()}}
  {const cc=$('#kitCityChk');if(cc)cc.onchange=()=>{humanKitCity=cc.checked}}
  renderStandingsPanel();
}
function renderPlayoffHub(){
  const P=league.playoff;if(P&&!P.seeds)enterPlayoff();
  const pend=playoffStagePending();saveLeague();
  const nm=i=>league.drivers[i].name;
  const chip=(i,cls)=>`<span class="dchip${i===0?' you':''}${cls||''}" style="--dc:${league.drivers[i].color}"><span class="csw" style="background:${cssPaint(league.drivers[i])}"></span>${nm(i)}</span>`;
  let html=`<div class="brk"><span class="brk-l">半決賽 · 8 強超級大混戰</span><div class="brk-c">${P.seeds.map((i,k)=>chip(i,(P.semiResult?(P.semiResult.indexOf(i)<4?' adv':''):(k<4?' seed':'')))).join('')}</div></div>`;
  if(P.finalists)html+=`<div class="brk"><span class="brk-l">總決賽 · 4 強（要攞 12 分封王；逼和重賽；重賽都逼和→準決賽冠軍）${P.finalReplayed&&P.champion==null?' · 🔁 重賽中':''}</span><div class="brk-c">${P.finalists.map(i=>chip(i,P.champion===i?' adv':'')).join('')}</div></div>`;
  $('#nextRace').innerHTML=`<div class="nr-city">🏆 季末大獎盃（前 8 強）</div>${html}`;
  if(P.champion!=null){$('#leagueTitle').textContent='大獎盃冠軍 🏆';$('#leagueSub').textContent=`${nm(P.champion)} 封王！`;$('#raceBtn').textContent='開新賽季';}
  else{$('#leagueTitle').textContent='季末大獎盃';$('#leagueSub').textContent=pend?`${stageName(pend.stage)}：輪到你出賽`:'季後賽進行中';$('#raceBtn').textContent=pend?`出賽（${stageName(pend.stage)}）→`:'繼續';}
  $('#raceBtn').style.display='';
  renderStandingsPanel();
}
function renderStats(){
  const dn=i=>league.drivers[i]?league.drivers[i].name:'?',dc=i=>league.drivers[i]?league.drivers[i].color:'#888';
  const log=(league&&league.roundLog)||[],kitByRound={},landByRound={};
  (league&&league.kitLog||[]).forEach(e=>{(kitByRound[e.round]=kitByRound[e.round]||new Set()).add(e.d)});
  (league&&league.landLog||[]).forEach(e=>{(landByRound[e.round]=landByRound[e.round]||new Set()).add(e.d)});
  const cell=(d,mark)=>`<span class="stcell${d===0?' me':''}"><span class="dot" style="background:${dc(d)}"></span>${dn(d)}${mark}</span>`;
  let h='<h3 class="tbl-title">本季 · 逐站逐場排名（💣拆卸包 · ⭐最速）</h3>';
  if(!log.length)h+='<div class="recrow"><span class="rc-hold none">仲未有完成嘅分站</span></div>';
  else h+=log.map(e=>{
    const kits=kitByRound[e.round]||new Set(),lands=landByRound[e.round]||new Set(),mk=(d,fast1st)=>`${kits.has(d)?'💣':''}${lands.has(d)?'🏝':''}${fast1st?'⭐':''}`;
    let body;
    if(e.races&&e.races.length){
      const R=e.races;
      const maxPos=Math.max(...R.map(rc=>rc.o.length));   // 大混戰每組可多過 4 隊
      let t='<div class="sttab-wrap"><table class="sttab matchtab"><tr><th></th>'+R.map((rc,i)=>`<th class="${rc.o.includes(0)?'mycol':''}">場${i+1}${rc.o.length>4?'⚔':''}${rc.fast?'⭐':''}</th>`).join('')+'</tr>';
      for(let pos=0;pos<maxPos;pos++){
        t+=`<tr><td class="rn">第${pos+1}名</td>`+R.map(rc=>{const d=rc.o[pos];return d==null?'<td class="mcell"></td>':`<td class="mcell${d===0?' me':''}${rc.o.includes(0)?' mycol':''}"><span class="dot" style="background:${dc(d)}"></span>${dn(d)}${kits.has(d)?'💣':''}${lands.has(d)?'🏝':''}</td>`}).join('')+'</tr>';
      }
      body=t+'</table></div>';
    }else if(e.teams){ // 舊格式：淨係總排名清單
      const ranked=[...e.teams].sort((a,b)=>b.pts-a.pts||a.pos-b.pos);
      body='<div class="stlist">'+ranked.map((tm,i)=>`<span class="stcell${tm.d===0?' me':''}">${i+1}. <span class="dot" style="background:${dc(tm.d)}"></span>${dn(tm.d)}${kits.has(tm.d)?'💣':''}${tm.pts?' +'+tm.pts:''}</span>`).join('')+'</div>';
    }else body='';
    const uses=((league&&league.kitLog)||[]).filter(k=>k.round===e.round);
    const useLine=uses.length?`<div class="kituse">💣 ${uses.map(k=>dn(k.d)+(k.to!=null?'→'+dn(k.to):'')).join(' · ')}</div>`:'';
    return `<div class="ststation"><div class="ststation-h">第 ${e.round} 站 · ${e.city}</div>${body}${useLine}</div>`}).join('');
  const hist=loadHistory();
  h+='<h3 class="tbl-title" style="margin-top:14px">往季 · 完整成績</h3>';
  if(!hist.length)h+='<div class="recrow"><span class="rc-hold none">尚未完成過賽季</span></div>';
  else{
    const hr=hist.slice().reverse();
    h+=`<div class="hy-hint">撳每年展開詳細（最新一季已展開）</div>`;
    h+=hr.map((se,idx)=>{
      const st=se.standings||se.top||[];
      const rows=st.map((d,i)=>`<tr class="${i===0?'champ':''}"><td class="rn">${i===0?'👑':i+1}</td><td><span class="dot" style="background:${d.color||'#888'}"></span>${d.name}</td><td class="pn">${d.pts}</td><td class="pn">${d.wins!=null?d.wins:''}</td><td class="pn mg">${d.margin!=null?(d.margin>0?'+':'')+d.margin:''}</td></tr>`).join('');
      const yr=se.year?se.year+' 賽季':'第 '+se.n+' 季';
      // 收起時：年份 · 🏆冠軍 · 🥈🥉季殿軍（細字）；取總決賽前三，否則總榜前三
      const pod=(se.finalTop4&&se.finalTop4.length>1)?se.finalTop4.slice(1,3):st.slice(1,3).map(d=>d.name);
      const podLine=pod.filter(Boolean).length?`<span class="hy-podium">${['🥈','🥉'].map((m,i)=>pod[i]?m+pod[i]:'').filter(Boolean).join(' ')}</span>`:'';
      const stN=se.stations?se.stations.length:null;
      const meta=[se.champRounds?`🏁 ${se.champRounds} 輪封王`:'',stN?`📋 ${stN} 站`:'',st.length?`🚗 ${st.length} 隊`:''].filter(Boolean).join('　');
      const metaLine=meta?`<div class="hy-rd">${meta}</div>`:'';
      const finalLine=(se.finalTop4&&se.finalTop4.length)?`<div class="fin4">總決賽 4 強：${se.finalTop4.map((nm,i)=>`${['🥇','🥈','🥉','④'][i]}${nm}`).join('　')}</div>`:'';
      return `<details class="histyear"${idx===0?' open':''}><summary class="hy-sum"><span class="hy-yr">${yr}</span><span class="hy-champ">🏆 ${se.champ}</span>${podLine}</summary><div class="hy-body">${metaLine}${finalLine}<table class="sttab histtab"><tr><th>#</th><th>車隊</th><th>分</th><th>勝</th><th>淨</th></tr>${rows}</table></div></details>`;
    }).join('');
  }
  // 超級拉力盃 · 歷屆冠軍（摺疊；季中盃賽，獨立於聯賽積分）
  const rally=loadRally();
  if(rally.champs&&rally.champs.length){
    const fast=rally.fastest?`<div class="hy-rd">🏁 最速封盃：${rally.fastest.name} · ${rally.fastest.rounds} 輪</div>`:'';
    const rows=rally.champs.map(c=>`<div class="rh-row"><span class="dot" style="background:${c.color||'#888'}"></span>${c.season?`<span class="rh-yr">${c.season}</span>`:''}<b class="rh-nm">${c.name}</b><small class="rh-rd">${c.rounds!=null?c.rounds+' 輪':'逼和'}</small></div>`).join('');
    h+=`<h3 class="tbl-title" style="margin-top:14px">🏆 超級拉力盃 · 歷屆冠軍</h3>`;
    h+=`<details class="histyear"><summary class="hy-sum"><span class="hy-yr">季中盃</span><span class="hy-champ">🏆 ${rally.champs[0].name}</span><span class="hy-podium">共 ${rally.champs.length} 屆</span></summary><div class="hy-body">${fast}<div class="rallyhist">${rows}</div></div></details>`;
  }
  $('#statsBody').innerHTML=h;
}
function renderRecords(){
  // 列出：當前賽季嘅站 + 城市池 + 特殊站 + 任何已有紀錄（唔理中英文名），去重
  const list=[...(league&&league.cities?league.cities:[]),...CITY_POOL,...SPECIAL_CITIES];
  for(const city of Object.keys(records))if(!list.some(c=>c[0]===city))list.push([city,'']);
  const seen=new Set();
  $('#recordsList').innerHTML=list.filter(([c])=>{if(seen.has(c))return false;seen.add(c);return true}).map(([city,ly])=>{const r=records[city];
    return `<div class="recrow"><span class="rc-city">${city}<small>${SHAPE_NAME[ly]||''}</small></span>`+
      (r?`<span class="rc-hold"><span class="dot" style="background:${r.color||'#888'}"></span>${r.name}</span><b class="rc-r">${r.rounds} 輪${r.score?` · ${r.score}分`:''}</b>`
        :`<span class="rc-hold none">未有紀錄</span><b class="rc-r">—</b>`)+`</div>`}).join('');
  {const n=timeoutRecordKeys().length,btn=$('#cleanRecords');if(btn){btn.hidden=n===0;btn.textContent=`🧹 清理 ${n} 條疑似逼和紀錄`}}
}
function renameTeam(){
  if(!league){toast('未有進行中嘅賽季');return}
  const oldName=uniName();
  const n=(window.prompt('新車隊名（最多 12 字）',league.drivers[0].name)||'').trim().slice(0,12);
  if(!n||n===oldName){if(n&&n===league.drivers[0].name)return;if(!n)return}
  if(n!==oldName&&localStorage.getItem(uniLKey(n))){if(!window.confirm('已經有個叫「'+n+'」嘅宇宙，改名會蓋過佢。繼續？'))return}
  league.drivers[0].name=n;
  try{const r=localStorage.getItem(uniRatKey(oldName)),h=localStorage.getItem(uniHistKey(oldName)),ra=localStorage.getItem(uniRallyKey(oldName));
    setActiveUni(n);                                          // 宇宙跟住改名
    if(r)localStorage.setItem(uniRatKey(n),r);if(h)localStorage.setItem(uniHistKey(n),h);if(ra)localStorage.setItem(uniRallyKey(n),ra);
    saveLeague();
    if(oldName!==n){localStorage.removeItem(uniLKey(oldName));localStorage.removeItem(uniRatKey(oldName));localStorage.removeItem(uniHistKey(oldName));localStorage.removeItem(uniRallyKey(oldName))}
  }catch{}
  $('#playerLabel').textContent=n;renderHub();toast('已改名（宇宙跟住改）：'+n);
}
// 開場畫面：列出已存在嘅平行宇宙，撳一下即續玩
function renderUniList(){const host=$('#uniList');if(!host)return;const us=listUniverses();
  if(!us.length){host.innerHTML='';host.hidden=true;return}
  host.hidden=false;
  host.innerHTML='<div class="uni-title">🌌 你嘅賽季（換名字＝另一個平行宇宙，互不覆蓋）</div>'+us.map(u=>`<button type="button" class="uni-chip${u.name===activeUni?' on':''}" data-uni="${encodeURIComponent(u.name)}"><b>${escHtml(u.name)}</b><small>${u.season} 季 · ${u.champ?'🏆 完季':'第 '+u.round+'/'+u.total+' 站'}</small></button>`).join('');
  host.querySelectorAll('.uni-chip').forEach(b=>b.onclick=()=>{const nm=decodeURIComponent(b.dataset.uni);const el=$('#playerName');if(el)el.value=nm;openLeague()});}
function backupPayload(){return JSON.stringify({app:'frontier-isles',v:1,at:new Date().toISOString(),league,records,ratings:loadRatings()})}
function openBackup(){$('#backupText').value=league?backupPayload():'（未有進行中嘅賽季）';$('#backupDialog').showModal()}
function copyBackup(){const t=$('#backupText').value;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(t).then(()=>toast('已複製到剪貼簿')).catch(()=>{$('#backupText').removeAttribute('readonly');$('#backupText').select();toast('請手動長按複製')});else{$('#backupText').removeAttribute('readonly');$('#backupText').select();toast('請手動複製')}}
function downloadBackup(){try{const blob=new Blob([$('#backupText').value],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='frontier-league-backup.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('已下載備份檔')}catch{toast('下載失敗，請改用複製')}}
function importBackup(){
  $('#backupText').removeAttribute('readonly');
  let data;try{data=JSON.parse($('#backupText').value)}catch{toast('格式唔啱，貼漏咗？');return}
  const L=migrateLeague(data.league||data);         // 支援直接貼 league 或整個備份
  if(!L){toast('唔係有效嘅賽季存檔');return}
  league=L;setActiveUni((L.drivers&&L.drivers[0]&&L.drivers[0].name)||uniName());saveLeague();
  if(data.records){records=data.records;saveRecords()}
  if(data.ratings)saveRatings(data.ratings);
  $('#backupDialog').close();toast('已還原賽季！');renderHub();
}
function openLeague(){initAudio();
  const nm=$('#playerName').value.trim()||'珊瑚拓荒團';
  setActiveUni(nm);                                                      // 名字＝宇宙
  const saved=loadLeague(nm);
  if(saved&&saved.drivers&&saved.schedule&&saved.cities){league=saved;saveLeague()}   // 呢個名已有賽季 → 續玩
  else{league=newLeague(nm,pickedColor,pickedStyle,pickedAlt);saveLeague()}             // 新名 → 開新平行宇宙
  $('#startDialog').close();renderHub();$('#leagueDialog').showModal()
}
function playLeagueRace(){
  const quad=humanQuad(),others=quad.filter(i=>i!==0);
  raceDrivers=[0,...others];
  const me0=league.drivers[0],ri=league.round,lastRound=ri===league.cities.length-1;
  // 驗證玩家揀嘅技能包仲用得（資格喺 UI 已限制，呢度兜底）
  if(humanPack==='kit'&&!me0.kit)humanPack=null;
  if(humanPack==='res'&&!me0.resPack)humanPack=null;
  if(humanPack==='turbo'&&!me0.turboPack)humanPack=null;
  if(humanPack==='land'&&!landEligible())humanPack=null;
  const useKit=humanPack==='kit',useLand=humanPack==='land';
  const prevDesert=!!me0.desertNext,prevSkip=!!me0.skipNext,prevHalf=!!me0.halfNext; // 上站種落嘅沙漠 / 首輪停擺 / 填海資源減半
  const opt=raceOpts(raceDrivers,true);deClash(opt);  // 讀今站 penalties(含輕代價) + startVP(含五星帶分) + 避免撞色
  if(humanHeadStart&&me0.strength>=5&&(me0.headLeft||0)>0){me0.headLeft--;humanHeadStart=false;toast('🎯 五星特權：本站帶 1 分開始！本季仲剩 '+me0.headLeft+'/5')}
  raceDrivers.forEach(di=>{league.drivers[di].lightNext=0});       // 消耗今站輕代價
  const half=raceDrivers.map(di=>!!league.drivers[di].desertNext||!!league.drivers[di].halfNext); // 今站沙漠或填海減半（人類同對手）
  raceDrivers.forEach(di=>{league.drivers[di].desertNext=false;league.drivers[di].skipNext=false;league.drivers[di].halfNext=false});  // 消耗今站沙漠/停擺/減半
  const desertNow=prevDesert||(useKit&&lastRound);    // 人類今場是否沙漠開局
  half[0]=desertNow||prevHalf;                        // 填海代價：資源減半（但唔使沙漠擺位）
  const modes=activatePacks(raceDrivers,ri,league.cities[ri][0]);  // 今站用包 → 扣可用 + 種下站代價 + log
  if(useKit){if(!lastRound){me0.desertNext=true;me0.skipNext=true}humanKitEntry={d:0,city:league.cities[ri][0],round:ri+1,to:null};league.kitLog=league.kitLog||[];league.kitLog.push(humanKitEntry)}else humanKitEntry=null;
  if(useLand){me0.kit=false;if(!lastRound)me0.halfNext=true}      // 填海：放棄拆卸包；下站資源減半
  landArmed=useLand;reclaimVid=null;
  setupHumanKit(useKit,humanKitCity);                 // 人類拆卸電量
  kitArmed=useKit;aiKitDriver=null;aiKitSettleLeft=false;aiKitRoadLeft=false;aiKitLogEntry=null;
  raceCity=league.cities[ri][0];raceStation=`第 ${ri+1}/${league.cities.length} 站`;prevLeader=null;nearSaid=false;closeSaid=false;
  forceDesert=desertNow;
  saveLeague();                                       // 即刻持久化，避免中途離開再入重複觸發代價
  initAudio();endHandled=false;prevArmy=null;prevRoad=null;prevPort=null;leagueActive=true;playoffStage=null;
  const melee=isMelee(ri),sk=melee?'mega':league.cities[ri][1],theCity=league.cities[ri][0];raceWeather=pickWeather(theCity);
  raceSprint=isSprint(ri);raceMelee=melee;const theCap=stationCap(ri);
  game=makeGame(undefined,{axial:SHAPES[sk],...opt,halfStart:half,weather:raceWeather,gold:!melee&&sk==='gold',roundCap:theCap,deckMul:melee?MELEE_DECK:1});game.isVolcano=!melee&&sk==='volcano';game.wplan=buildWeatherPlan(theCity,raceWeather,theCap);game.wpi=0;
  applyGamePacks(game,raceDrivers,modes);             // 資源包偏好資源 / turbo 剩餘次數
  if(prevSkip)game.players[0].skipFirst=true;         // 拆卸代價：首輪停擺
  game.players.forEach((p,k)=>p.seasonPts=league.drivers[raceDrivers[k]]?league.drivers[raceDrivers[k]].pts:0);
  clearLive();$('#playerLabel').textContent=opt.names[0];$('#leagueDialog').close();beginSetup()
}
// 標準：3 村 3 路（2 村 2 路要擲 7、1 村 1 路隨時）；攻城：2 城 3 路（1 城 1 路要 7、1 城 2 路隨時）
function setupHumanKit(on,cityMode){kitHit={};kitH=on?(cityMode?{rs:0,rr:1,as:0,ar:2,rc:1,ac:1}:{rs:2,rr:2,as:1,ar:1,rc:0,ac:0}):{rs:0,rr:0,as:0,ar:0,rc:0,ac:0}}
function startExhibition(){
  initAudio();endHandled=false;leagueActive=false;playoffStage=null;prevArmy=null;prevRoad=null;kitArmed=false;landArmed=false;reclaimVid=null;forceDesert=false;kitH={rs:0,rr:0,as:0,ar:0,rc:0,ac:0};humanPack=null;aiKitDriver=null;raceCity=LAYOUT_NAME[mapChoice]||'開拓レース';raceStation='試玩';raceSprint=false;raceMelee=false;prevLeader=null;nearSaid=false;closeSaid=false;
  const nm=$('#playerName').value.trim()||'珊瑚拓荒團';
  const names=[nm,AI_NAMES[0],AI_NAMES[1],AI_NAMES[2]],colors=[pickedColor,AI_COLORS[0],AI_COLORS[1],AI_COLORS[2]],strengths=[humanTier,AI_STR[0],AI_STR[1],AI_STR[2]],affs=['grain',AI_AFFINITY[0],AI_AFFINITY[1],AI_AFFINITY[2]],personas=['balanced',AI_PERSONA[0],AI_PERSONA[1],AI_PERSONA[2]];
  const bonusRes=strengths.map((s,k)=>s>=4?{type:affs[k],amount:s>=5?2:1}:null);
  const styles=[pickedStyle,AI_STYLE[0],AI_STYLE[1],AI_STYLE[2]],alts=[pickedAlt,AI_ALT[0],AI_ALT[1],AI_ALT[2]];
  deClash({colors,styles,alts});raceWeather='clear';game=makeGame(undefined,{layout:mapChoice,names,colors,strengths,bonusRes,styles,alts,personas});
  clearLive();$('#playerLabel').textContent=nm;$('#startDialog').close();beginSetup()
}
/* ============ 超級拉力盃（聯賽季中盃：用聯賽車隊、前 10 名、成績唔計聯賽積分）============ */
function rallyEligible(){if(!league||league.playoff||league.rallyPlayed)return false;const half=Math.floor(league.cities.length/2);if(league.round<half)return false;return standingsSorted().slice(0,10).map(d=>d.i).includes(0)}
function startRally(exhibition=false){
  let opt,affinities,labelName;
  if(exhibition){                                                   // 試玩版：人類 + 9 隊 AI，無聯賽、唔記錄歷史
    const nm=$('#playerName').value.trim()||'珊瑚拓荒團',ai=[...Array(9).keys()];
    const names=[nm,...ai.map(i=>AI_NAMES[i])],colors=[pickedColor,...ai.map(i=>AI_COLORS[i])],strengths=[humanTier,...ai.map(i=>AI_STR[i])];
    const styles=[pickedStyle,...ai.map(i=>AI_STYLE[i])],alts=[pickedAlt,...ai.map(i=>AI_ALT[i])],personas=['balanced',...ai.map(i=>AI_PERSONA[i])];
    affinities=['grain',...ai.map(i=>AI_AFFINITY[i])];
    opt={names,colors,strengths,styles,alts,personas,bonusRes:strengths.map((s,k)=>s>=4?{type:affinities[k],amount:s>=5?2:1}:null)};
    deClash(opt);rallyDrivers=names.map((_,k)=>k);labelName=nm;rallyExhibition=true;
  }else{
    if(!league){toast('🏆 拉力盃要喺聯賽入面打');return}
    const top10=standingsSorted().slice(0,10).map(d=>d.i);
    if(!top10.includes(0)){toast('🏆 要打入總榜前 10 名先可以參加季中拉力盃');return}
    rallyDrivers=[0,...top10.filter(i=>i!==0)];                     // 人類第一，其餘 top10 車隊
    opt=raceOpts(rallyDrivers,false);deClash(opt);                  // 用聯賽車隊屬性，無墊底補償/熱度扣分（盃賽獨立）
    affinities=rallyDrivers.map(di=>league.drivers[di].affinity);labelName=league.drivers[0].name;rallyExhibition=false;
  }
  initAudio();endHandled=false;leagueActive=false;playoffStage=null;rallyActive=true;prevArmy=null;prevRoad=null;prevLessor=null;prevPort=null;
  forceDesert=false;humanPack=null;aiKitDriver=null;raceDrivers=null;raceSprint=false;raceMelee=false;prevLeader=null;nearSaid=false;closeSaid=false;humanKitEntry=null;reclaimVid=null;
  raceWeather='clear';raceCity='超級拉力盃';raceStation=(exhibition?'試玩 · ':'季中盃 · ')+`${rallyDrivers.length} 隊 · 領先4分即36封王/否則40`;
  game=makeGame(undefined,{axial:SHAPES.superisle,...opt,target:36,roundCap:128,pieces:{...RALLY_PIECES},deckMul:RALLY_DECK,rally:{...RALLY_CFG,tax:effectiveTax()}});
  game.players.forEach((p,k)=>{p.affinity=affinities[k];p.leaseLeft=RALLY_CFG.leaseUses});
  game.leases=[];
  {const nb=new Set(game.tiles.map(t=>t.q+','+t.r));  // 兩個內陸黃金地段（離海岸遠：六面都有鄰地）
   const inland=game.tiles.filter(t=>t.type!=='desert'&&[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]].every(([dq,dr])=>nb.has((t.q+dq)+','+(t.r+dr))));
   const pool=(inland.length>=2?inland:game.tiles.filter(t=>t.type!=='desert')).sort((a,b)=>(a.q*a.q+a.r*a.r)-(b.q*b.q+b.r*b.r));
   const h1=pool[0];let h2=null,bd=-1;for(const t of pool){if(t===h1)continue;const d=(t.q-h1.q)**2+(t.r-h1.r)**2;if(d>bd){bd=d;h2=t}}
   [h1,h2].forEach(h=>{if(h){h.type='gold';h.hub=true;h.num=8}});}
  game.tiles.forEach(t=>{t.zone=zoneOf(t)});game.wzones=WZ_NAMES.map(()=>pickZoneWeather());game.weatherNext=14+Math.floor(Math.random()*8);  // 區域天氣（稀疏變化）
  {const full=buildDeckN(105);game.deck=full.slice(0,55);game.deckReserve=full.slice(55)}  // 105 張牌庫：55 張開局、50 張 50 輪後釋放（第二輪累加成本制衡）
  game.turboLeft=game.players.map(()=>RALLY_CFG.turbo);
  game.rallyKit=game.players.map(()=>RALLY_CFG.kit);
  game.rallyLand=game.players.map(()=>RALLY_CFG.land);
  kitArmed=true;landArmed=true;kitHit={};kitH={rs:0,rr:0,as:RALLY_CFG.kit,ar:RALLY_CFG.kit,rc:0,ac:RALLY_CFG.kit};
  game.kitLeftHuman=RALLY_CFG.kit;game.landLeftHuman=RALLY_CFG.land;
  clearLive();if(!rallyExhibition)saveLeague();$('#playerLabel').textContent=labelName;
  (rallyExhibition?$('#startDialog'):$('#leagueDialog'))?.close();beginSetup()
}
/* ---- 拉力冠軍殿堂（獨立 localStorage，唔影響聯賽）---- */
// 改色揀色盤：列出全部可揀識別（你現用 + 各隊現有款 + 備用純色），揀邊個就同擁有者對調，確保唯一
function renderColorPicker(){const host=$('#colorPick2');if(!host||!league)return;const me=league.drivers[0];
  const meK=skinKey(me.color,me.style,me.alt),ownerOf={};
  league.drivers.forEach((d,idx)=>{if(idx===0)return;ownerOf[skinKey(d.color,d.style,d.alt)]=d.name});  // 邊個 AI 揸住邊個識別
  const items=SKINS.map(s=>({color:s.c,style:s.s,alt:s.a||null}));                                      // 成個固定 catalog 一定全部顯示 → 唔會有識別消失
  if(!items.some(it=>skinKey(it.color,it.style,it.alt)===meK))items.unshift({color:me.color,style:me.style||'solid',alt:me.alt||null});  // 人類若用緊自訂識別，都加埋入去
  host.innerHTML=items.map(it=>{const k=skinKey(it.color,it.style,it.alt),cur=k===meK,own=ownerOf[k];
    return `<button type="button" class="sw2${cur?' on':''}" data-color="${it.color}" data-style="${it.style}" data-alt="${it.alt||''}"><span class="sw2p" style="background:${cssPaint(it)}"></span><small>${cur?'你':(own||'備用')}</small></button>`}).join('');
}
function loadRally(){try{return JSON.parse(localStorage.getItem(uniRallyKey()))||{champs:[],fastest:null}}catch{return{champs:[],fastest:null}}}
function recordRally(champ,rounds){const d=loadRally();d.champs=d.champs||[];const season=2015+(loadHistory().length+1);d.champs.unshift({name:champ.name,color:champ.color,rounds,season,t:Date.now()});if(d.champs.length>30)d.champs.length=30;if(rounds!=null&&(!d.fastest||rounds<d.fastest.rounds))d.fastest={name:champ.name,color:champ.color,rounds};try{localStorage.setItem(uniRallyKey(),JSON.stringify(d))}catch{}}
function renderRallyHall(){const d=loadRally(),el=$('#rallyList');if(!el)return;
  if(!d.champs||!d.champs.length){el.innerHTML='<p style="text-align:center;color:#8aa">仲未有紀錄，去打一屆拉力賽先！</p>';return}
  const fast=d.fastest?`<div class="rec-fast">🏁 最速封王：<b>${d.fastest.name}</b> · ${d.fastest.rounds} 輪</div>`:'';
  el.innerHTML=fast+d.champs.map((c,i)=>`<div class="rec-row"><span class="dot" style="background:${c.color}"></span><b>${c.name}</b><small>${c.rounds!=null?c.rounds+' 輪':'逼和'}</small></div>`).join('')}

/* ============ 事件綁定 ============ */
const VERSION='5.80';{const v=document.getElementById('ver');if(v)v.textContent='v'+VERSION;const sv=document.getElementById('startVer');if(sv)sv.textContent='v'+VERSION;}
$('#exhibitBtn').onclick=startExhibition;
$('#rallyExhibitBtn')?.addEventListener('click',()=>startRally(true));
{const c=$('#commentaryChk');if(c){c.checked=commentaryOn;c.addEventListener('change',()=>{commentaryOn=c.checked;localStorage.setItem('frontier-commentary',commentaryOn?'1':'0');if(!commentaryOn)_cClear();else{_spkUnlocked=false;unlockSpeech()}})}}
$('#commentary')?.addEventListener('click',()=>setCommentary(!commentaryOn));
function setCommentary(on){commentaryOn=on;localStorage.setItem('frontier-commentary',on?'1':'0');const c=$('#commentaryChk');if(c)c.checked=on;const b=$('#commentaryBtn');if(b){b.textContent=on?'🎙':'🔕';b.classList.toggle('off',!on)}if(!on)_cClear();else{_spkUnlocked=false;unlockSpeech()}toast(on?'🎙 旁述開':'🔕 旁述關')}
$('#commentaryBtn')?.addEventListener('click',()=>setCommentary(!commentaryOn));
{const b=$('#commentaryBtn');if(b){b.textContent=commentaryOn?'🎙':'🔕';b.classList.toggle('off',!commentaryOn)}}
$('#leagueBtn').onclick=openLeague;
function renderStartColors(){const host=$('#colorPick');if(!host)return;
  host.innerHTML=SKINS.map((s,i)=>{const on=s.c===pickedColor&&(s.s||'solid')===(pickedStyle||'solid')&&(s.a||null)===(pickedAlt||null);
    return `<button type="button" class="sw${on?' on':''}" data-color="${s.c}" data-style="${s.s}" data-alt="${s.a||''}" title="${SKIN_NAME[i]}" style="background:${cssPaint({color:s.c,style:s.s,alt:s.a||null})}"></button>`}).join('');}
$('#colorPick')?.addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b)return;pickedColor=b.dataset.color;pickedStyle=b.dataset.style||'solid';pickedAlt=b.dataset.alt||null;$$('#colorPick [data-color]').forEach(x=>x.classList.toggle('on',x===b))});
$('#raceBtn')?.addEventListener('click',()=>{
  if(league.playoff){
    if(league.playoff.champion!=null){const me=league.drivers[0];league=newLeague(me.name,me.color,me.style,me.alt);saveLeague();renderHub()}
    else{const pend=playoffStagePending();if(pend)playPlayoffRace(pend);else renderHub()}
    return;
  }
  playLeagueRace();
});
$('#tierPick')?.addEventListener('click',e=>{const b=e.target.closest('[data-tier]');if(!b)return;humanTier=+b.dataset.tier;$$('#tierPick [data-tier]').forEach(x=>x.classList.toggle('on',x===b))});
$('#resetLeague')?.addEventListener('click',()=>{if(window.confirm('確定放棄「'+uniName()+'」呢個賽季？呢個宇宙嘅積分會清空（星級、歷史、場地紀錄唔會刪，其他宇宙唔受影響）。')){try{localStorage.removeItem(uniLKey());localStorage.removeItem(LIVEKEY)}catch{}league=null;$('#leagueDialog').close();renderUniList();$('#startDialog').showModal()}});
$('#recordsBtn')?.addEventListener('click',()=>{renderRecords();$('#recordsDialog').showModal()});
$('#closeRecords')?.addEventListener('click',()=>$('#recordsDialog').close());
$('#cleanRecords')?.addEventListener('click',cleanTimeoutRecords);
$('#backupBtn')?.addEventListener('click',openBackup);
$('#statsBtn')?.addEventListener('click',()=>{renderStats();$('#statsDialog').showModal()});
$('#closeStats')?.addEventListener('click',()=>$('#statsDialog').close());
$('#renameBtn')?.addEventListener('click',renameTeam);
$('#taxBtn')?.addEventListener('click',()=>{renderTaxPanel();$('#rulesDialog')?.close();$('#taxDialog').showModal()});
$('#closeTax')?.addEventListener('click',()=>$('#taxDialog').close());
$('#taxSave')?.addEventListener('click',()=>{saveTaxPanel();$('#taxDialog').close()});
$('#taxReset')?.addEventListener('click',()=>{saveTaxCfg({});renderTaxPanel();toast('⚙️ 已還原預設稅制')});
$('#colorBtn')?.addEventListener('click',()=>{if(league){renderColorPicker();$('#colorDialog').showModal()}});
$('#colorPick2')?.addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b||!league)return;
  const color=b.dataset.color,style=b.dataset.style||'solid',alt=b.dataset.alt||null,me=league.drivers[0];
  if(me.color===color&&(me.style||'solid')===style&&(me.alt||null)===alt){$('#colorDialog').close();return}
  const old={color:me.color,style:me.style||'solid',alt:me.alt||null};
  // 唯一識別：若有車隊已揸住呢個識別，同佢對調（佢接收你原本嗰個）
  const owner=league.drivers.find((d,idx)=>idx!==0&&d.color===color&&(d.style||'solid')===style&&(d.alt||null)===alt);
  if(owner){owner.color=old.color;owner.style=old.style;owner.alt=old.alt}
  me.color=color;me.style=style;me.alt=alt;
  saveLeague();$('#colorDialog').close();renderHub();toast(owner?`已同 ${owner.name} 對調識別`:'已換車隊識別')});
$('#closeColor')?.addEventListener('click',()=>$('#colorDialog').close());
$('#fileBackup')?.addEventListener('click',()=>$('#backupFile').click());
$('#backupFile')?.addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('#backupText').value=r.result;importBackup()};r.readAsText(f);e.target.value=''});
$('#closeBackup')?.addEventListener('click',()=>$('#backupDialog').close());
$('#copyBackup')?.addEventListener('click',copyBackup);
$('#dlBackup')?.addEventListener('click',downloadBackup);
$('#importBackup')?.addEventListener('click',importBackup);
$('#closeLeague')?.addEventListener('click',()=>{$('#leagueDialog').close();if(!game)$('#startDialog').showModal()});
$('#mapChoice')?.addEventListener('click',e=>{const b=e.target.closest('[data-map]');if(!b)return;mapChoice=b.dataset.map;$$('#mapChoice [data-map]').forEach(x=>x.classList.toggle('on',x===b))});
$('#rollBtn').onclick=humanRoll;
$('#endTurn').onclick=()=>{if(!busy&&game.phase==='action')endHumanTurn()};
$('#kitSkip').onclick=()=>{if(mode==='demo'){mode=null;game.log=demoAny?'收起拆卸，留返之後用。':'跳過拆卸，留返下個 7 再用。';render()}};
$('#turboBtn').onclick=humanTurbo;
$('#demoBtn').onclick=beginAnyDemolish;
$('#reclaimBtn').onclick=beginReclaim;
$('#confirmReclaim').onclick=doReclaim;
$('#exchangeBtn')?.addEventListener('click',()=>{if(!busy&&game&&game.phase==='action')humanExchange()});
$('#raidBtn')?.addEventListener('click',()=>{if(!busy&&game&&game.phase==='action')humanRaid()});
$('#leaseBtn')?.addEventListener('click',()=>{if(!busy&&game&&game.phase==='action')beginLease()});
$('#leaseOutBtn')?.addEventListener('click',()=>{if(!busy&&game&&game.phase==='action')beginLeaseOut()});
$('#merchantBtn')?.addEventListener('click',()=>{if(!busy&&game&&game.phase==='action')humanMerchant()});
$('#powerBtn')?.addEventListener('click',()=>{if(!busy&&game&&game.phase==='action')humanPower()});
$('#rallyBtn')?.addEventListener('click',startRally);
$('#logBtn')?.addEventListener('click',openLog);
$('#closeLog')?.addEventListener('click',()=>$('#logDialog').close());
$('#statusBtn')?.addEventListener('click',()=>{renderStatus();$('#statusDialog').showModal()});
$('#closeStatus')?.addEventListener('click',()=>$('#statusDialog').close());
$('#closeLease2')?.addEventListener('click',()=>$('#leaseDialog').close());
$('#rallyHallBtn')?.addEventListener('click',()=>{renderRallyHall();$('#rallyDialog').showModal()});
$('#closeRally')?.addEventListener('click',()=>$('#rallyDialog').close());
$('#gambleBtn')?.addEventListener('click',()=>{if(!busy&&game&&game.phase==='action')humanGamble()});
$('#confirmGamble').onclick=runGamble;
$('#cancelGamble').onclick=()=>$('#gambleDialog').close();
$('#closeGamble').onclick=()=>$('#gambleDialog').close();
$('#closeReclaim').onclick=()=>{$('#reclaimDialog').close()};
function closeDrawers(){$('#buildPanel')?.classList.remove('open');$('#skillPanel')?.classList.remove('open');const bg=$('#drawerBg');if(bg)bg.hidden=true}
function closePanel(){closeDrawers()}  // 向後兼容
function toggleDrawer(which){if(busy||!game)return;const b=$('#buildPanel'),s=$('#skillPanel'),bg=$('#drawerBg');
  const bo=which==='build'&&!b.classList.contains('open'),so=which==='skill'&&!s.classList.contains('open');
  b.classList.toggle('open',bo);s.classList.toggle('open',so);if(bg)bg.hidden=!(bo||so)}
$('#buildTab')?.addEventListener('click',()=>toggleDrawer('build'));
$('#skillTab')?.addEventListener('click',()=>toggleDrawer('skill'));
$('#buildX')?.addEventListener('click',closeDrawers);
$('#skillX')?.addEventListener('click',closeDrawers);
$('#drawerBg')?.addEventListener('click',closeDrawers);
$('#skillPanel')?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.classList.contains('drawer-x')&&!b.disabled)setTimeout(closeDrawers,0)});  // 㩒完技能收埋抽屜（露出棋盤瞄準）
$('#handBtn').onclick=()=>{if(!game||busy)return;closeDrawers();openHand()};
$$('[data-build]').forEach(b=>b.onclick=()=>{if(busy||game.phase!=='action'||blocked(game))return;mode=mode===b.dataset.build?null:b.dataset.build;closePanel();render()});
$('#cardBtn').onclick=()=>{if(busy||game.phase!=='action'||blocked(game))return;const c=drawCard(game,0);closePanel();render();if(c){sfx.card();toast(`抽到「${c}」航海卡`)}};
$('#tradeBtn').onclick=()=>{if(busy||game.phase!=='action'||blocked(game))return;closePanel();fillTrades();$('#tradeDialog').showModal()};
$('#confirmDiscard').onclick=confirmDiscardAction;
$('#closeHand').onclick=()=>$('#handDialog').close();
$('#closePlenty').onclick=()=>$('#plentyDialog').close();
$('#confirmPlenty').onclick=confirmPlentyAction;
$('#closeTrade').onclick=()=>$('#tradeDialog').close();
$('#confirmTrade').onclick=()=>{if(trade(game,0,$('#tradeFrom').value,$('#tradeTo').value)){sfx.coin();$('#tradeDialog').close();render()}};
$('#zoomIn').onclick=()=>zoom(.2);$('#zoomOut').onclick=()=>zoom(-.2);$('#zoomReset').onclick=()=>{scale=1;pan={x:0,y:0};zoom(0)};
let gesture=null,drag=null,dragged=false;
const _vp=$('#viewport'),_mm=()=>$('#mapMover');
// 兩指：同時縮放 + 平移（單指保持純點擊，唔會誤觸）
_vp.addEventListener('touchstart',e=>{
  if(e.touches.length===2){const[a,b]=e.touches;gesture={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),mx:(a.clientX+b.clientX)/2,my:(a.clientY+b.clientY)/2,sc:scale,px:pan.x,py:pan.y};_mm().style.transition='none'}
},{passive:false});
_vp.addEventListener('touchmove',e=>{
  if(e.touches.length===2&&gesture){const[a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),mx=(a.clientX+b.clientX)/2,my=(a.clientY+b.clientY)/2;
    scale=Math.max(.72,Math.min(2.4,gesture.sc*d/gesture.d));
    pan.x=gesture.px+(mx-gesture.mx);pan.y=gesture.py+(my-gesture.my);
    clampPan();applyTransform();$('#zoomValue').textContent=Math.round(scale*100)+'%';e.preventDefault()}
},{passive:false});
_vp.addEventListener('touchend',e=>{if(e.touches.length<2){gesture=null;_mm().style.transition=''}});
// 桌面：放大後滑鼠拖曳平移
_vp.addEventListener('mousedown',e=>{if(scale>1){drag={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y};dragged=false;_mm().style.transition='none';e.preventDefault()}});
window.addEventListener('mousemove',e=>{if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)dragged=true;pan.x=drag.px+dx;pan.y=drag.py+dy;clampPan();applyTransform()}});
window.addEventListener('mouseup',()=>{if(drag){drag=null;_mm().style.transition='';applyTransform()}});
$('#rulesBtn').onclick=()=>$('#rulesDialog').showModal();$('#closeRules').onclick=()=>$('#rulesDialog').close();
$('#soundBtn').onclick=()=>{muted=!muted;$('#soundBtn').textContent=muted?'🔇':'🔊';if(!muted)initAudio()};
$('#retireBtn').onclick=retireRace;
$('#newGameBtn').onclick=$('#playAgain').onclick=()=>location.reload();
$('#exitHome').onclick=()=>location.reload();   // 每站完成後退出返主頁
migrateToUniverses();                                   // 舊存檔搬入「以當時車隊名命名」嘅宇宙
if(activeUni){const el=$('#playerName');if(el)el.value=activeUni}   // 開場預填返上次玩嘅宇宙名
renderStartColors();renderUniList();
if(!restoreLive())$('#startDialog').showModal();
