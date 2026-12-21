const projectAsset = (name) => `${import.meta.env.BASE_URL}project/${name}`;

export const projectContentHTML = `<section class="showcase" aria-label="Project video and essay">
  <div class="project-void">
    <div class="project-video-frame">
      <video class="project-video" controls playsinline preload="metadata" poster="${projectAsset('poster.jpg')}" aria-label="Don't Kill Yourself project video">
        <source src="${projectAsset('video.mp4')}" type="video/mp4">
        Your browser does not support embedded video.
      </video>
    </div>
  </div>
  <article class="project-copy project-essay">
    <h2>Project Essay</h2>
    <iframe class="project-essay-viewer" src="${projectAsset('project-essay.pdf')}#toolbar=1&navpanes=0&view=FitH" title="Project Essay PDF" loading="lazy"></iframe>
    <a class="project-essay-link" href="${projectAsset('project-essay.pdf')}" target="_blank" rel="noopener">Open Project Essay in a new tab ↗</a>
  </article>
</section>`;
