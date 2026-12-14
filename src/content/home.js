const works = Array.from({ length: 5 }, (_, index) => {
  const number = String(index + 1).padStart(2, '0');
  const base = `${import.meta.env.BASE_URL}personal-works/work-${number}`;
  return `<article class="work-slide"><span class="work-number">${number} / 05</span><video controls playsinline preload="none" poster="${base}.jpg" aria-label="Personal work ${number}"><source src="${base}.mp4" type="video/mp4">Your browser does not support video playback.</video></article>`;
}).join('');

export const homeHTML = `<main>
  <section class="home-stage">
    <div class="hero-copy">
      <span class="eyebrow">Final Project Process Archive / AI Workflow for Media</span>
      <h1 class="hero-title-workflow">Generative<br><i>AI Workflow</i><br>For Media</h1>
      <div class="hero-meta"><div><b>Designer</b><br>Zhou Yulin</div><div><b>Chosen Path</b><br>Interactive Art &amp; Game Art</div><div><b>Advisor</b><br>Mr. Jarry Jiayang HUANG</div></div>
      <button class="photo-trigger" type="button" aria-label="Take a photo"><small>01</small><span>Take a photo</span></button>
    </div>
    <section class="personal-works" aria-label="Personal works">
      <h2>Personal Works</h2>
      <div class="work-carousel" tabindex="0" aria-label="Scroll through five personal work videos">${works}</div>
      <div class="work-controls"><button type="button" class="work-prev" aria-label="Previous video">←</button><span class="work-position" aria-live="polite">01 / 05</span><button type="button" class="work-next" aria-label="Next video">→</button></div>
    </section>
  </section>
  <section class="content-grid"><article class="block span-8"><span class="eyebrow">Project identity</span><iframe class="identity-interaction" title="Object-responsive project identity interaction" src="${import.meta.env.BASE_URL}project-identity/index.html" loading="lazy" allow="camera"></iframe></article><article class="block span-4 black home-prompt"><h2>Try using your phone, headphones, and a comb to set off fireworks and watch shooting stars on screen.</h2></article></section>
</main>`;
