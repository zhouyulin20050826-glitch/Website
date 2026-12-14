import './styles/style.css';
import './styles/theme.css';
import { header, footer } from './components/layout.js';
import { pages } from './content/pages.js';
export const page = document.body.dataset.page;
document.querySelector('#site').innerHTML=header+(pages[page]||pages.home)+footer;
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
