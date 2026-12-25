'use strict';
const $ = id => document.getElementById(id);
const ui = Object.fromEntries(['video','viewfinder','placeholder','cameraState','cameraButton','captureButton','stopButton','countdown','flash','filters','frames','strip','progress','timers','layouts','captionInput','dateToggle','stickers','borders','downloadButton','resetButton','status','year','themeButton','soundToggle','uploadButton','uploadInput','photoEditor','photoSlots','individualControls','editFilter','brightness','brightnessValue','rotateButton','flipButton','undoEdit','replaceButton','replaceInput','gifButton','stripSurface','stickerOutline','stickerCategories','stickerStatus','stickerClear','stripThemes','customColor','stickerHandles','handleRemove','handleRotate','handleResize','stickerUndo','stickerRedo','stickerSearch','stickerSearchClear','stickerEmpty','editorDialog','editorColumn','closeEditor','openEditor','newSession','captureProgress','captureDots','editorStatus','stylePane','stickerPane','scrapbookPane'].map(id => [id,$(id)]));
const TOTAL = 4, WIDTH = 800, HEIGHT = 600;
const filters = {normal:'none',mono:'grayscale(100%)',vintage:'sepia(55%) contrast(90%) saturate(85%)',warm:'sepia(20%) saturate(135%) brightness(105%)'};
const frames = {cream:['#fff8e8','Cream'],white:['#ffffff','White'],pink:['#f4b9c5','Blush'],rose:['#e9a1a9','Rose'],peach:['#ffd3b5','Peach'],butter:['#f9e79a','Butter'],green:['#bdd5b8','Sage'],mint:['#c4ebd9','Mint'],blue:['#c5dff5','Sky'],lavender:['#d9c8f3','Lavender'],lilac:['#eee1f6','Lilac'],mocha:['#c6a58d','Mocha'],red:['#9e263b','Cherry red'],forest:['#184d39','Pine'],navy:['#253b63','Midnight'],black:['#292820','Black'],plum:['#603c66','Plum'],teal:['#267d80','Teal'],custom:['#fff8e8','Custom']};
const themes={plain:{name:'Solid',color:'cream',pattern:'none',border:'plain',mark:'✳',accent:'#bba98e'}, strawberry:{name:'Strawberry milk',color:'pink',pattern:'berries',border:'plain',mark:'♡',accent:'#a94558'}, gingham:{name:'Picnic gingham',color:'cream',pattern:'gingham',border:'double',mark:'✿',accent:'#b95d68'}, hearts:{name:'Love letters',color:'rose',pattern:'hearts',border:'dotted',mark:'♡',accent:'#9b3957'}, cloud:{name:'Cloud nine',color:'blue',pattern:'clouds',border:'plain',mark:'☁',accent:'#537ca0'}, lavender:{name:'Lilac garden',color:'lavender',pattern:'flowers',border:'double',mark:'✿',accent:'#78549d'}, matcha:{name:'Matcha club',color:'green',pattern:'dots',border:'dotted',mark:'✿',accent:'#416a4c'}, midnight:{name:'Starry night',color:'navy',pattern:'stars',border:'plain',mark:'★',accent:'#f8df9b'}, vintage:{name:'Vintage film',color:'mocha',pattern:'film',border:'double',mark:'✦',accent:'#674332'}, christmas:{name:'Christmas cheer',color:'forest',pattern:'christmas',border:'double',mark:'❄',accent:'#f9d9a6'}, candy:{name:'Candy cane',color:'cream',pattern:'candy',border:'plain',mark:'❄',accent:'#b52b43'}, winter:{name:'Snow day',color:'blue',pattern:'snow',border:'dotted',mark:'❄',accent:'#42759b'}};
let stripTheme='plain';
function inkFor(hex){const c=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]>.179?'#17171a':'#ffffff';}
function refreshFrameControls(){choose(ui.frames,ui.frames.querySelector(`[data-frame="${frame}"]`));ui.customColor.value=frames[frame][0];choose(ui.stripThemes,ui.stripThemes.querySelector(`[data-theme-preset="${stripTheme}"]`));choose(ui.borders,ui.borders.querySelector(`[data-border="${border}"]`));}
function setupStripStyles(){
  Object.entries(frames).filter(([key])=>key!=='custom').forEach(([key,[color,name]])=>{const b=document.createElement('button');b.className='swatch';b.dataset.frame=key;b.style.background=color;b.title=name;b.setAttribute('aria-label',name);ui.frames.append(b);});
  Object.entries(themes).forEach(([key,t])=>{const b=document.createElement('button');b.className='theme-tile';b.dataset.themePreset=key;const sample=document.createElement('canvas');sample.width=120;sample.height=55;sample.setAttribute('aria-hidden','true');const ctx=sample.getContext('2d');drawTheme(ctx,120,55,frames[t.color][0],t, .23);const label=document.createElement('span');label.textContent=t.name;b.append(sample,label);ui.stripThemes.append(b);});
  refreshFrameControls();
}
const layouts={classic:[1,4],grid:[2,2],wide:[4,1]};
let timer=3, layout='classic', border='plain';
let stream = null, opening = false, running = false, photos = [], filter = 'normal', frame = 'cream', sessionId = 0, cameraId = 0, sessionDate = null;
let selected=0, importing=false, audioContext=null, editorPane='style', sessionSource=null;
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
function message(text){ui.status.textContent=text;if(ui.editorDialog.open)ui.editorStatus.textContent=text;}
function setEditorPane(pane){if(pane!=='scrapbook')setDrawing(false);editorPane=pane;ui.scrapbookPane.hidden=pane!=='scrapbook';ui.stylePane.hidden=pane!=='style';ui.stickerPane.hidden=pane!=='stickers';ui.photoEditor.hidden=pane!=='photos'||!photos.length;const nav=document.querySelector('.editor-nav');choose(nav,nav.querySelector(`[data-editor-pane="${pane}"]`));}
function openStripEditor(){if(running||importing||photos.length!==TOTAL||ui.editorDialog.open)return;
  if(stream||opening)stopCamera('Your four photos are ready.');
  ui.editorStatus.textContent='Your photos are ready to decorate.';ui.editorDialog.showModal();document.body.classList.add('editing-strip');setEditorPane('style');render();ui.editorDialog.querySelector('.dialog-body').scrollTop=0;ui.editorColumn.scrollTop=0;document.getElementById('strip-heading').focus({preventScroll:true});}
