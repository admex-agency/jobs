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
    const player = showcase.querySelector('.showcase-card iframe');
    const demoUrl = player.getAttribute('src');
    const sideCards = [...showcase.querySelectorAll('.showcase-side')];
    const prizes = [
      'Giải Nhất',
      'Giải Nhì', 'Giải Nhì',
      'Giải Ba', 'Giải Ba', 'Giải Ba',
      'Giải Tư', 'Giải Tư', 'Giải Tư', 'Giải Tư'
    ];
    const clipCount = prizes.length;
    const selectedClips = tabs.map(() => 0);
    let month = 0;

    const wrap = (index, count) => (index + count) % count;
    const number = index => String(index + 1).padStart(2, '0');

    function render(resetPlayer) {
      const selectedClip = selectedClips[month];
      const label = prizes[selectedClip];

      clipName.textContent = label;
      position.textContent = number(selectedClip) + ' / ' + clipCount;
      player.title = label + ', video ' + number(selectedClip) + ', reel của Lam Phượng';
      if (resetPlayer) player.setAttribute('src', demoUrl);

      sideCards.forEach(card => {
        const button = card.querySelector('button');
        const neighbor = wrap(selectedClip + Number(button.dataset.showcaseStep), clipCount);
        card.querySelector('figcaption').textContent = prizes[neighbor];
        button.setAttribute('aria-label', 'Chuyển đến ' + prizes[neighbor] + ', video ' + number(neighbor));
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
