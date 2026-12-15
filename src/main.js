import './styles/style.css';
import './styles/theme.css';
import './styles/final-work.css';
import { header, footer } from './components/layout.js';
import { pages } from './content/pages.js';
export const page = document.body.dataset.page;
document.querySelector('#site').innerHTML=header+(pages[page]||pages.home)+footer;
document.querySelector('.head-cta')?.addEventListener('click', () => {
  const dialog = document.createElement('dialog');
  dialog.className = 'final-work-dialog';
  const videoUrl = `${import.meta.env.BASE_URL}project/video.mp4`;
  const posterUrl = `${import.meta.env.BASE_URL}project/poster.jpg`;
  dialog.innerHTML = `<div class="final-work-dialog-head"><strong>Final Work</strong><button type="button" class="final-work-close" aria-label="Close video">Close ×</button></div><video controls playsinline preload="metadata" poster="${posterUrl}" aria-label="Don't Kill Yourself project video"><source src="${videoUrl}" type="video/mp4">Your browser does not support embedded video.</video>`;
  document.body.append(dialog);
  const video = dialog.querySelector('video');
  dialog.querySelector('.final-work-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { video.pause(); dialog.remove(); }, { once: true });
  dialog.showModal();
  video.play().catch(() => {});
});
const menuButton=document.querySelector('.menu-toggle'),primaryNav=document.querySelector('#primary-nav');menuButton?.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')==='true';menuButton.setAttribute('aria-expanded',String(!open));primaryNav.classList.toggle('is-open',!open);document.body.classList.toggle('menu-open',!open)});document.querySelector('.mascot-button')?.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));

if(page === 'home') {
  await import('./styles/project-identity.css');
  await import('./styles/home.css');
  await import('./features/home.js');
}
if(page === 'visual') await import('./features/references.js');
if(page === 'log') await import('./styles/working-log.css');
if(page === 'project') await import('./styles/project.css');
if(page === 'idea') {
  await import('./styles/idea-editor.css');
  await import('./features/idea-editor.js');
}