function closeStripEditor(){if(!ui.editorDialog.open)return;setDrawing(false);ui.editorDialog.close();}
ui.editorDialog.addEventListener('close',()=>{setDrawing(false);document.body.classList.remove('editing-strip');if(photos.length===TOTAL){message('Your strip is saved in this session. Open the editor to continue.');ui.openEditor.focus({preventScroll:true});}});
ui.closeEditor.addEventListener('click',closeStripEditor);ui.openEditor.addEventListener('click',openStripEditor);
ui.newSession.addEventListener('click',()=>{if(!running&&!importing){reset();if(!stream)ui.cameraButton.focus({preventScroll:true});}});
document.querySelector('.editor-nav').addEventListener('click',e=>{const b=e.target.closest('[data-editor-pane]');if(b){setEditorPane(b.dataset.editorPane);ui.editorColumn.scrollTop=0;}});
function dateText(){return sessionDate ? sessionDate.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}).toUpperCase() : 'YOUR MOMENT AWAITS';}
function render(){
  if(ui.editorDialog.open){paintStrip(ui.strip, true);updateStickerOutline();}
  ui.strip.setAttribute('aria-label', `Photo strip preview: ${photos.length} of ${TOTAL} photos, ${layout} layout. Select or drag stickers, or use the arrow keys.`);
  ui.progress.textContent = `${photos.length} / ${TOTAL}`;
  ui.captureProgress.textContent=`${photos.length} of ${TOTAL} photos ${sessionSource==='upload'?'added':'taken'}`;
  Array.from(ui.captureDots.children).forEach((dot,i)=>{dot.classList.toggle('complete',i<photos.length);dot.classList.toggle('current',running&&i===photos.length);dot.textContent=i<photos.length?'✓':i+1;});
  ui.openEditor.hidden=running||importing||photos.length!==TOTAL;ui.newSession.hidden=running||importing||!photos.length;ui.newSession.textContent=photos.length===TOTAL?'New session':'Clear photos';
  ui.downloadButton.disabled = ui.gifButton.disabled = running || importing || photos.length !== TOTAL;
  ui.uploadButton.disabled = running || importing || photos.length === TOTAL;
  ui.replaceButton.disabled = running || importing;
  if(ui.editorDialog.open)updateEditor();
  ui.resetButton.disabled = running || importing || photos.length === 0;
  ui.captureButton.disabled = !stream || running || importing;
  ui.captureButton.innerHTML = photos.length ? 'Start new session' : 'Start photo session';
  [ui.filters,ui.timers].forEach(group=>group.querySelectorAll('button').forEach(button => button.disabled = running));
  ui.stopButton.textContent = running ? 'Cancel session' : 'Turn off';
}
function showCamera(active){
  ui.viewfinder.classList.toggle('live',active); ui.placeholder.hidden = active;
  ui.cameraState.classList.toggle('on',active); ui.cameraState.textContent = active ? '● CAMERA ON' : '● OFFLINE';
  ui.cameraButton.hidden = active; ui.captureButton.hidden = !active; ui.stopButton.hidden = !active;
  render();
}
async function enableCamera(){
  if(opening || stream)return;
  if(!window.isSecureContext || !navigator.mediaDevices?.getUserMedia){message('Camera access requires HTTPS or localhost in a supported browser.');return;}
  opening = true; const request = ++cameraId; ui.cameraButton.disabled = true; message('Waiting for camera permission…');
  let candidate;
  try{
    candidate = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});
    if(request !== cameraId){candidate.getTracks().forEach(t=>t.stop());return;}
    stream = candidate; ui.video.srcObject = stream;
    await ui.video.play();
    if(request !== cameraId)return;
    candidate.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(stream===candidate) stopCamera('Camera disconnected. Enable it again to continue.');}));
    showCamera(true); message('Camera is ready. Pick a filter and start your session.');
  }catch(error){
    if(candidate)candidate.getTracks().forEach(t=>t.stop());
    if(request !== cameraId)return;
    stream = null; ui.video.srcObject = null; showCamera(false);
    const reason = {NotAllowedError:'Camera permission was denied. Allow access in your browser settings and try again.',NotFoundError:'No camera was found. Connect one and try again.',NotReadableError:'Your camera may be busy in another app. Close it and retry.'};
    message(reason[error.name] || 'Unable to start the camera. Check your camera and browser settings.');
  }finally{if(request===cameraId){opening=false;ui.cameraButton.disabled=false;}}
}
function stopCamera(text='Camera is off. Your existing photos are kept.'){
  ++cameraId; opening=false; ui.cameraButton.disabled=false;
  ++sessionId; running=false; ui.countdown.hidden=true;
  if(stream)stream.getTracks().forEach(track=>track.stop());
  stream=null; ui.video.srcObject=null; showCamera(false); message(text);
}
function capture(){
  const video=ui.video, vw=video.videoWidth, vh=video.videoHeight;
  if(!vw || !vh || video.readyState<2)throw new Error('Camera is not ready');
  const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;
  const ctx=canvas.getContext('2d');
  // Match the mirrored, center-cropped 4:3 preview.
  const ratio=WIDTH/HEIGHT, sw=Math.min(vw,vh*ratio),sh=Math.min(vh,vw/ratio);
  ctx.translate(WIDTH,0);ctx.scale(-1,1);
  ctx.drawImage(video,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,WIDTH,HEIGHT);
  return makePhoto(canvas,filter);
}
async function startSession(){
  if(!stream || running || importing)return;
  if(ui.soundToggle.checked)prepareAudio();
  if(ui.video.readyState<2){message('Camera is still loading. Please try again.');return;}
  const id=++sessionId; running=true; sessionSource='camera'; photos=[]; selected=0; sessionDate=new Date();render();
  const active=()=>running && sessionId===id && !!stream;
  try{
    for(let i=0;i<TOTAL;i++){
      for(let n=timer;n>0;n--){if(!active())return;ui.countdown.hidden=false;ui.countdown.textContent=n;message(`Photo ${i+1} of ${TOTAL} in ${n}…`);await sleep(1000);}
      if(!active())return;ui.countdown.hidden=true;
      photos.push(capture());playShutter();ui.flash.classList.remove('fire');void ui.flash.offsetWidth;ui.flash.classList.add('fire');render();
      if(i<TOTAL-1){message('Nice! Get ready for the next pose.');await sleep(650);}
    }
    message('Your strip is ready! Download it or try another session.');
  }catch(error){if(active())message('Could not capture a photo. Try starting a new session.');}
  finally{if(sessionId===id){running=false;ui.countdown.hidden=true;render();if(photos.length===TOTAL)openStripEditor();}}
}
function reset(){if(running||importing)return;photos=[];selected=0;sessionDate=null;sessionSource=null;render();message(stream?'Ready for another photo session.':'Enable your camera or upload photos for another session.');}
function choose(group,button){group.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});}
ui.filters.addEventListener('click',e=>{const button=e.target.closest('[data-filter]');if(!button||running)return;filter=button.dataset.filter;ui.viewfinder.style.setProperty('--filter',filters[filter]);choose(ui.filters,button);});
ui.frames.addEventListener('click',e=>{const button=e.target.closest('[data-frame]');if(!button)return;frame=button.dataset.frame;refreshFrameControls();render();});
ui.customColor.addEventListener('input',()=>{frames.custom[0]=ui.customColor.value;frame='custom';refreshFrameControls();redrawStickers();});
ui.stripThemes.addEventListener('click',e=>{const b=e.target.closest('[data-theme-preset]');if(!b)return;stripTheme=b.dataset.themePreset;const t=themes[stripTheme];frame=t.color;border=t.border;refreshFrameControls();if(['christmas','candy','winter'].includes(stripTheme)){category='Christmas';ui.stickerSearch.value='';showPalette();}render();});
function bindChoice(group, key, update){
  group.addEventListener('click',e=>{const button=e.target.closest(`[data-${key}]`);if(!button||button.disabled)return;update(button.dataset[key]);choose(group,button);render();});
}
bindChoice(ui.timers,'timer',v=>timer=Number(v));
bindChoice(ui.layouts,'layout',v=>{layout=v;const [w,h]=stripDimensions();placed.forEach(s=>clampSticker(s,w,h));updateStickerControls();});
bindChoice(ui.borders,'border',v=>border=v);
ui.captionInput.addEventListener('input',render);
ui.dateToggle.addEventListener('change',render);
// Sticker positions are normalized to the entire strip, not individual photos.
const stickerLibrary={
  'Sweethearts':[['💗','Pink heart'],['💖','Sparkly heart'],['💕','Two hearts'],['💌','Love letter'],['🎀','Bow'],['🫶','Heart hands'],['💋','Kiss'],['🩷','Soft pink heart']],
  'Critters':[['🐱','Kitten'],['🐻','Bear'],['🐰','Bunny'],['🐶','Puppy'],['🐼','Panda'],['🐥','Chick'],['🦋','Butterfly'],['🐸','Frog']],
  'Sweet treats':[['🍓','Strawberry'],['🍒','Cherries'],['🧁','Cupcake'],['🍰','Cake'],['🍪','Cookie'],['🍭','Lollipop'],['🍩','Donut'],['🧋','Bubble tea']],
  'Dreamy':[['✨','Sparkles'],['⭐','Star'],['🌙','Moon'],['☁️','Cloud'],['🌈','Rainbow'],['🌷','Tulip'],['🌸','Blossom'],['🌼','Daisy']],
  'Little things':[['😊','Smile'],['🥹','Happy tears'],['😽','Kissing cat'],['🧸','Teddy'],['🪩','Disco ball'],['🎧','Headphones'],['📸','Camera'],['🪄','Magic wand']],
  'Christmas':[['🎄','Christmas tree'],['🎅','Santa'],['🤶','Mrs Claus'],['🦌','Reindeer'],['⛄','Snowman'],['❄️','Snowflake'],['🎁','Gift'],['🧦','Stocking'],['🔔','Bell'],['🕯️','Candle'],['🍬','Candy'],['🍪','Christmas cookie'],['🌟','Christmas star'],['🛷','Sled'],['🧣','Scarf'],['🎀','Festive bow']]
};
for(const [group,items] of Object.entries(illustratedStickerGroups)){if(stickerLibrary[group])stickerLibrary[group].unshift(...items);else stickerLibrary[group]=items;}
const artGroups=Object.keys(illustratedStickerGroups).filter(g=>g!=='Christmas');
const isIllustrated=key=>Object.hasOwn(illustratedStickerSVG,key);
const stickerDisplay=key=>isIllustrated(key)?'✦':key;
const placed=[];let activeSticker=null,nextStickerId=1,category='Illustrated',drag=null,dragFrame=0;
const STICKER_LIMIT=60, HISTORY_LIMIT=80;
const recentStickers=[];let undoStack=[],redoStack=[],committed={items:[],active:null};
const snapshot=()=>({items:placed.map(s=>({...s})),active:activeSticker});
function updateHistory(){ui.stickerUndo.disabled=!undoStack.length;ui.stickerRedo.disabled=!redoStack.length;}
function commitSticker(){const now=snapshot();if(JSON.stringify(now.items)!==JSON.stringify(committed.items)){undoStack.push(committed);if(undoStack.length>HISTORY_LIMIT)undoStack.shift();redoStack=[];}committed=now;updateHistory();}
function restoreStickers(state){placed.splice(0,placed.length,...state.items.map(s=>({...s})));activeSticker=state.active;committed=snapshot();changedSticker(false);updateHistory();}
function undoSticker(){if(drag||handleDrag||!undoStack.length)return;redoStack.push(snapshot());restoreStickers(undoStack.pop());}
function redoSticker(){if(drag||handleDrag||!redoStack.length)return;undoStack.push(snapshot());restoreStickers(redoStack.pop());}

