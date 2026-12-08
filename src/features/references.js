const page = document.body.dataset.page;
const DB='ai-workflow-references',STORE='references';
function dbOpen(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function allRefs(){const db=await dbOpen();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.created-a.created));r.onerror=()=>reject(r.error)})}
async function putRef(ref){const db=await dbOpen();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(ref);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
async function deleteRef(id){const db=await dbOpen();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
const esc=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
function escapeImage(el){let tx=0,ty=0;const reset=()=>{tx=0;ty=0;el.style.transform='translate(0,0) rotate(0)'};el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),m=Math.hypot(dx,dy)||1;tx-=dx/m*95;ty-=dy/m*75;tx=Math.max(-125,Math.min(125,tx));ty=Math.max(-90,Math.min(90,ty));el.style.transform=`translate(${tx}px,${ty}px) rotate(${dx>0?-4:4}deg)`});el.addEventListener('pointerleave',reset);el.addEventListener('click',e=>e.preventDefault())}
const publishedBase=new URL(import.meta.env.BASE_URL,document.baseURI);
const publishedRefsPromise=fetch(new URL('visual-journey/references.json',publishedBase))
  .then(response=>{if(!response.ok)throw Error('Published references could not be loaded');return response.json()})
  .then(refs=>refs.map(ref=>({...ref,public:true})))
  .catch(error=>{console.warn(error);return []});
async function renderRefs(){
  const grid=document.querySelector('#reference-grid');if(!grid)return;
  const [published,local]=await Promise.all([publishedRefsPromise,allRefs()]);
  const publishedKeys=new Set(published.map(ref=>`${ref.kind}:${ref.title.toLowerCase()}`));
  const refs=[...published,...local.filter(ref=>!publishedKeys.has(`${ref.kind}:${String(ref.title).toLowerCase()}`))];
  if(!refs.length){grid.innerHTML='<div class="empty"><div><div class="number">00</div><h2>NO REFERENCES YET</h2><p>Add an image, video, website link or file to begin the visual constellation.</p></div></div>';return}
  grid.innerHTML=refs.map(r=>{
    const title=esc(r.title),notes=esc(r.notes),asset=r.public?new URL(r.asset||'',publishedBase).href:r.file?URL.createObjectURL(r.file):'';
    let preview;
    if(r.kind==='image')preview=`<a class="ref-preview image-escape" href="#" aria-label="Evasive image: ${title}"><img src="${esc(asset)}" alt="${title}"></a>`;
    else if(r.kind==='video')preview=`<div class="ref-preview"><video src="${esc(asset)}" controls playsinline preload="metadata"></video></div>`;
    else if(r.kind==='link')preview=`<a class="ref-preview" href="${esc(r.url)}" target="_blank" rel="noreferrer">OPEN WEBSITE ↗</a>`;
    else preview=`<a class="ref-preview" href="${esc(asset)}" download="${esc(r.downloadName||r.file?.name||'reference-file')}">DOWNLOAD FILE ↓<small>${esc(r.downloadName||r.file?.name||'reference-file')}</small></a>`;
    const deleteButton=r.public?'':`<button class="delete-ref" data-id="${esc(r.id)}" data-title="${title}" aria-label="Delete ${title}">Delete ×</button>`;
    const date=r.public?r.date:new Date(r.created).toLocaleDateString();
    return `<article class="ref-card"><div class="ref-card-head"><span class="eyebrow">${esc(r.kind)}</span>${deleteButton}</div><h3>${title}</h3>${preview}<p>${notes}</p><div class="ref-meta"><span>${esc(date)}</span><span>Source / Personal archive</span></div></article>`;
  }).join('');
  grid.querySelectorAll('.image-escape').forEach(escapeImage);
  grid.querySelectorAll('.delete-ref').forEach(button=>button.addEventListener('click',async()=>{if(!confirm(`Delete “${button.dataset.title}” from this browser?`))return;await deleteRef(button.dataset.id);renderRefs()}));
}
if(page==='visual'){
  const dialog=document.createElement('dialog');dialog.className='dialog';dialog.innerHTML=`<div class="dialog-head"><span>Add reference</span><button class="icon-btn" aria-label="Close">×</button></div><form class="form" id="ref-form"><div class="field"><label for="ref-kind">Format</label><select id="ref-kind" name="kind"><option value="image">Image</option><option value="video">Video</option><option value="link">Website link</option><option value="file">File</option></select></div><div class="field"><label for="ref-title">Title</label><input id="ref-title" name="title" required placeholder="Reference title"></div><div class="field file-field"><label for="ref-file">Choose file</label><input id="ref-file" name="file" type="file" accept="image/*"></div><div class="field url-field" hidden><label for="ref-url">Website URL</label><input id="ref-url" name="url" type="url" placeholder="https://"></div><div class="field"><label for="ref-notes">Annotation / personal response</label><textarea id="ref-notes" name="notes" placeholder="What does this reference unlock?"></textarea></div><button class="primary" type="submit">Save to archive</button></form>`;document.body.append(dialog);
  const kind=dialog.querySelector('#ref-kind'),fileWrap=dialog.querySelector('.file-field'),urlWrap=dialog.querySelector('.url-field'),file=dialog.querySelector('#ref-file');
  kind.addEventListener('change',()=>{const link=kind.value==='link';fileWrap.hidden=link;urlWrap.hidden=!link;file.required=!link;dialog.querySelector('#ref-url').required=link;file.accept=kind.value==='image'?'image/*':kind.value==='video'?'video/*':'*/*'});
  const openUpload=selected=>{kind.value=selected||'image';kind.dispatchEvent(new Event('change'));dialog.showModal()};document.querySelector('#open-upload').addEventListener('click',()=>openUpload('image'));document.querySelectorAll('.format-channel').forEach(button=>button.addEventListener('click',()=>openUpload(button.dataset.kind)));dialog.querySelector('.icon-btn').addEventListener('click',()=>dialog.close());
  dialog.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget),rawUrl=String(f.get('url')||'').trim();let safeUrl='';if(f.get('kind')==='link'){try{const parsed=new URL(rawUrl);if(!['http:','https:'].includes(parsed.protocol))throw new Error();safeUrl=parsed.href}catch{dialog.querySelector('#ref-url').setCustomValidity('Please enter an http:// or https:// address.');dialog.querySelector('#ref-url').reportValidity();return}}dialog.querySelector('#ref-url').setCustomValidity('');const value={id:crypto.randomUUID(),kind:f.get('kind'),title:f.get('title'),notes:f.get('notes'),url:safeUrl,file:f.get('file'),created:Date.now()};await putRef(value);dialog.close();e.currentTarget.reset();kind.dispatchEvent(new Event('change'));renderRefs()});renderRefs();
}
