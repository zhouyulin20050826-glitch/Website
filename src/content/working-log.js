import weeks from './working-logs.json';

const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const stageTitles = [
  'Character concept',
  'Initial character draft',
  'Style, colour and angle',
  'AI model generation',
  'Blender preparation',
  'Automatic rigging',
  'Gun concept',
  'Gun model test',
  'Reflection',
];

function renderWeek(week) {
  let stage = 0;
  let context = week.title;
  const blocks = week.blocks.map(block => {
    if (block.type === 'date') {
      context = block.text.replace(/^Date\s*\|\s*/, '').trim();
      return `<h3 class="working-log-subtitle">${escape(context)}</h3>`;
    }
    if (block.type === 'text') {
      const separator = block.text.indexOf('|');
      if (separator !== -1 && ['Development Progress','What I Did','Existing Problems','Possible Solution','To-do List'].includes(block.text.slice(0,separator).trim())) {
        const label = block.text.slice(0,separator).trim();
        const body = block.text.slice(separator+1).trim();
        context = label;
        return `<div class="working-log-note"><strong>${escape(label)}</strong><p>${escape(body)}</p></div>`;
      }
      const heading = week.id === 'six' ? `<h3 class="working-log-subtitle">${escape(stageTitles[stage++] || 'Project notes')}</h3>` : week.id === 'seven' ? `<h3 class="working-log-subtitle">${escape(block.text)}</h3>` : '';
      context = block.text;
      return heading + (week.id === 'seven' ? '' : `<p class="working-log-text">${escape(block.text)}</p>`);
    }
    if (block.type === 'images') {
      return `<div class="working-log-gallery">${block.items.map((src,index) => {
        const url = `${import.meta.env.BASE_URL}${src.replace(/^\//,'')}`;
        const alt = `${week.title}: ${context}, image ${index+1}`;
        return `<figure><a href="${escape(url)}" target="_blank" rel="noopener" aria-label="Open full image: ${escape(alt)}"><img src="${escape(url)}" alt="${escape(alt)}" loading="lazy" decoding="async"></a></figure>`;
      }).join('')}</div>`;
    }
    return '';
  }).join('');
  return `<section class="working-log-week" id="week-${week.id}" aria-labelledby="week-${week.id}-title"><div class="working-log-week-head"><span class="eyebrow">Development archive</span><h2 id="week-${week.id}-title">${escape(week.title)}</h2></div><div class="working-log-week-content">${blocks}</div></section>`;
}

export const workingLogHTML = `<nav class="working-log-index" aria-label="Working Log weeks">${weeks.map(week => `<a href="#week-${week.id}">${escape(week.title)}</a>`).join('')}</nav><div class="working-log-weeks">${weeks.map(renderWeek).join('')}</div>`;
