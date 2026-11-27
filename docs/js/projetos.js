(() => {
  const projects = portfolioProjects;
  const escapeHTML = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c],
    );
  const tagMarkup = (p) =>
    p.tags.map((t) => `<span class="tag">${escapeHTML(t)}</span>`).join('');
  const titleMarkup = (project) =>
    `<img class="titulo-projeto" src="${project.title}" alt="${escapeHTML(project.name)}">`;
  const grid = document.querySelector('#grid');
  grid.innerHTML = projects
    .map(
      (project) => `
  <article class="project" data-id="${project.id}" data-category="${project.category}">
    <div class="project-face">
      <button class="cover-button" type="button" aria-label="Explorar ${escapeHTML(project.name)}" data-open="${project.id}">
        <div class="cover ${project.id}">
          <div class="art" aria-hidden="true">
            <img src="${project.cardCover || project.cover}" alt="" width="832" height="468" loading="lazy" decoding="async" draggable="false">
          </div>
        </div>
      </button>
      <div class="body">
        <div class="meta">${escapeHTML(project.type)}</div>
        <h2>${titleMarkup(project)}</h2>
        <p class="description">${escapeHTML(project.description)}</p>
        <div class="tags">${tagMarkup(project)}</div>
      </div>
      <div class="specular" aria-hidden="true"></div>
      <div class="tribal-frame" aria-hidden="true"></div>
    </div>
  </article>`,
    )
    .join('');
  const dialog = document.querySelector('#projectDialog');
  const cases = createProjectCase(dialog, projects);
  grid.addEventListener('click', (event) => {
    const card = event.target.closest('.project');
    if (
      !card ||
      (window.getSelection()?.toString() && !event.target.closest('button'))
    )
      return;
    const trigger = card.querySelector('[data-open]');
    if (trigger) cases.open(trigger.dataset.open, trigger);
  });
  function filterProjects(value) {
    let count = 0;
    grid.querySelectorAll('.project').forEach((el) => {
      const show = value === 'all' || el.dataset.category === value;
      el.hidden = !show;
      if (show) count++;
    });
    document.querySelector('#count').textContent =
      `${count} ${count === 1 ? 'projeto' : 'projetos'}`;
    document
      .querySelectorAll('.filter')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.filter === value)),
      );
  }
  document.querySelector('.filters').addEventListener('click', (e) => {
    const b = e.target.closest('.filter');
    if (b) filterProjects(b.dataset.filter);
  });
  filterProjects('all');

  // 3D hover: stable outer hit area, frame-rate independent interpolation, explicit transforms.
  const tiltMedia = matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  );
  const tiltCards = [...grid.querySelectorAll('.project')].map((card) => {
    const face = card.querySelector('.project-face'),
      image = card.querySelector('.art img'),
      glare = card.querySelector('.specular');
    const state = {
      card,
      face,
      image,
      glare,
      active: false,
      x: 0,
      y: 0,
      depth: 0,
      targetX: 0,
      targetY: 0,
      targetDepth: 0,
      frame: 0,
      last: 0,
      width: 0,
      height: 0,
    };
    function paint() {
      const { x, y, depth, width, height } = state;
      face.style.transform = `rotateX(${(-y * 7).toFixed(3)}deg) rotateY(${(x * 7).toFixed(3)}deg) translate3d(0,${(-depth * 4).toFixed(2)}px,${(depth * 8).toFixed(2)}px) scale(${(1 + depth * 0.012).toFixed(4)})`;
      image.style.transform = `translate3d(${(-x * 8).toFixed(2)}px,${(-y * 5).toFixed(2)}px,0) scale(${(1.035 + depth * 0.045).toFixed(4)})`;
      glare.style.opacity = (depth * 0.85).toFixed(3);
      glare.style.setProperty('--gx', `${x * width * 0.31}px`);
      glare.style.setProperty('--gy', `${y * height * 0.31}px`);
    }
    function tick(now) {
      const elapsed = state.last ? Math.min(now - state.last, 50) : 16.7;
      state.last = now;
      const blend = 1 - Math.exp(-elapsed / 75);
      state.x += (state.targetX - state.x) * blend;
      state.y += (state.targetY - state.y) * blend;
      state.depth += (state.targetDepth - state.depth) * blend;
      const rest =
        Math.abs(state.targetX - state.x) +
          Math.abs(state.targetY - state.y) +
          Math.abs(state.targetDepth - state.depth) <
        0.003;
      if (rest) {
        state.x = state.targetX;
        state.y = state.targetY;
        state.depth = state.targetDepth;
      }
      paint();
      if (rest) {
        state.frame = 0;
        state.last = 0;
        if (!state.active) {
          face.style.removeProperty('transform');
          image.style.removeProperty('transform');
          glare.style.removeProperty('opacity');
        }
      } else state.frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (!state.frame) state.frame = requestAnimationFrame(tick);
    }
    function move(e) {
      if (
        !tiltMedia.matches ||
        e.pointerType === 'touch' ||
        card.hidden ||
        dialog.open
      )
        return;
      const r = card.getBoundingClientRect();
      state.width = r.width;
      state.height = r.height;
      state.targetX = Math.max(
        -1,
        Math.min(1, (2 * (e.clientX - r.left)) / r.width - 1),
      );
      state.targetY = Math.max(
        -1,
        Math.min(1, (2 * (e.clientY - r.top)) / r.height - 1),
      );
      state.active = true;
      state.targetDepth = 1;
      wake();
    }
    function leave() {
      if (!state.active) return;
      state.active = false;
      state.targetX = state.targetY = state.targetDepth = 0;
      wake();
    }
    function reset() {
      if (state.frame) cancelAnimationFrame(state.frame);
      Object.assign(state, {
        active: false,
        x: 0,
        y: 0,
        depth: 0,
        targetX: 0,
        targetY: 0,
        targetDepth: 0,
        frame: 0,
        last: 0,
      });
      face.style.removeProperty('transform');
      image.style.removeProperty('transform');
      glare.style.removeProperty('opacity');
    }
    card.addEventListener('pointerenter', move);
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerleave', leave);
    card.addEventListener('pointercancel', leave);
    return { reset, leave };
  });
  tiltMedia.addEventListener('change', () =>
    tiltCards.forEach((state) => state.reset()),
  );
  window.addEventListener('blur', () =>
    tiltCards.forEach((state) => state.reset()),
  );
  window.addEventListener(
    'scroll',
    () => tiltCards.forEach((state) => state.leave()),
    { passive: true },
  );
  document
    .querySelector('.filters')
    .addEventListener('click', () =>
      tiltCards.forEach((state) => state.reset()),
    );
  grid.addEventListener('click', (e) => {
    if (e.target.closest('[data-open]'))
      tiltCards.forEach((state) => state.reset());
  });
})();
