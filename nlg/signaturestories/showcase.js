'use strict';

{
  const showcase = document.querySelector('#signature-stories');

  if (showcase) {
    const tabList = showcase.querySelector('.showcase-tabs');
    const tabs = [...tabList.querySelectorAll('[role="tab"]')];
    const panel = showcase.querySelector('.showcase-panel');
    const controls = showcase.querySelector('.showcase-controls');
    const position = controls.querySelector('.showcase-position');
    const clipName = showcase.querySelector('#showcase-clip-name');
    const player = showcase.querySelector('iframe');
    const demoUrl = player.getAttribute('src');
    const sideCards = [...showcase.querySelectorAll('.showcase-side')];
    const clipCount = 10;
    const selectedClips = tabs.map(() => 0);
    let month = 0;

    const wrap = (index, count) => (index + count) % count;
    const number = index => String(index + 1).padStart(2, '0');

    function render(resetPlayer) {
      const selectedClip = selectedClips[month];
      const label = 'Video mẫu ' + number(selectedClip);

      clipName.textContent = label;
      position.textContent = number(selectedClip) + ' / ' + clipCount;
      player.title = label + ', reel của Lam Phượng';
      if (resetPlayer) player.setAttribute('src', demoUrl);

      sideCards.forEach(card => {
        const neighbor = wrap(selectedClip + Number(card.dataset.showcaseStep), clipCount);
        card.querySelector('strong').textContent = number(neighbor);
        card.setAttribute('aria-label', 'Chuyển đến video mẫu ' + number(neighbor));
      });
    }

    function selectMonth(index, moveFocus = false) {
      const changed = month !== index;
      month = index;
      tabs.forEach((tab, tabIndex) => {
        tab.setAttribute('aria-selected', String(tabIndex === month));
        tab.tabIndex = tabIndex === month ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tabs[month].id);
      if (moveFocus) tabs[month].focus();
      render(changed);
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectMonth(index));
      tab.addEventListener('keydown', event => {
        const destinations = {
          ArrowLeft: wrap(index - 1, tabs.length),
          ArrowRight: wrap(index + 1, tabs.length),
          Home: 0,
          End: tabs.length - 1
        };
        if (!Object.hasOwn(destinations, event.key)) return;
        event.preventDefault();
        selectMonth(destinations[event.key], true);
      });
    });

    showcase.querySelectorAll('[data-showcase-step]').forEach(button => {
      button.addEventListener('click', () => {
        selectedClips[month] = wrap(selectedClips[month] + Number(button.dataset.showcaseStep), clipCount);
        render(true);
      });
    });

    panel.removeAttribute('aria-label');
    panel.setAttribute('role', 'tabpanel');
    selectMonth(0);
    tabList.hidden = false;
    controls.hidden = false;
    sideCards.forEach(card => { card.hidden = false; });
  }
}
