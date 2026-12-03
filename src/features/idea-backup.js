// Portable backups include the actual media bytes, never browser-only blob URLs.
export const BACKUP_FORMAT = 'tape-mind-idea';
const text = (v, fallback = '') => typeof v === 'string' ? v : fallback;
const number = (v, fallback, min, max) => Number.isFinite(Number(v)) ? Math.max(min, Math.min(max, Number(v))) : fallback;
const color = (v, fallback) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : fallback;
const id = v => /^[a-z0-9_-]{1,100}$/i.test(v || '') ? v : crypto.randomUUID();
export const mediaTypes = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif',
  'image/webp': 'webp', 'image/avif': 'avif', 'image/heic': 'heic',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/ogg': 'ogv',
};

export function normalizeDeck(input) {
  if (!input || typeof input !== 'object' || !input.cover || !Array.isArray(input.sections)) throw Error('This file does not contain a complete presentation.');
  if (Number(input.version || 1) > 5) throw Error('This backup was created with a newer editor. Please update the website first.');
  const rich = value => Number(input.version || 1) < 2 ? text(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])) : text(value);
  const typography = (o, cover = false) => ({
    title: rich(o.title), [cover ? 'subtitle' : 'body']: rich(o[cover ? 'subtitle' : 'body']),
    titleColor: color(o.titleColor, '#10110d'), [cover ? 'subtitleColor' : 'bodyColor']: color(o[cover ? 'subtitleColor' : 'bodyColor'], '#10110d'),
    titleBold: o.titleBold !== false, [cover ? 'subtitleBold' : 'bodyBold']: Boolean(o[cover ? 'subtitleBold' : 'bodyBold']),
    titleSize: number(o.titleSize, cover ? 126 : 64, 14, 180), [cover ? 'subtitleSize' : 'bodySize']: number(o[cover ? 'subtitleSize' : 'bodySize'], cover ? 36 : 26, 14, 180),
  });
  const position = o => ({id:id(o.id), x:number(o.x,6,-100,200), y:number(o.y,8,-100,200), w:number(o.w,38,1,200), z:number(o.z,2,0,1000), rotate:number(o.rotate,0,-9999,9999)});
  const seen = new Set();
  const unique = item => {if(seen.has(item.id)) item.id=crypto.randomUUID();seen.add(item.id);return item;};
  return {
    version: 5, locked: Boolean(input.locked), cover: typography(input.cover, true),
    sections: input.sections.map(s => {
      if(!s || typeof s !== 'object') throw Error('The backup has an invalid section format.');
      return {
        id: unique({id:id(s.id)}).id, ...typography(s), layout:Math.round(number(s.layout,0,0,2)), bg:color(s.bg,'#cfff00'),
        stageWidth:number(s.stageWidth,100,50,150), stageHeight:number(s.stageHeight,500,280,1600),
        media:(s.media || []).map(m => {
          if(!m || !['image','video'].includes(m.kind)) throw Error('The backup contains an invalid media type.');
          return unique({...position(m), kind:m.kind, name:text(m.name,'media'), file:m.file, asset:m.asset, assetURL:m.assetURL, mime:m.mime});
        }),
        textBoxes:(s.textBoxes || []).map(b => unique({...position(b),html:rich(b.html),size:number(b.size,28,14,120)})),
      };
    }),
  };
}

export async function createBackup(state, fetcher = fetch) {
  const deck = normalizeDeck(state);
  for(const section of deck.sections) for(const media of section.media) {
    if(!(media.file instanceof Blob) && media.assetURL) {
      const response=await fetcher(media.assetURL);
      if(!response.ok) throw Error('The media file could not be downloaded. Please try exporting again later.');
      media.file=new Blob([await response.arrayBuffer()],{type:media.mime});
    }
    if(!(media.file instanceof Blob)) throw Error('The media file has not loaded yet. Please try exporting again later.');
    const bytes = new Uint8Array(await media.file.arrayBuffer());
    let binary = '';
    for(let i=0;i<bytes.length;i+=32768) binary += String.fromCharCode(...bytes.subarray(i,i+32768));
    media.file={name:media.file.name || media.name,type:media.file.type,lastModified:media.file.lastModified || 0,data:btoa(binary)};
    delete media.asset;
    delete media.assetURL;
    delete media.mime;
  }
  return {format:BACKUP_FORMAT,formatVersion:1,exportedAt:new Date().toISOString(),deck};
}

export function decodeBackup(input) {
  if(input?.format!==BACKUP_FORMAT || input.formatVersion!==1) throw Error('Please select a complete JSON backup exported from Idea Presentation.');
  const deck=normalizeDeck(input.deck);
  for(const section of deck.sections) for(const media of section.media) {
    const file=media.file;
    // Scan without repeated capture groups: large video backups can overflow RegExp's stack.
    const data=file?.data;
    const padding=typeof data==='string'?(data.endsWith('==')?2:data.endsWith('=')?1:0):0;
    if(!file || !mediaTypes[file.type] || !file.type.startsWith(media.kind+'/') || typeof data!=='string' || data.length%4!==0 || /[^A-Za-z0-9+/=]/.test(data) || data.indexOf('=')!==-1&&data.indexOf('=')!==data.length-padding) throw Error('The backup contains a missing, damaged, or unsupported media file.');
    const binary=atob(data),bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    if(!bytes.length) throw Error('The backup contains an empty media file.');
    media.file=new File([bytes],text(file.name,media.name),{type:file.type,lastModified:number(file.lastModified,0,0,Number.MAX_SAFE_INTEGER)});
    delete media.asset;
    delete media.assetURL;
    delete media.mime;
  }
  return deck;
}

export async function loadPublishedDeck(base, fetcher = fetch) {
  const response=await fetcher(new URL('presentation.json',base),{cache:'no-cache'});
  if(response.status===404) return null;
  if(!response.ok) throw Error('The published presentation is temporarily unavailable. Please refresh and try again.');
  const publication=await response.json();
  if(publication.format===BACKUP_FORMAT && publication.formatVersion===1 && publication.revision===null && publication.deck===null) return null;
  if(publication.format!==BACKUP_FORMAT || publication.formatVersion!==1 || !publication.revision) throw Error('The published presentation has an invalid format.');
  const deck=normalizeDeck(publication.deck);
  for(const section of deck.sections) for(const media of section.media) {
    if(typeof media.asset!=='string' || !/^presentation-assets\/[a-f0-9]{64}\.[a-z0-9]+$/.test(media.asset)) throw Error('The published presentation has an invalid media address.');
    const extension=media.asset.split('.').pop();
    media.mime=Object.keys(mediaTypes).find(type=>mediaTypes[type]===extension);
    if(!media.mime || !media.mime.startsWith(media.kind+'/'))throw Error('The published presentation has an invalid media type.');
    media.assetURL=new URL(media.asset,base).href;
    delete media.file;
  }
  return {deck,revision:publication.revision};
}
