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
    const featureCard = showcase.querySelector('.showcase-card');
    let player = featureCard.querySelector('iframe');
    const english = document.documentElement.lang === 'en';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const demoUrl = player.getAttribute('src');
    let buffer = player.cloneNode();
    let bufferReady = false;
    let switching = false;
    let pendingDirection;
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

    function expose(frame, active) {
      frame.classList.toggle('showcase-buffer', !active);
      frame.style.zIndex = active ? '1' : '0';
      frame.tabIndex = active ? 0 : -1;
      if (active) frame.removeAttribute('aria-hidden');
      else frame.setAttribute('aria-hidden', 'true');
    }

    function markBuffered(event) {
      if (event.currentTarget !== buffer) return;
      bufferReady = true;
      swapPlayer();
    }

    async function swapPlayer() {
      if (switching || !bufferReady || pendingDirection === undefined) return;

      const direction = pendingDirection;
      pendingDirection = undefined;
      bufferReady = false;
      switching = true;
      [player, buffer] = [buffer, player];
      expose(player, true);
      expose(buffer, false);
      player.title = videoLabel();

      if (direction && !reducedMotion.matches && typeof player.animate === 'function') {
        const distance = Math.min(42, Math.round(featureCard.offsetWidth * .16)) * direction;
        const duration = 270;
        const easing = 'cubic-bezier(.22, 1, .36, 1)';
        const incoming = player.animate(
          [
            { transform: 'translateX(' + distance + 'px)', opacity: .56 },
            { transform: 'translateX(0)', opacity: 1 }
          ],
          { duration, easing }
        );
        const outgoing = buffer.animate(
          [
            { transform: 'translateX(0)', opacity: 1 },
            { transform: 'translateX(' + -distance + 'px)', opacity: .7 }
          ],
          { duration, easing }
        );
        sideCards[direction === 1 ? 1 : 0].animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(' + -direction * 9 + 'px)', offset: .36 },
            { transform: 'translateX(0)' }
          ],
          { duration, easing }
        );
        await Promise.allSettled([incoming.finished, outgoing.finished]);
      }

      // Reload the previous player after it is offscreen, so the next reel is buffered.
      buffer.setAttribute('src', demoUrl);
      switching = false;
    }

    function moveVideo(direction) {
      selectedClips[month] = wrap(selectedClips[month] + direction, clipCount);
      render();
      pendingDirection = direction;
      swapPlayer();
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
      render();
      if (changed) {
        pendingDirection = 0;
        swapPlayer();
      }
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

    expose(player, true);
    expose(buffer, false);
    player.addEventListener('load', markBuffered);
    buffer.addEventListener('load', markBuffered);
    player.after(buffer);

    panel.removeAttribute('aria-label');
    panel.setAttribute('role', 'tabpanel');
    selectMonth(0);
    tabList.hidden = false;
    controls.hidden = false;
    sideCards.forEach(card => { card.hidden = false; });
  }
}
