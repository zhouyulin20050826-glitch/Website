const projectAsset = (name) => `${import.meta.env.BASE_URL}project/${name}`;
const prankReferences = Array.from({ length: 6 }, (_, index) =>
  `<img src="${projectAsset(`to-do-list/reference-${String(index + 1).padStart(2, '0')}.jpeg`)}" alt="Prank item visual reference ${index + 1}" loading="lazy">`
).join('');

export const projectContentHTML = `<section class="showcase" aria-label="Project video and to-do list">
  <div class="project-void">
    <div class="project-video-frame">
      <video class="project-video" controls playsinline preload="metadata" poster="${projectAsset('poster.jpg')}" aria-label="Don't Kill Yourself project video">
        <source src="${projectAsset('video.mp4')}" type="video/mp4">
        Your browser does not support embedded video.
      </video>
    </div>
  </div>
  <article class="project-copy project-todo">
    <span class="eyebrow">Project plan</span>
    <h2>To-Do List</h2>
    <section>
      <h3>1. Remaining Mechanics</h3>
      <ol><li>After finding an object, a prank item or treasure UI will pop up randomly. If you get a prank item, the player dies; if you get two treasures, the player wins.</li></ol>
      <p><strong>Note:</strong> The prank items are from the movie "Prank Expert."</p>
      <div class="project-reference-grid prank-references" aria-label="Prank item references">${prankReferences}</div>
    </section>
    <section>
      <h3>2. Art</h3>
      <ol>
        <li>Suitable ground textures</li>
        <li>Models of the two objects to find</li>
        <li>Appropriate scene filters</li>
        <li>Improve lighting and object collisions</li>
        <li>All UI</li>
      </ol>
      <p><strong>Reference style:</strong> colorful, big color blocks, silly/funny vibe</p>
      <div class="project-reference-grid style-references" aria-label="Visual style references">
        <img src="${projectAsset('to-do-list/reference-07.png')}" alt="Colorful visual style reference 1" loading="lazy">
        <img src="${projectAsset('to-do-list/reference-08.png')}" alt="Colorful visual style reference 2" loading="lazy">
      </div>
    </section>
    <section>
      <h3>3. Sound Assets</h3>
      <ol>
        <li>Sound of bullets being fired</li>
        <li>Sound of bullets hitting the enemy</li>
        <li>Sound of the enemy dying</li>
        <li>Laughing sound when the enemy grabs the player</li>
        <li>Sound of bullets hitting the player themselves</li>
        <li>Sound of bullets hitting other objects</li>
        <li>Sound of finding an object</li>
        <li>Background music</li>
      </ol>
    </section>
  </article>
</section>`;
