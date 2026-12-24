/* 作品集交互
   胶囊指示器 / 标签切换 / 步骤联动 / 入场 / 卡片高光 / 幕布转场 / 大图查看 */
(function () {
  var doc = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- 胶囊导航指示器 ---------- */
  var pill = doc.querySelector('[data-pill]');
  if (pill) {
    var ind = pill.querySelector('.pill-ind');
    var links = Array.prototype.slice.call(pill.querySelectorAll('a'));
    var current = pill.querySelector('a[aria-current]') || links[0];
    var move = function (el) {
      if (!el || !ind) return;
      ind.style.width = el.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + el.offsetLeft + 'px)';
    };
    links.forEach(function (a) {
      a.addEventListener('mouseenter', function () { move(a); });
      a.addEventListener('focus', function () { move(a); });
    });
    pill.addEventListener('focusout', function (e) {
      if (!pill.contains(e.relatedTarget)) move(current);
    });
    pill.addEventListener('mouseleave', function () { move(current); });
    window.addEventListener('resize', function () { move(current); });
    window.addEventListener('load', function () { move(current); });
    move(current);
  }

  /* ---------- 标签切换 ---------- */
  doc.querySelectorAll('[data-tabs]').forEach(function (root) {
    var btns = Array.prototype.slice.call(root.querySelectorAll('[data-tab]'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('[data-panel]'));
    if (!btns.length) return;
    btns.forEach(b => {
      const match = panels.filter(p => p.dataset.panel === b.dataset.tab);
      b.id = root.dataset.tabs+'-tab-'+b.dataset.tab;
      match.forEach((p,i) => {
        p.id = b.id+'-panel-'+i;
        p.setAttribute('role','tabpanel');
        p.setAttribute('aria-labelledby', b.id);
      });
      b.setAttribute('aria-controls',match.map(p=>p.id).join(' '));
    });
    var set = function (key) {
      root.dataset.state = key;
      btns.forEach(function (b) {
        b.setAttribute('aria-selected', b.dataset.tab === key ? 'true' : 'false');
        b.tabIndex = b.dataset.tab === key ? 0 : -1;
      });
      panels.forEach(function (p) { p.hidden = p.dataset.panel !== key; });
      if (root.querySelector('.stage')) {
        var stage = root.querySelector('.stage');
        if (stage) {
          stage.dataset.state = key;
          stage.setAttribute('aria-label', '放大查看水量平衡示意图。当前状态为' + ({ok:'资料完整',warn:'待确认',block:'缺少关键字段'}[key] || key));
        }
      }
    };
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { set(b.dataset.tab); });
      b.addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
        e.preventDefault();
        var n = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
        n.focus(); set(n.dataset.tab);
      });
    });
    set(root.dataset.state || btns[0].dataset.tab);
  });

  /* ---------- 入场 ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var sel = '.hero-h, .hero-sub, .cue, .sec-mark, .sec-head, .cards .pcard, .stats, .timeline, .ov-grid,' +
      '.split, .tri, .video-block, .edgegrid, .next .pcard, .foot .fgrid, .foot .fbottom';
    var nodes = Array.prototype.slice.call(doc.querySelectorAll(sel));
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    nodes.forEach(function (n, i) {
      n.classList.add('rv');
      var sibs = Array.prototype.slice.call(n.parentElement.children).filter(function (x) { return x.classList.contains('rv'); });
      var k = sibs.indexOf(n);
      if (k > 0) n.style.transitionDelay = Math.min(k, 4) * 70 + 'ms';
      io.observe(n);
    });
    var imgs = Array.prototype.slice.call(doc.querySelectorAll('.rv-img'));
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    imgs.forEach(function (n) { io2.observe(n); });
  }

  // A short particle response stays on the control, away from the work itself.
  doc.addEventListener('click', e => {
    if (!e.detail || matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
    const target = e.target.closest('.controls button, .tabs button, .step-menu button, .motion');
    if (!target || target.closest('dialog')) return;
    for (let i=0; i<9; i++) {
      const mote = doc.createElement('i');
      mote.className='feedback-dot';
      const a=i*2.4, r=16+i*2.3;
      mote.style.left=e.clientX+'px';
      mote.style.top=e.clientY+'px';
      doc.body.append(mote);
      const emission=mote.animate([
        {transform:'scale(1)',opacity:1},
        {transform:'translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) scale(.25)',opacity:0}
      ],{duration:380+i*14,easing:'ease-out'});
      emission.onfinish=emission.oncancel=()=>mote.remove();
    }
  });
  /* ---------- 卡片高光 ---------- */
  if (fine) {
    doc.querySelectorAll('.pcard').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* Native scroll keeps wheel, touch, trackpad, and history behavior intact. */
  var curtain = doc.querySelector('.curtain');
  var projectNames = ['gold.html', 'uav.html', 'mine.html', 'agv.html', 'yuexiu.html', 'twin.html'];
  var sourceParam = new URLSearchParams(window.location.search).get('from');
  var allowedSources = ['preview.html', 'index.html', 'ai.html', 'robotics.html', '3d context/index.html'];
  var sourceUrl = allowedSources.indexOf(sourceParam) !== -1 ? sourceParam : '';
  var here = window.location.pathname.split('/').pop();
  var sourcePage = window.location.pathname.indexOf('/3d%20context/') !== -1 || window.location.pathname.indexOf('/3d context/') !== -1 ? '3d context/index.html' : here;
  var projectPage = projectNames.indexOf(here) !== -1;
  if (projectPage) {
    var back = doc.querySelector('.back');
    if (back && sourceUrl) {
      back.href = '../' + sourceUrl + (sourceUrl.startsWith('3d') ? '' : '#work');
      if (sourceUrl.startsWith('3d')) back.lastChild.textContent = ' 返回点云场景';
    }
  }
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.altKey || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var href = a.getAttribute('href');
    if (a.matches('[href*="work/"], .peer')) {
      try {
        var linkUrl = new URL(a.href, window.location.href);
        var destination = linkUrl.pathname.split('/').pop();
        if (projectNames.indexOf(destination) !== -1 && destination !== here) {
          linkUrl.searchParams.set('from', projectPage ? (sourceUrl || 'index.html') : (sourcePage || 'index.html'));
          a.href = linkUrl.href;
        }
      } catch (_) { /* Leave malformed or non-URL links to the browser. */ }
    }
    if (href && href[0] === '#' && href.length > 1) {
      var el = doc.getElementById(href.slice(1));
      if (el) { e.preventDefault(); el.scrollIntoView({behavior: reduce ? 'instant' : 'smooth', block: 'start'}); }
      return;
    }
    if (!curtain || reduce || !href || href.indexOf('mailto:') === 0 || href.indexOf('http') === 0) return;
    e.preventDefault(); curtain.classList.add('out'); setTimeout(function () { window.location.href = a.href; }, 400);
  });
  if (curtain) {
    window.addEventListener('pageshow', function (ev) {
      if (ev.persisted) curtain.classList.remove('out');
    });
  }


  /* 同一组图片共用说明、页码与原图查看器。无脚本时直接展示全部内容。 */
  const viewer = doc.createElement('dialog');
  viewer.id = 'viewer';
  viewer.setAttribute('aria-label', '图片预览');
  viewer.innerHTML = '<div class="canvas"><img alt=""></div><div class="controls"><span class="caption" aria-live="polite"></span><button class="scale" type="button">原尺寸</button><button class="close" aria-label="关闭预览" type="button">×</button></div>';
  doc.body.append(viewer);
  const canvas = viewer.querySelector('.canvas');
  const photo = canvas.querySelector('img');
  const zoom = viewer.querySelector('.scale');
  const close = viewer.querySelector('.close');
  const caption = viewer.querySelector('.caption');
  let activeReel;
  function resizePhoto(large) {
    canvas.classList.toggle('large', large);
    zoom.textContent = large ? '适应窗口' : '原尺寸';
    canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
    canvas.scrollTop = (canvas.scrollHeight - canvas.clientHeight) / 2;
  }
  function toggleSize() { resizePhoto(!canvas.classList.contains('large')); }
  function openStaticImage(src, alt) {
    activeReel = function () {};
    photo.src = src;
    photo.alt = alt;
    caption.textContent = alt;
    viewer.querySelectorAll('.prev,.next-slide').forEach(b=>b.hidden=true);
    viewer.showModal();
  }
  zoom.onclick = toggleSize;
  photo.onclick = toggleSize;
  close.onclick = () => viewer.close();
  viewer.addEventListener('click', e => { if (e.target === viewer || e.target === canvas) viewer.close(); });
  viewer.addEventListener('close', () => {
    activeReel = null;
    resizePhoto(false);
    viewer.querySelectorAll('.prev,.next-slide').forEach(b=>b.hidden=false);
    const opener = doc.querySelector('.reel[data-viewing]');
    if (opener) {
      delete opener.dataset.viewing;
      opener.querySelector('.slide:not([hidden]) .shot').focus({preventScroll:true});
    }
  });
  var diagramStage = doc.querySelector('[data-tabs="gold"] .stage');
  if (diagramStage) {
    var showDiagram = function () {
      var svg = diagramStage.querySelector('svg');
      if (!svg) return;
      var clone = svg.cloneNode(true);
      clone.setAttribute('width', '1800');
      clone.setAttribute('height', '860');
      clone.querySelectorAll('.state-text').forEach(n=>{
        if(!n.classList.contains('state-'+diagramStage.dataset.state) && !(n.classList.contains('state-normal')&&diagramStage.dataset.state==='ok')) n.remove();
      });
      var source = new XMLSerializer().serializeToString(clone);
      openStaticImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source), '水量平衡示意图 · ' + ({ok:'资料完整',warn:'待确认',block:'缺少关键字段'}[diagramStage.dataset.state] || '')); 
    };
    diagramStage.addEventListener('click', showDiagram);
    diagramStage.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showDiagram(); }
    });
  }
  function arrows(holder, change) {
    for (const direction of [-1, 1]) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = direction < 0 ? 'prev' : 'next-slide';
      button.setAttribute('aria-label', direction < 0 ? '上一张' : '下一张');
      button.textContent = direction < 0 ? '←' : '→';
      button.onclick = () => change(direction);
      holder.append(button);
    }
  }
  function navigation(root, change) {
    root.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      if (viewer.open && canvas.classList.contains('large')) return;
      if (e.target.closest('.step-menu')) {
        var tabs = Array.from(root.querySelectorAll('.step-menu button'));
        var at = tabs.indexOf(e.target);
        if (at >= 0) {
          e.preventDefault();
          var nextTab = tabs[(at + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          nextTab.focus();
          nextTab.click();
        }
        return;
      }
      e.preventDefault();
      change(e.key === 'ArrowRight' ? 1 : -1);
    });
    let start;
    root.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && !(viewer.open && canvas.classList.contains('large')) ? e.touches[0] : null;
    }, { passive:true });
    root.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (e.cancelable) e.preventDefault();
        change(dx < 0 ? 1 : -1);
      }
    }, { passive:false });
  }
  arrows(viewer.querySelector('.controls'), n => activeReel(n));
  navigation(viewer, n => activeReel(n));
  const number = n => String(n).padStart(2, '0');
  doc.querySelectorAll('.reel').forEach(root => {
    const slides = Array.from(root.children);
    const multiple = slides.length > 1;
    root.classList.toggle('single', !multiple);
    const toolbar = doc.createElement('div');
    toolbar.className = 'controls';
    toolbar.innerHTML = '<span class="counter"></span><span class="caption" aria-live="polite" aria-atomic="true"></span>';
    const info = toolbar.querySelector('.caption');
    const count = toolbar.querySelector('.counter');
    const process = root.classList.contains('process');
    const jumps = [];
    let index = 0;
    if (process) {
      const menu = doc.createElement('div');
      menu.className = 'step-menu';
      slides.forEach((slide, i) => {
        const step = slide.querySelector('.step');
        const key = Number(step.dataset.step);
        if (jumps[key]) return;
        const tab = doc.createElement('button');
        tab.type = 'button';
        tab.textContent = number(key + 1) + '　' + step.querySelector('h3').textContent.split(/[：，]/)[0];
        tab.onclick = () => show(i);
        menu.append(tab);
        jumps.push(tab);
      });
      root.prepend(menu);
    }
    function show(i) {
      if (!slides.length) return;
      const refocus = slides[index].contains(doc.activeElement);
      index = (i + slides.length) % slides.length;
      const current = slides[index];
      slides.forEach(slide => { slide.hidden = slide !== current; });
      if (refocus) current.querySelector('.shot').focus({preventScroll:true});
      if (process) {
        const key = Number(current.querySelector('.step').dataset.step);
        jumps.forEach((tab,k) => { tab.setAttribute('aria-pressed', k === key); tab.setAttribute('aria-current', k === key ? 'step' : 'false'); });
      }
      count.textContent = number(index + 1) + ' / ' + number(slides.length);
      info.textContent = current.querySelector('.legend').textContent;
      if (activeReel === change) {
        photo.src = current.querySelector('img').src;
        photo.alt = info.textContent;
        caption.textContent = count.textContent + '　' + info.textContent;
        resizePhoto(false);
      }
    }
    function change(n) { show(index + n); }
    root.querySelectorAll('button.shot').forEach(button => {
      button.onclick = () => {
        if (!viewer.showModal) return window.open(button.querySelector('img').src, '_blank');
        root.dataset.viewing = '';
        activeReel = change;
        viewer.querySelectorAll('.prev,.next-slide').forEach(button => button.hidden = !multiple);
        viewer.showModal();
        show(index);
      };
    });
    if (multiple) {
      arrows(toolbar, change);
      navigation(root, change);
    } else {
      count.hidden = true;
      root.removeAttribute('aria-roledescription');
    }
    root.append(toolbar);
    root.classList.add('ready');
    show(0);
  });
})();