function stripDimensions(){const [cols,rows]=layouts[layout];return [cols*WIDTH+(cols-1)*24+88,rows*HEIGHT+(rows-1)*24+220];}
function clampSticker(s,w=ui.strip.width,h=ui.strip.height){s.x=Math.max(0,Math.min(1,s.x));s.y=Math.max(0,Math.min(1,s.y));}
function stickerById(){return placed.find(s=>s.id===activeSticker);}
function drawPlacedSticker(ctx,s,w,h){
  ctx.save();ctx.translate(s.x*w,s.y*h);ctx.rotate(s.rotation*Math.PI/180);ctx.scale(s.flip?-1:1,1);ctx.globalAlpha=(s.opacity??100)/100;
  ctx.font=`${s.size*.77}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#34251d55';ctx.shadowBlur=s.size*.025;ctx.shadowOffsetY=s.size*.02;
  if(extraAssets.has(s.emoji)){const asset=extraAssets.get(s.emoji),ratio=asset.width/asset.height;const dw=s.size*Math.min(1,ratio),dh=s.size*Math.min(1,1/ratio);ctx.shadowColor='transparent';ctx.drawImage(asset,-dw/2,-dh/2,dw,dh);}else if(isIllustrated(s.emoji)){const entry=illustratedStickerImages.get(s.emoji);if(entry?.loaded)ctx.drawImage(entry.image,-s.size/2,-s.size/2,s.size,s.size);}else ctx.fillText(s.emoji,0,0,s.size*.9);ctx.restore();
}
function drawAllStickers(ctx,w,h){for(const s of placed)drawPlacedSticker(ctx,s,w,h);}
function updateStickerOutline(){
  const s=drawing?null:stickerById();ui.stickerOutline.hidden=ui.stickerHandles.hidden=!s;if(!s)return;
  const w=ui.strip.width,h=ui.strip.height;
  Object.assign(ui.stickerOutline.style,{left:`${s.x*100}%`,top:`${s.y*100}%`,width:`${s.size/w*100}%`,height:`${s.size/h*100}%`,transform:`translate(-50%,-50%) rotate(${s.rotation}deg)`});
  const r=ui.strip.getBoundingClientRect(),scale=r.width/w,angle=s.rotation*Math.PI/180;
  const half=s.size*scale*(Math.abs(Math.cos(angle))+Math.abs(Math.sin(angle)))/2;
  // Keep controls reachable at edges and on small screens. Handles remain upright.
  const margin=5,span=Math.max(66,half*2+14);
  const axis=(center,length)=>{const extent=Math.min(span,Math.max(0,length-2*margin));const start=Math.max(margin,Math.min(length-margin-extent,center-extent/2));return [start,start+extent];};
  const [left,right]=axis(s.x*r.width,r.width),[top,bottom]=axis(s.y*r.height,r.height);
  for(const [el,x,y] of [[ui.handleRemove,left,top],[ui.handleRotate,right,top],[ui.handleResize,right,bottom]]){el.style.left=`${x}px`;el.style.top=`${y}px`;}

}
function updateStickerControls(){
  const s=stickerById();ui.stickerClear.disabled=!placed.some(item=>!item.emoji.startsWith('text:'));
  ui.stickerStatus.textContent=`${placed.length} / ${STICKER_LIMIT} decorations${s?' · '+s.name+' selected.':'.'}`;
  ui.stickers.querySelectorAll('button').forEach(b=>b.disabled=placed.length>=STICKER_LIMIT||b.dataset.loading==='true');
  $('customStickerButton').disabled=placed.length>=STICKER_LIMIT||customLoading;
  $('addText').disabled=placed.length>=STICKER_LIMIT;
}
function redrawStickers(){paintStrip(ui.strip,true);updateStickerOutline();}
function selectSticker(id){activeSticker=id;committed.active=id;updateStickerControls();updateStickerOutline();}
function changedSticker(commit=true){if(commit)commitSticker();updateStickerControls();redrawStickers();}
function addSticker(emoji,name,source){
  if(placed.length>=STICKER_LIMIT||(isIllustrated(emoji)&&!illustratedStickerImages.get(emoji)?.loaded))return;
  const offset=(placed.length%5)*.045;
  const s={id:nextStickerId++,emoji,name,x:source?source.x+.035:.41+offset,y:source?source.y+.035:.38+offset,size:source?source.size:240,rotation:source?source.rotation:0,opacity:source?.opacity??100,flip:source?.flip??false};clampSticker(s);placed.push(s);activeSticker=s.id;changedSticker();const idx=recentStickers.findIndex(([e,n])=>e===emoji&&n===name);if(!extraAssets.has(emoji)){if(idx>=0)recentStickers.splice(idx,1);recentStickers.unshift([emoji,name]);recentStickers.splice(16);}if(category==='Recent'&&!ui.stickerSearch.value)showPalette();
}
function showPalette(){
  const categories=['Illustrated','All','Recent',...artGroups,'Christmas',...Object.keys(stickerLibrary).filter(g=>!artGroups.includes(g)&&g!=='Christmas')],q=ui.stickerSearch.value.trim().toLowerCase();
  ui.stickerSearchClear.hidden=!q;
  ui.stickerCategories.replaceChildren(...categories.map(name=>{const b=document.createElement('button');b.className='choice'+(category===name&&!q?' active':'');b.textContent=name;b.dataset.category=name;b.setAttribute('aria-pressed',String(category===name&&!q));b.addEventListener('click',()=>{category=name;ui.stickerSearch.value='';showPalette();ui.stickerCategories.querySelector('.active')?.focus();});return b;}));
  const all=Object.entries(stickerLibrary).flatMap(([group,items])=>items.map(([emoji,name])=>[emoji,name,group]));
  const items=q?all.filter(([emoji,name,group])=>`${isIllustrated(emoji)?"illustrated kawaii vector":emoji} ${name} ${group}`.toLowerCase().includes(q)):category==='Illustrated'?all.filter(([key])=>isIllustrated(key)):category==='All'?all:category==='Recent'?recentStickers:stickerLibrary[category];
  ui.stickers.replaceChildren(...items.map(([emoji,name])=>{const b=document.createElement('button');b.className='sticker-tile';const icon=document.createElement('span');icon.className='sticker-emoji';if(isIllustrated(emoji)){const img=document.createElement('img');img.className='illustrated-sticker';img.alt='';img.draggable=false;img.src=stickerArtURL(emoji);icon.append(img);b.classList.add('illustrated-tile');b.dataset.loading=String(!illustratedStickerImages.get(emoji)?.loaded);loadStickerArt(emoji).then(()=>{b.dataset.loading='false';b.disabled=placed.length>=STICKER_LIMIT;}).catch(()=>{b.dataset.loading='true';b.disabled=true;b.title='Sticker unavailable';});}else icon.textContent=emoji;const label=document.createElement('span');label.className='sticker-tile-name';label.textContent=name;b.append(icon,label);b.title=name;b.setAttribute('aria-label',`Add ${name} sticker`);b.disabled=placed.length>=STICKER_LIMIT||b.dataset.loading==='true';b.addEventListener('click',()=>addSticker(emoji,name));return b;}));
  ui.stickerEmpty.hidden=!!items.length;ui.stickerEmpty.textContent=q?'No stickers found. Try a different search.':'Your recently added stickers will appear here.';
}
ui.stickerSearch.addEventListener('input',showPalette);
ui.stickerSearchClear.addEventListener('click',()=>{ui.stickerSearch.value='';showPalette();ui.stickerSearch.focus();});
function point(e){const r=ui.strip.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
function hitSticker(p){const w=ui.strip.width,h=ui.strip.height;return [...placed].reverse().find(s=>{const a=-s.rotation*Math.PI/180,dx=(p.x-s.x)*w,dy=(p.y-s.y)*h;return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<=s.size/2&&Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<=s.size/2;});}
ui.strip.addEventListener('pointerdown',e=>{if(drawing||e.button!==0||drag)return;const p=point(e),hit=hitSticker(p),s=hit;if(!s){selectSticker(null);return;}e.preventDefault();ui.strip.focus({preventScroll:true});selectSticker(s.id);drag={id:e.pointerId,s,dx:p.x-s.x,dy:p.y-s.y};ui.strip.setPointerCapture(e.pointerId);});
ui.strip.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const p=point(e);drag.s.x=p.x-drag.dx;drag.s.y=p.y-drag.dy;clampSticker(drag.s);if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;redrawStickers();});});
function finishDrag(e){if(!drag||drag.id!==e.pointerId)return;drag=null;if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0;}changedSticker();}
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.strip.addEventListener(name,finishDrag);
// Direct manipulation controls sit over the canvas, never inside exported pixels.
let handleDrag=null;
function normalizeAngle(n){return ((n+180)%360+360)%360-180;}
function handleStart(e,kind){
  const s=stickerById();if(!s||e.button!==0||drag||handleDrag)return;
  const r=ui.strip.getBoundingClientRect(),cx=r.left+s.x*r.width,cy=r.top+s.y*r.height;
  handleDrag={id:e.pointerId,el:e.currentTarget,kind,s,cx,cy,startX:e.clientX,startY:e.clientY,startSize:s.size,startRotation:s.rotation,startAngle:Math.atan2(e.clientY-cy,e.clientX-cx),startDistance:Math.max(12,Math.hypot(e.clientX-cx,e.clientY-cy)),moved:false};
  e.currentTarget.setPointerCapture(e.pointerId);
}
function handleMove(e){const d=handleDrag;if(!d||d.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>3)d.moved=true;if(!d.moved)return;
  if(d.kind==='size')d.s.size=Math.max(80,Math.min(480,Math.round(d.startSize*Math.hypot(e.clientX-d.cx,e.clientY-d.cy)/d.startDistance)));
  else d.s.rotation=Math.round(normalizeAngle(d.startRotation+(Math.atan2(e.clientY-d.cy,e.clientX-d.cx)-d.startAngle)*180/Math.PI));
  redrawStickers();
}
function handleEnd(e){const d=handleDrag;if(!d||d.id!==e.pointerId)return;handleDrag=null;
  if(e.type==='pointerup'&&!d.moved){if(d.kind==='size')d.s.size=Math.min(480,d.s.size+40);else d.s.rotation=normalizeAngle(d.s.rotation+15);}
  changedSticker();
}
for(const [el,kind] of [[ui.handleRotate,'rotation'],[ui.handleResize,'size']]){
  el.addEventListener('pointerdown',e=>handleStart(e,kind));el.addEventListener('pointermove',handleMove);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,handleEnd);
  el.addEventListener('click',e=>{if(e.detail!==0)return;const s=stickerById();if(!s)return;if(kind==='size')s.size=Math.min(480,s.size+40);else s.rotation=normalizeAngle(s.rotation+15);changedSticker();});
}
let removePointer=null;
function removeFromHandle(){removeSticker();ui.strip.focus({preventScroll:true});}
ui.handleRemove.addEventListener('pointerdown',e=>{if(e.button!==0||drag||handleDrag)return;removePointer={id:e.pointerId,x:e.clientX,y:e.clientY};ui.handleRemove.setPointerCapture(e.pointerId);});
ui.handleRemove.addEventListener('pointerup',e=>{if(removePointer?.id!==e.pointerId)return;const p=removePointer;removePointer=null;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<15)removeFromHandle();});
for(const event of ['pointercancel','lostpointercapture'])ui.handleRemove.addEventListener(event,()=>removePointer=null);
ui.handleRemove.addEventListener('click',e=>{if(e.detail===0)removeFromHandle();});
new ResizeObserver(updateStickerOutline).observe(ui.strip);
function removeSticker(){const i=placed.findIndex(s=>s.id===activeSticker);if(i<0)return;placed.splice(i,1);activeSticker=null;changedSticker();}
ui.strip.addEventListener('keydown',e=>{if(drawing)return;const s=stickerById();if(!s)return;const delta=e.shiftKey ? .05 : .01;const steps={ArrowLeft:[-delta,0],ArrowRight:[delta,0],ArrowUp:[0,-delta],ArrowDown:[0,delta]};if(steps[e.key]){e.preventDefault();s.x+=steps[e.key][0];s.y+=steps[e.key][1];clampSticker(s);changedSticker();}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSticker();}else if(e.key==='Escape'){e.preventDefault();selectSticker(null);}});
ui.stickerUndo.addEventListener('click',undoSticker);ui.stickerRedo.addEventListener('click',redoSticker);
document.addEventListener('keydown',e=>{if(!ui.editorDialog.open)return;if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return;const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();if(k==='y'||e.shiftKey)redoSticker();else undoSticker();}});
ui.stickerClear.addEventListener('click',()=>{for(let i=placed.length-1;i>=0;i--)if(!placed[i].emoji.startsWith('text:'))placed.splice(i,1);activeSticker=null;changedSticker();});

// Scrapbook overlays are local-only canvas assets. No upload to a server.
const extraAssets=new Map();let extraId=0,customLoading=false,drawing=false,penPointer=null,strokes=[],photoFrame='none';
const clampPoint=p=>({x:Math.max(0,Math.min(1,p.x)),y:Math.max(0,Math.min(1,p.y))});
function newAsset(kind,canvas,name){if(placed.length>=STICKER_LIMIT)return;const key=kind+':'+(++extraId);extraAssets.set(key,canvas);addSticker(key,name);}
$('customStickerButton').addEventListener('click',()=>$('customStickerInput').click());
$('customStickerInput').addEventListener('change',async()=>{const file=$('customStickerInput').files[0];$('customStickerInput').value='';if(!file||customLoading||placed.length>=STICKER_LIMIT)return;if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>10*1024*1024){message('Choose a PNG, WebP or JPEG sticker under 10 MB.');return;}
  customLoading=true;updateStickerControls();const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);newAsset('upload',c,file.name.slice(0,40));message('Your sticker is ready to decorate.');}catch{message('Could not open that sticker. Try another image.');}finally{URL.revokeObjectURL(url);customLoading=false;updateStickerControls();}});
$('addText').addEventListener('click',()=>{const text=$('overlayText').value.trim();if(!text)return;setDrawing(false);const fonts={script:'italic 78px "Comic Sans MS", cursive',serif:'italic 78px Georgia, serif',round:'bold 76px "Trebuchet MS", sans-serif',mono:'bold 70px "Courier New", monospace'};const font=fonts[$('overlayFont').value];const c=document.createElement('canvas'),ctx=c.getContext('2d');ctx.font=font;c.width=Math.ceil(ctx.measureText(text).width+36);c.height=120;ctx.font=font;ctx.fillStyle=$('overlayColor').value;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,60);newAsset('text',c,text);$('overlayText').value='';});
function updateDrawingButtons(){$('undoDrawing').disabled=!strokes.length;$('clearDrawing').disabled=!strokes.length;$('drawToggle').textContent=drawing?'✓ Finish drawing':'✎ Start drawing';$('drawToggle').setAttribute('aria-pressed',String(drawing));ui.strip.classList.toggle('drawing',drawing);}
function setDrawing(on){drawing=on;if(!on&&penPointer!==null){penPointer=null;}if(on)selectSticker(null);updateDrawingButtons();updateStickerOutline();}
$('drawToggle').addEventListener('click',()=>setDrawing(!drawing));
function drawDoodles(ctx,w,h){ctx.save();for(const stroke of strokes){ctx.strokeStyle=ctx.fillStyle=stroke.color;ctx.lineWidth=stroke.width;ctx.lineCap=ctx.lineJoin='round';const [first,...rest]=stroke.points;if(!first)continue;ctx.beginPath();if(!rest.length){ctx.arc(first.x*w,first.y*h,stroke.width/2,0,Math.PI*2);ctx.fill();}else{ctx.moveTo(first.x*w,first.y*h);for(const p of rest)ctx.lineTo(p.x*w,p.y*h);ctx.stroke();}}ctx.restore();}
ui.strip.addEventListener('pointerdown',e=>{if(!drawing||e.button!==0||penPointer!==null||strokes.length>=150)return;e.preventDefault();penPointer=e.pointerId;strokes.push({color:$('penColor').value,width:Number($('penSize').value),points:[clampPoint(point(e))]});ui.strip.setPointerCapture(e.pointerId);redrawStickers();updateDrawingButtons();});
ui.strip.addEventListener('pointermove',e=>{if(e.pointerId!==penPointer)return;const pts=strokes.at(-1).points;if(pts.length<4000)pts.push(clampPoint(point(e)));if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;redrawStickers();});});
for(const event of ['pointerup','pointercancel','lostpointercapture'])ui.strip.addEventListener(event,e=>{if(e.pointerId===penPointer){penPointer=null;redrawStickers();}});
$('undoDrawing').addEventListener('click',()=>{if(penPointer!==null)return;strokes.pop();updateDrawingButtons();redrawStickers();});$('clearDrawing').addEventListener('click',()=>{if(penPointer!==null)return;strokes=[];updateDrawingButtons();redrawStickers();});
function drawPhotoFrame(ctx,x,y){if(photoFrame==='none')return;ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,WIDTH,HEIGHT);ctx.clip();ctx.strokeStyle='#fff8ee';ctx.fillStyle='#fff8ee';if(photoFrame==='polaroid'){ctx.lineWidth=44;ctx.strokeRect(0,0,WIDTH,HEIGHT);ctx.fillRect(0,HEIGHT-65,WIDTH,65);}else if(photoFrame==='film'){ctx.fillStyle='#302b34';ctx.fillRect(0,0,WIDTH,34);ctx.fillRect(0,HEIGHT-34,WIDTH,34);ctx.fillStyle='#fff8ee';for(let i=15;i<WIDTH;i+=53){ctx.fillRect(i,9,29,16);ctx.fillRect(i,HEIGHT-25,29,16);}}else {const radius=photoFrame==='lace'?15:23;for(let i=0;i<=WIDTH;i+=radius*1.65)for(const y of [0,HEIGHT]){ctx.beginPath();ctx.arc(i,y,radius,0,Math.PI*2);ctx.fill();}for(let i=0;i<=HEIGHT;i+=radius*1.65)for(const x of [0,WIDTH]){ctx.beginPath();ctx.arc(x,i,radius,0,Math.PI*2);ctx.fill();}if(photoFrame==='lace'){ctx.fillStyle='#c494ab';for(let i=12;i<WIDTH;i+=25)for(const y of [6,HEIGHT-6]){ctx.beginPath();ctx.arc(i,y,3,0,Math.PI*2);ctx.fill();}}}ctx.restore();}
$('photoFrames').addEventListener('click',e=>{const b=e.target.closest('[data-photo-frame]');if(!b)return;photoFrame=b.dataset.photoFrame;choose($('photoFrames'),b);render();});
for(const [name,color] of [['Gold','#e8b74d'],['Rose','#ed8caf'],['Pearl','#fff6e5']]){const b=document.createElement('button');b.className='choice';b.textContent='✦ '+name;b.onclick=()=>{setDrawing(false);const c=document.createElement('canvas');c.width=c.height=240;const ctx=c.getContext('2d');function star(x,y,r){ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,rr=i%2?r*.22:r;ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}ctx.closePath();ctx.fillStyle=color;ctx.strokeStyle='#fff9ef';ctx.lineWidth=4;ctx.stroke();ctx.fill();}star(103,115,79);star(187,50,30);star(181,173,23);newAsset('glitter',c,name+' glitter');};$('glitterTools').append(b);}
updateDrawingButtons();

showPalette();updateStickerControls();updateHistory();
// Deterministic vector patterns: identical preview and PNG, no network assets.
function drawTheme(ctx,w,h,bg,t,scale=1){
  ctx.save();ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);if(t.pattern==='none'){ctx.restore();return;}
  const a=t.accent,ink=inkFor(bg);ctx.scale(scale,scale);w/=scale;h/=scale;
  const tile=140;
  if(t.pattern==='gingham'){ctx.globalAlpha=.16;ctx.fillStyle=a;for(let x=0;x<w;x+=100)ctx.fillRect(x,0,50,h);for(let y=0;y<h;y+=100)ctx.fillRect(0,y,w,50);}
  else if(t.pattern==='candy'){ctx.globalAlpha=.18;ctx.strokeStyle=a;ctx.lineWidth=24;for(let x=-h;x<w;x+=95){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+h,h);ctx.stroke();}}
  else if(t.pattern==='film'){ctx.globalAlpha=.3;ctx.fillStyle=ink;for(let y=20;y<h;y+=54){ctx.fillRect(8,y,14,27);ctx.fillRect(w-22,y,14,27);}}
  else {for(let y=30,row=0;y<h+30;y+=tile/2,row++){for(let x=26+(row%2)*70;x<w+30;x+=tile){ctx.save();ctx.translate(x,y);ctx.fillStyle=a;ctx.strokeStyle=a;ctx.lineWidth=3;ctx.globalAlpha=.23;
    if(t.pattern==='dots'){ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();}
    else if(t.pattern==='hearts'){ctx.beginPath();ctx.moveTo(0,12);ctx.bezierCurveTo(-29,-6,-12,-23,0,-9);ctx.bezierCurveTo(12,-23,29,-6,0,12);ctx.fill();}
    else if(t.pattern==='berries'){ctx.beginPath();ctx.moveTo(0,17);ctx.bezierCurveTo(-32,-11,-14,-25,0,-13);ctx.bezierCurveTo(14,-25,32,-11,0,17);ctx.fill();ctx.fillStyle='#44754b';ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-12,-24);ctx.lineTo(0,-19);ctx.lineTo(12,-24);ctx.closePath();ctx.fill();ctx.fillStyle=ink;for(const [sx,sy] of [[-6,0],[6,0],[0,8]])ctx.fillRect(sx,sy,2,3);}
    else if(t.pattern==='clouds'){ctx.beginPath();ctx.arc(-10,3,9,Math.PI,0);ctx.arc(0,-3,11,Math.PI,0);ctx.arc(12,3,8,Math.PI,0);ctx.lineTo(20,9);ctx.lineTo(-20,9);ctx.closePath();ctx.fill();}
    else if(t.pattern==='flowers'){for(let i=0;i<5;i++){const z=i*Math.PI*2/5;ctx.beginPath();ctx.arc(Math.cos(z)*10,Math.sin(z)*10,7,0,Math.PI*2);ctx.fill();}ctx.fillStyle=ink;ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();}
    else if(t.pattern==='stars'){ctx.beginPath();for(let i=0;i<8;i++){const z=i*Math.PI/4-Math.PI/2,r=i%2?4:18;ctx.lineTo(Math.cos(z)*r,Math.sin(z)*r);}ctx.closePath();ctx.fill();}
    else { // snowflakes and Christmas ornaments
      if(t.pattern==='christmas'&&row%2===0){ctx.globalAlpha=.35;ctx.fillStyle='#e8a0a8';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.strokeRect(-4,-17,8,5);}
      else {ctx.globalAlpha=.3;for(let i=0;i<3;i++){ctx.save();ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.moveTo(8,-5);ctx.lineTo(14,0);ctx.lineTo(8,5);ctx.moveTo(-8,-5);ctx.lineTo(-14,0);ctx.lineTo(-8,5);ctx.stroke();ctx.restore();}}
    }ctx.restore();}}}
  ctx.restore();
}
function paintStrip(canvas,preview=false){
  const [cols,rows]=layouts[layout],pad=44,gap=24,top=100,bottom=120;
  const [w,h]=stripDimensions();if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  const ctx=canvas.getContext('2d'),[bg]=frames[frame],ink=inkFor(bg),theme=themes[stripTheme];
  drawTheme(ctx,w,h,bg,theme);
  ctx.strokeStyle=ink;ctx.lineWidth=3;
  if(border!=='plain'){
    ctx.save();if(border==='dotted'){ctx.setLineDash([1,13]);ctx.lineCap='round';ctx.lineWidth=5;}
    ctx.strokeRect(15,15,canvas.width-30,canvas.height-30);
    if(border==='double')ctx.strokeRect(23,23,canvas.width-46,canvas.height-46);ctx.restore();
  }
  ctx.fillStyle=ink;ctx.font='bold 34px Arial';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText('PHOTOBOOTHBOOTH',pad,top/2);ctx.textAlign='right';ctx.fillText(theme.mark,canvas.width-pad,top/2);
  for(let i=0;i<TOTAL;i++){
    const x=pad+(i%cols)*(WIDTH+gap),y=top+Math.floor(i/cols)*(HEIGHT+gap);
    if(photos[i]){ctx.drawImage(editedPhoto(photos[i]),x,y,WIDTH,HEIGHT);drawPhotoFrame(ctx,x,y);}
    else if(preview){ctx.save();ctx.globalAlpha=.12;ctx.fillStyle=ink;ctx.fillRect(x,y,WIDTH,HEIGHT);ctx.globalAlpha=.45;ctx.setLineDash([12,9]);ctx.strokeRect(x+2,y+2,WIDTH-4,HEIGHT-4);ctx.textAlign='center';ctx.font='60px Georgia';ctx.fillText(String(i+1).padStart(2,'0'),x+WIDTH/2,y+HEIGHT/2);ctx.restore();}
  }
  const y=canvas.height-bottom;const caption=ui.captionInput.value.trim();
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='bold 38px Arial';
  if(caption)ctx.fillText(caption,canvas.width/2,y+(ui.dateToggle.checked?43:60),canvas.width-2*pad);
  if(ui.dateToggle.checked){ctx.font='24px Arial';ctx.fillText(dateText(),canvas.width/2,y+(caption?84:60));}
  drawDoodles(ctx,canvas.width,canvas.height);drawAllStickers(ctx,canvas.width,canvas.height);
  if(preview){ui.stripSurface.style.setProperty('--strip-display-width',`${Math.min(layout==='classic'?240:1000,580*canvas.width/canvas.height)}px`);ui.stripSurface.style.setProperty('--strip-ratio',canvas.width/canvas.height);}
}
function download(){
  if(running||importing||photos.length!==TOTAL)return;
  const canvas=document.createElement('canvas');paintStrip(canvas);
  canvas.toBlob(blob=>{if(!blob){message('Could not export your strip. Try again.');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`photoboothbooth-${Date.now()}.png`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);},'image/png');
}
ui.cameraButton.addEventListener('click',enableCamera);ui.captureButton.addEventListener('click',startSession);
ui.stopButton.addEventListener('click',()=>{
  if(running){++sessionId;running=false;ui.countdown.hidden=true;render();message('Session canceled. Start a new session whenever you are ready.');}
  else stopCamera();
});
ui.resetButton.addEventListener('click',()=>{if(running||importing)return;const fromCamera=sessionSource==='camera';closeStripEditor();reset();document.querySelector('.camera-panel').scrollIntoView({block:'start'});if(fromCamera)enableCamera();else ui.uploadButton.focus({preventScroll:true});});ui.downloadButton.addEventListener('click',download);
window.addEventListener('pagehide',()=>stopCamera());
// Each source is retained for non-destructive editing. Rendered pixels are cached.
function makePhoto(source,originalFilter='normal'){
  return {source,originalFilter,filter:originalFilter,brightness:100,rotation:0,flip:false,cache:null};
}
function editedPhoto(p){
  if(p.cache)return p.cache;
  const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;
  const ctx=c.getContext('2d');ctx.fillStyle='#181818';ctx.fillRect(0,0,WIDTH,HEIGHT);
  const turned=p.rotation%180!==0, w=turned?HEIGHT:WIDTH,h=turned?WIDTH:HEIGHT;
  const sw=p.source.width,sh=p.source.height, scale=Math.max(w/sw,h/sh);
  ctx.translate(WIDTH/2,HEIGHT/2);if(p.flip)ctx.scale(-1,1);ctx.rotate(p.rotation*Math.PI/180);
  ctx.filter=(filters[p.filter]==='none'?'':filters[p.filter]+' ')+`brightness(${p.brightness}%)`;
  ctx.drawImage(p.source,-sw*scale/2,-sh*scale/2,sw*scale,sh*scale);
  p.cache=c;return c;
}
function updateEditor(){
  ui.photoEditor.hidden=editorPane!=='photos'||photos.length===0;selected=Math.min(selected,Math.max(0,photos.length-1));
  ui.photoSlots.replaceChildren();
  photos.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='photo-slot'+(selected===i?' active':'');b.disabled=running||importing;b.setAttribute('aria-pressed',String(selected===i));b.setAttribute('aria-label',`Edit photo ${i+1}`);
    const c=document.createElement('canvas');c.width=100;c.height=75;c.getContext('2d').drawImage(editedPhoto(p),0,0,100,75);b.append(c,document.createTextNode(`Photo ${i+1}`));b.addEventListener('click',()=>{selected=i;updateEditor();});ui.photoSlots.append(b);});
  const p=photos[selected];ui.individualControls.hidden=!p||running||importing;
  if(p){ui.editFilter.value=p.filter;ui.brightness.value=p.brightness;ui.brightnessValue.value=`${p.brightness}%`;ui.flipButton.setAttribute('aria-pressed',String(p.flip));ui.flipButton.classList.toggle('active',p.flip);}
}
function edit(change){const p=photos[selected];if(!p||running||importing)return;change(p);p.cache=null;render();}
ui.editFilter.addEventListener('change',()=>edit(p=>p.filter=ui.editFilter.value));
ui.brightness.addEventListener('input',()=>edit(p=>p.brightness=Number(ui.brightness.value)));
ui.rotateButton.addEventListener('click',()=>edit(p=>p.rotation=(p.rotation+90)%360));
ui.flipButton.addEventListener('click',()=>edit(p=>p.flip=!p.flip));
ui.undoEdit.addEventListener('click',()=>edit(p=>Object.assign(p,{filter:p.originalFilter,brightness:100,rotation:0,flip:false})));
async function loadPhoto(file){
  if(!file.type.startsWith('image/'))throw new Error('Not an image');
  const url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=c.getContext('2d');ctx.fillStyle='#181818';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return makePhoto(c);}
  finally{URL.revokeObjectURL(url);}
}
async function importPhotos(files,replaceIndex=null){
  if(running||importing||!files.length)return;
  const available=replaceIndex===null?TOTAL-photos.length:1;
  if(!available)return;
  if(replaceIndex===null)sessionSource='upload';importing=true;render();message('Reading photos on your device…');let added=0,failed=0;
  try{for(const f of Array.from(files).slice(0,available)){try{const p=await loadPhoto(f);if(replaceIndex===null){photos.push(p);selected=photos.length-1;}else photos[replaceIndex]=p;added++;if(!sessionDate)sessionDate=new Date();}catch{failed++;}}}
  finally{importing=false;render();const extra=Math.max(0,files.length-available);message(`${added} photo(s) imported.${failed?' '+failed+' could not be opened.':''}${extra?' '+extra+' skipped (four-photo limit).':''} ${photos.length===TOTAL?'Your strip is ready!':'Add more photos or start a camera session.'}`);if(replaceIndex===null&&photos.length===TOTAL)openStripEditor();}
}
ui.uploadButton.addEventListener('click',()=>ui.uploadInput.click());ui.uploadInput.addEventListener('change',()=>{const files=Array.from(ui.uploadInput.files);ui.uploadInput.value='';importPhotos(files);});
ui.replaceButton.addEventListener('click',()=>ui.replaceInput.click());ui.replaceInput.addEventListener('change',()=>{const files=Array.from(ui.replaceInput.files);ui.replaceInput.value='';importPhotos(files,selected);});
function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';ui.themeButton.textContent=dark?'Light mode':'Dark mode';ui.themeButton.setAttribute('aria-pressed',String(dark));document.querySelector('meta[name="theme-color"]').content=dark?'#242323':'#f6f3ec';}
let dark=false;try{dark=(localStorage.getItem('photoboothbooth-theme')??localStorage.getItem('snapbooth-theme'))==='dark';}catch{}setTheme(dark);
ui.themeButton.addEventListener('click',()=>{dark=!dark;setTheme(dark);try{localStorage.setItem('photoboothbooth-theme',dark?'dark':'light');}catch{}});
function prepareAudio(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audioContext ||= new Audio();audioContext.resume().catch(()=>{});}catch{}}
function playShutter(){if(!ui.soundToggle.checked||!audioContext||audioContext.state!=='running')return;try{const rate=audioContext.sampleRate,buffer=audioContext.createBuffer(1,Math.floor(rate*.09),rate),samples=buffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(rate*.013))*.32;const source=audioContext.createBufferSource();source.buffer=buffer;source.connect(audioContext.destination);source.start();}catch{}}
ui.soundToggle.addEventListener('change',()=>{if(ui.soundToggle.checked)prepareAudio();});
function downloadGIF(){
  if(running||importing||photos.length!==TOTAL)return;
  try{const c=document.createElement('canvas');c.width=400;c.height=300;const ctx=c.getContext('2d',{willReadFrequently:true});const sequence=photos.map((p,i)=>{ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(editedPhoto(p),0,0,400,300);const [cols]=layouts[layout],[w,h]=stripDimensions();ctx.save();ctx.scale(.5,.5);ctx.translate(-(44+(i%cols)*(WIDTH+24)),-(100+Math.floor(i/cols)*(HEIGHT+24)));drawPhotoFrame(ctx,44+(i%cols)*(WIDTH+24),100+Math.floor(i/cols)*(HEIGHT+24));drawDoodles(ctx,w,h);drawAllStickers(ctx,w,h);ctx.restore();return ctx.getImageData(0,0,400,300).data;});
    const blob=encodePhotoboothGIF(sequence,400,300,65);const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`photoboothbooth-${Date.now()}.gif`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);message('Your looping GIF is ready.');
  }catch{message('Could not export GIF. Try again.');}
}
ui.gifButton.addEventListener('click',downloadGIF);
setupStripStyles();ui.year.textContent=new Date().getFullYear();render();document.fonts?.ready.then(redrawStickers);
