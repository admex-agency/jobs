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
    const swipe = showcase.querySelector('.showcase-swipe');
    const [outgoingCover, incomingCover] = swipe.querySelectorAll('img');
    const english = document.documentElement.lang === 'en';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let swiping = false;
    let queuedDirection = 0;
    const sideCards = [...showcase.querySelectorAll('.showcase-side')];
    const prizeNames = english
      ? ['First Prize', 'Second Prize', 'Third Prize', 'Fourth Prize']
      : ['Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Tư'];
    const prizes = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3].map(tier => prizeNames[tier]);
    const clipCount = prizes.length;
    const selectedClips = tabs.map(() => 0);
    let month = 0;

    const wrap = (index, count) => (index + count) % count;
    const number = index => String(index + 1).padStart(2, '0');

    function videoLabel() {
      const selectedClip = selectedClips[month];
      const attribution = english ? 'a reel by Lam Phượng' : 'reel của Lam Phượng';
      return prizes[selectedClip] + ', video ' + number(selectedClip) + ', ' + attribution;
    }

    function render() {
      const selectedClip = selectedClips[month];
      const label = prizes[selectedClip];

      clipName.textContent = label;
      position.textContent = number(selectedClip) + ' / ' + clipCount;
      player.title = videoLabel();

      sideCards.forEach(card => {
        const button = card.querySelector('button');
        const neighbor = wrap(selectedClip + Number(button.dataset.showcaseStep), clipCount);
        card.querySelector('figcaption').textContent = prizes[neighbor];
        const prefix = english ? 'Show ' : 'Chuyển đến ';
        button.setAttribute('aria-label', prefix + prizes[neighbor] + ', video ' + number(neighbor));
      });
    }

    async function animateSwipe(direction) {
      if (swiping) {
        queuedDirection = direction;
        return;
      }
      if (reducedMotion.matches || typeof swipe.animate !== 'function' ||
          !outgoingCover.complete || !outgoingCover.naturalWidth ||
          !incomingCover.complete || !incomingCover.naturalWidth) return;

      swiping = true;
      swipe.hidden = false;

      const duration = 260;
      const timing = { duration, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' };
      const offset = percent => ({ transform: 'translate3d(' + percent + '%, 0, 0)' });
      const animations = [
        outgoingCover.animate([offset(0), offset(-100 * direction)], timing),
        incomingCover.animate([offset(100 * direction), offset(0)], timing),
        swipe.animate(
          [{ opacity: 0 }, { opacity: 1, offset: .14 }, { opacity: 1, offset: .78 }, { opacity: 0 }],
          { duration, easing: 'linear', fill: 'both' }
        )
      ];

      await Promise.allSettled(animations.map(animation => animation.finished));
      swipe.hidden = true;
      animations.forEach(animation => animation.cancel());
      swiping = false;
      const queued = queuedDirection;
      queuedDirection = 0;
      if (queued) animateSwipe(queued);
    }

    function moveVideo(direction) {
      selectedClips[month] = wrap(selectedClips[month] + direction, clipCount);
      render();
      animateSwipe(direction);
    }

    function selectMonth(index, moveFocus = false) {
      month = index;
      tabs.forEach((tab, tabIndex) => {
        tab.setAttribute('aria-selected', String(tabIndex === month));
        tab.tabIndex = tabIndex === month ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tabs[month].id);
      if (moveFocus) tabs[month].focus();
      render();
      queuedDirection = 0;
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
      button.addEventListener('click', () => moveVideo(Number(button.dataset.showcaseStep)));
    });

    panel.removeAttribute('aria-label');
    panel.setAttribute('role', 'tabpanel');
    selectMonth(0);
    tabList.hidden = false;
    controls.hidden = false;
    sideCards.forEach(card => { card.hidden = false; });
  }
}
