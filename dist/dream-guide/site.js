(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const header = $('.mast');
  const menu = $('.menu');
  const links = all('.mast nav a');
  const chapters = links.map(link => $(link.hash));
  function toggleMenu(open) {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => toggleMenu(!header.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', e => {
    if (!header.contains(e.relatedTarget)) toggleMenu(false);
  });
  let oldSection;
  function trackReading() {
    const area = document.documentElement;
    const progress = Math.min(1,Math.max(0,window.scrollY / (area.scrollHeight - area.clientHeight)));
    $('.reading').style.transform = 'scaleX(' + progress + ')';
    const active = chapters.filter(item => item.getBoundingClientRect().top < header.offsetHeight + 70).length - 1;
    if (oldSection === active) return;
    links.forEach((link,i) => {
      if (i === Math.max(0,active)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    oldSection = active;
  }
  window.addEventListener('scroll', trackReading, {passive:true});
  window.addEventListener('resize', trackReading);
  window.addEventListener('load', trackReading);
  trackReading();

  const hero = $('.hero');
  const slides = all('.slide');
  let slide = 0;
  function move(step) {
    slide = (slide + slides.length + step) % slides.length;
    hero.dataset.view = slide;
    slides.forEach((image,i) => {
      image.classList.toggle('active',slide === i);
      image.setAttribute('aria-hidden',String(i !== slide));
    });
    $('.counter b').textContent = String(slide+1).padStart(2,'0');
    $('.track i').style.transform = 'translateX(' + (100 * slide) + '%)';
    $('#slide-name').textContent = slides[slide].dataset.name + '，第 ' + (slide+1) + ' 张，共 ' + slides.length + ' 张';
  }
  all('[data-step]').forEach(button => button.onclick = () => move(Number(button.dataset.step)));
  $('.paging').addEventListener('keydown',e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      move(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let start;
  hero.addEventListener('touchstart',e => { start = e.touches.length === 1 ? e.touches[0] : null },{passive:true});
  hero.addEventListener('touchend',e => {
    if (!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy)) move(Math.sign(dx));
    start = null;
  },{passive:true});

  all('[data-switch]').forEach(group => {
    const buttons = all('button',group);
    const panels = all('[data-panel]',group);
    function select(index) {
      buttons.forEach((button,i) => {
        button.setAttribute('aria-pressed',String(i === index));
        panels[i].hidden = i !== index;
      });
      group.style.setProperty('--portion',index / (buttons.length-1));
    }
    buttons.forEach((button,i) => {
      button.onclick = () => select(i);
      button.onkeydown = e => {
        if (!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
        e.preventDefault();
        const step = ['ArrowRight','ArrowDown'].includes(e.key) ? 1 : -1;
        const index = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i+step+buttons.length)%buttons.length;
        select(index);
        buttons[index].focus();
      };
    });
  });

  const direction = $('#deviation');
  const pulses = $('.pulses');
  window.caneRhythm.draw($('.taps'),'ground');
  function indicate() {
    const angle = Number(direction.value);
    const {beats,status,signal} = window.caneRhythm.describe(angle);
    const label = status+' · '+signal;
    $('#needle').setAttribute('transform', 'rotate('+angle+' 240 285)');
    pulses.dataset.beats=String(beats);
    window.caneRhythm.draw($('.bars'),beats);
    direction.setAttribute('aria-valuetext',label);
    $('#signal').textContent = label;
  }
  direction.addEventListener('input',indicate);
  all('[data-angle]').forEach(button => {
    button.onclick = () => {
      direction.value = button.dataset.angle;
      indicate();
      direction.focus({preventScroll:true});
    };
  });
  indicate();

  const viewer = $('#viewer');
  const pane = $('.pane');
  const full = $('img',pane);
  const zoom = $('#scale');
  function setZoom(large,x=.5,y=.5) {
    pane.classList.toggle('large',large);
    zoom.textContent = large ? '−' : '+';
    zoom.setAttribute('aria-label',large ? '适应屏幕' : '放大图片');
    zoom.setAttribute('aria-pressed',String(large));
    if (large) {
      pane.scrollLeft = x*pane.scrollWidth - pane.clientWidth/2;
      pane.scrollTop = y*pane.scrollHeight - pane.clientHeight/2;
    }
  }
  all('a.zoom').forEach(link => link.addEventListener('click',e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || typeof viewer.showModal !== 'function') return;
    e.preventDefault();
    const title = link.dataset.caption || $('img',link).alt;
    $('#caption').textContent = full.alt = title;
    full.classList.toggle('portrait',link.classList.contains('technical'));
    full.src = link.href;
    setZoom(false);
    viewer.showModal();
  }));
  $('#dismiss').onclick = () => viewer.close();
  viewer.onclose = () => full.removeAttribute('src');
  pane.onclick = e => {
    if (e.target === pane) viewer.close();
    else if (e.target === full) {
      const rect = full.getBoundingClientRect();
      setZoom(!pane.classList.contains('large'),(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
    }
  };
  zoom.onclick = () => setZoom(!pane.classList.contains('large'));
})();
