(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const SVG = 'http://www.w3.org/2000/svg';
  const { t, setLocale } = window.bridgeMessages;
  let NAMES, BASIC, ADVANCED, PROBLEMS, BUSY, GUIDE;
  function labels() {
    const CAPTURE = {
      gfxcapture: t('graphicsCapture'), ddagrab: t('duplication'),
      screencapturekit: 'ScreenCaptureKit', avfoundation: 'AVFoundation',
    };
    NAMES = {
      capture: CAPTURE,
      keyframe_seconds: { 1: t('oneSecond'), 3: t('threeSeconds') },
      h264_profile: { high: t('high'), baseline: t('baseline') },
      preset: { p1: 'p1', p4: 'p4' },
      usb_write_size: { 16384: '16 KB', 2048: '2 KB' },
    };
    BASIC = [
      { key: 'display_index', label: t('display'), kind: 'display' },
      { key: 'fps', label: t('fps'), kind: 'segment',
        info: t('fpsHelp') },
      { key: 'bitrate_mbps', label: t('bitrate'), kind: 'select',
        info: t('bitrateHelp') },
      { key: 'show_cursor', label: t('cursor'), kind: 'switch' },
    ];
    ADVANCED = [
      { key: 'capture', label: t('capture'), kind: 'select', windows: true,
        info: t('captureHelp') },
      { key: 'keyframe_seconds', label: t('keyframe'), kind: 'select',
        info: t('keyframeHelp') },
      { key: 'h264_profile', label: t('profile'), kind: 'select',
        info: t('profileHelp') },
      { key: 'preset', label: t('preset'), kind: 'select', windows: true,
        info: t('presetHelp') },
      { key: 'adaptive_quant', label: t('aq'), kind: 'switch', windows: true,
        info: t('aqHelp') },
      { key: 'low_latency', label: t('lowLatency'), kind: 'switch',
        info: t('latencyHelp') },
      { key: 'usb_write_size', label: t('usbSize'), kind: 'select',
        info: t('usbHelp') },
    ];
    // headline and recovery for each problem the engine reports
    PROBLEMS = {
      virtual_flight: [t('waitFlight'), t('waitFlightHelp')],
      unplugged: [t('disconnected'), t('reconnect')],
      slow_link: [t('slow'), t('slowHelp')],
      rejected: [t('rejected'), t('rejectedHelp')],
      unsupported: [t('unsupported'), t('models')],
      oversize: [t('large'), t('lower')],
      no_video: [t('noVideo'), t('noVideoHelp')],
      encoder: [t('captureFailed'), null],
      other: [t('stopped'), null],
    };
    BUSY = { checking: [t('starting'), t('checking')], connecting: [t('connecting'), ''],
      ready: [t('connecting'), ''] };
    GUIDE = {
      welcome: [t('welcome'), t('welcomeText')],
      driver: [t('installDriver'), t('driverText')],
      screen: [t('screen'), t('screenText')],
      cable: [t('cable'), t('cableText')],
      display: [t('chooseDisplay'), t('displayText')],
      flight: [t('flight'), t('flightText')],
      done: [t('streaming'), t('doneText')],
    };
  }
  const params = new URLSearchParams(location.search);
  const demo = location.protocol === 'file:' || params.has('demo');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let api, snap, toastTimer, painted, updating, updateVersion, language, scenes = 0;
  const drawn = {}, controls = {};
  const guide = { open: false, step: 'welcome' };

  function el(tag, props = {}, ...children) {
    const node = props.svg ? document.createElementNS(SVG, tag) : document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === 'svg') continue;
      if (key === 'text') node.textContent = value;
      else if (key in node && !props.svg) node[key] = value;
      else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
  }
  // redraw a region only when its data changes, so focus and open menus survive polling
  function once(key, signature, draw) {
    const text = JSON.stringify(signature);
    if (drawn[key] !== text) { drawn[key] = text; draw(); }
  }
  function morph(change) {
    if (document.startViewTransition && !calm.matches) document.startViewTransition(change);
    else change();
  }
  function toast(text) {
    const node = $('#toast');
    node.textContent = text;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.hidden = true; }, 2600);
  }
  const active = s => !['idle', 'error'].includes(s.phase);
  const firmware = d => (d.version ? t('firmware', d.version) : t('build', d.build));
  const untested = d => t('untested', d.build);
  const start = () => api.start().then(refresh), stop = () => api.stop().then(refresh);

  const detail = problem => (language === 'zh-CN' && problem.message_zh || problem.message || '').split('\n')[0];
  const errorText = result => (language === 'zh-CN' && result.error_zh) || result.error;

  // one drawing for every state: computer, cable, goggles
  function scene() {
    const id = `scene${++scenes}`;
    const desk = '<rect class="wall" width="200" height="126"/><rect class="win" x="16" y="14" width="104" height="70" rx="6"/>'
      + '<path class="line" d="M28 32h56M28 44h80M28 56h44"/><rect class="win" x="98" y="50" width="86" height="54" rx="6"/>'
      + '<path class="line" d="M110 68h46M110 80h60"/><rect class="dock" x="60" y="110" width="80" height="10" rx="5"/>'
      + '<path class="cursor" d="M0 0v16l4.2-3.8 2.8 6.3 2.6-1.2-2.7-6.1H12z"/>';
    const holder = el('div');
    holder.innerHTML = `<svg class="scene" viewBox="0 0 600 220" role="img">
      <defs>
        <clipPath id="${id}-screen"><rect x="50" y="34" width="200" height="126" rx="5"/></clipPath>
        <clipPath id="${id}-left"><circle cx="451.2" cy="105.8" r="25.4"/></clipPath>
        <clipPath id="${id}-right"><circle cx="530.4" cy="105.8" r="25.4"/></clipPath>
      </defs>
      <rect class="lid" x="40" y="24" width="220" height="146" rx="12"/>
      <g clip-path="url(#${id}-screen)"><g transform="translate(50 34)">${desk}</g></g>
      <rect class="base" x="16" y="172" width="268" height="12" rx="6"/>
      <path class="cable" d="M284 178C340 178 340 112 384 112"/>
      <circle class="pulse" r="4"/>
      <rect class="plug" x="384" y="104" width="16" height="16" rx="4"/>
      <path class="visor" d="M398.4 92.6c0-19.8 13.2-33 33-33h118.8c19.8 0 33 13.2 33 33V119c0 23.1-16.5 39.6-39.6 39.6-13.2 0-23.1-6.6-29.7-16.5l-6.6-9.9a19.8 19.8 0 0 0-33 0l-6.6 9.9c-6.6 9.9-16.5 16.5-29.7 16.5-23.1 0-39.6-16.5-39.6-39.6z"/>
      <circle class="lens" cx="451.2" cy="105.8" r="26.4"/><circle class="lens" cx="530.4" cy="105.8" r="26.4"/>
      <g class="view" clip-path="url(#${id}-left)"><g transform="translate(409.2 79.3) scale(.42)">${desk}</g></g>
      <g class="view" clip-path="url(#${id}-right)"><g transform="translate(488.4 79.3) scale(.42)">${desk}</g></g>
      <circle cx="451.2" cy="105.8" r="26.4"/><circle cx="530.4" cy="105.8" r="26.4"/>
      <g class="tag"><rect x="401" y="178" width="180" height="30" rx="15"/><text x="491" y="198"></text></g>
      <g class="badge driver"><circle cx="258" cy="28" r="13"/><path d="M258 21v8M258 34.5v.2"/></g>
      <g class="badge fault"><circle cx="584" cy="58" r="13"/><path d="M584 51v8M584 64.5v.2"/></g>
    </svg>`;
    const svg = holder.firstElementChild;
    $('.tag text', svg).textContent = t('path');
    svg.style.setProperty('--len', `${$('.cable', svg).getTotalLength()}px`);
    return svg;
  }

  function model(s) {
    const o = s.options, c = s.checks, phase = s.phase, problem = s.problem || {};
    const display = s.displays.find(d => d.index === o.display_index) || s.displays[0];
    const bitrate = o.bitrate_mbps ?? s.choices.bitrates[o.fps].auto;
    const live = phase === 'streaming', failed = phase === 'error';
    const fault = failed || phase === 'waiting' ? (PROBLEMS[problem.code] || PROBLEMS.other) : null;
    const cableFault = ['unplugged', 'slow_link'].includes(problem.code) && phase === 'waiting';

    let headline, subline, look, action = { label: t('start'), kind: 'start', run: start };
    if (!c.driver.ok) {
      [headline, subline, look] = [t('installDriver'), GUIDE.driver[1], 'driver'];
      action = { label: t('getDriver'), kind: 'start', run: () => openLink('driver') };
    } else if (!c.screen.ok) {
      [headline, subline, look] = [...GUIDE.screen, 'driver'];
      action = { label: t('openSettings'), kind: 'start', run: () => openLink('screen') };
    } else if (!c.ffmpeg.ok) {
      [headline, subline, look] = [t('noFfmpeg'), t('ffmpegHelp'), 'error'];
      action.disabled = true;
    } else if (fault) {
      headline = fault[0];
      subline = fault[1] || detail(problem);
      look = failed ? 'error' : cableFault ? 'unplugged' : 'waiting';
      action = failed ? { ...action, label: t('retry') } : { label: t('stop'), kind: 'stop', run: stop };
    } else if (live) {
      [headline, look] = [t('streamTo', s.device ? s.device.model : t('toGoggles')), 'streaming'];
      subline = t('quality', o.fps, bitrate);
      action = { label: t('stop'), kind: 'stop', run: stop };
    } else if (active(s)) {
      [headline, subline] = BUSY[phase] || [t('starting'), ''];
      look = 'waiting';
      action = { label: t('stop'), kind: 'stop', run: stop };
    } else if (c.attached === false) {
      [headline, subline, look] = [GUIDE.cable[0], GUIDE.cable[1], 'unplugged'];
      action.disabled = true;
    } else {
      // Virtual Flight cannot be detected before a stream starts, so say what to do instead of claiming readiness
      [headline, subline, look] = [GUIDE.flight[0], GUIDE.flight[1], 'idle'];
    }
    const stats = live && s.stats ? [`${Math.round(s.stats.fps)} fps`,
      t('maxFrame', Math.round(s.stats.frame_bytes_max / 1000), Math.round(s.frame_limit / 1000)),
      t('usbSend', s.stats.send_ms_p95.toFixed(1)), ...(s.oversize ? [t('skipped', s.oversize)] : [])].join(' · ') : '';
    const checks = [];
    if (c.driver.needed) checks.push([t('driver'), c.driver.ok ? 'done' : 'attention', c.driver.ok ? t('installed') : t('missing')]);
    if (c.screen.needed) checks.push([t('recording'), c.screen.ok ? 'done' : 'attention', c.screen.ok ? t('allowed') : t('denied')]);
    const d = s.device;
    checks.push([d ? d.model : t('goggles'),
      d && d.tested === false ? 'attention' : c.attached ? 'done' : c.attached === false && c.driver.ok ? 'attention' : 'todo',
      d ? firmware(d) : c.attached ? t('connected') : c.attached === false ? t('offline') : t('unchecked')]);
    const notice = d && d.tested === false ? [untested(d), t('tested', d.tested_versions.join(t('separator')))].join(' ') : '';
    checks.push([t('virtualFlight'), live || phase === 'ready' ? 'done' : active(s) && !cableFault ? 'busy' : 'todo',
      live || phase === 'ready' ? t('open') : active(s) && !cableFault ? t('waiting') : t('onStart')]);
    return { display, headline, subline, look, action, stats, checks, notice };
  }

  function setOptions(options) {
    return api.set_options(options).then(result => {
      if (result.error) toast(errorText(result));
      return refresh();
    });
  }

  function thumbs(node, s) {
    once(`thumbs-${node.id}`, [s.displays, s.options.display_index], () => {
      node.setAttribute('role', 'radiogroup');
      node.setAttribute('aria-label', t('display'));
      node.replaceChildren(...s.displays.map(d => {
        const button = el('button', { className: 'display', type: 'button', role: 'radio', text: String(d.index + 1),
          title: `${t('display')} ${d.index + 1}: ${d.width} × ${d.height}${d.hz ? `, ${d.hz} Hz` : ''}` });
        button.setAttribute('aria-checked', d.index === s.options.display_index);
        button.setAttribute('aria-label', button.title);
        button.style.aspectRatio = d.width / d.height;
        button.onclick = () => setOptions({ display_index: d.index });
        return button;
      }));
    });
  }

  function buildRows(target, rows) {
    for (const row of rows) {
      const label = el('span', { className: 'row-label' }, el('span', { text: row.label }));
      if (row.info) {
        const icon = el('svg', { svg: true, viewBox: '0 0 16 16', 'aria-hidden': 'true' },
          el('circle', { svg: true, cx: 8, cy: 8, r: 6.4 }), el('path', { svg: true, d: 'M8 7.3v3.6M8 4.9v.2' }));
        const tip = el('span', { className: 'tip', role: 'tooltip', id: `tip-${row.key}`, text: row.info });
        const button = el('button', { className: 'info', type: 'button' }, icon);
        button.setAttribute('aria-label', t('about', row.label));
        button.setAttribute('aria-describedby', tip.id);
        label.append(el('span', { className: 'hint' }, button, tip));
      }
      let control;
      if (row.kind === 'select') {
        control = el('select', { id: `opt-${row.key}` });
        control.setAttribute('aria-label', row.label);
        control.onchange = () => {
          const raw = control.value;
          setOptions({ [row.key]: raw === '' ? null : Number.isNaN(Number(raw)) ? raw : Number(raw) });
        };
      } else if (row.kind === 'switch') {
        const input = el('input', { type: 'checkbox', role: 'switch' });
        input.setAttribute('aria-label', row.label);
        input.onchange = () => setOptions({ [row.key]: input.checked });
        control = el('label', { className: 'switch' }, input, el('span', { className: 'track' }));
      } else if (row.kind === 'segment') {
        control = el('div', { className: 'segmented', role: 'radiogroup' }, el('span', { className: 'thumb' }));
        control.setAttribute('aria-label', row.label);
      } else {
        control = el('div', { className: 'thumbs', id: 'display-picker' });
      }
      controls[row.key] = control;
      const node = el('div', { className: 'row' }, label, control);
      if (row.windows) node.dataset.windows = '';
      target.append(node);
    }
  }

  function fill(key, values, labels, current) {
    const node = controls[key];
    once(`select-${key}`, [values, labels], () => {
      node.replaceChildren(...values.map(value => el('option', { value: value ?? '', text: labels[value ?? ''] ?? String(value) })));
    });
    if (document.activeElement !== node) node.value = current ?? '';
  }

  function placeThumb() {
    const chosen = $('input:checked', controls.fps);
    if (!chosen || !chosen.parentElement.offsetWidth) return;
    const thumb = $('.thumb', controls.fps).style;
    thumb.setProperty('--x', `${chosen.parentElement.offsetLeft}px`);
    thumb.setProperty('--w', `${chosen.parentElement.offsetWidth}px`);
  }

  function paint(s, m) {
    const o = s.options;
    document.body.dataset.phase = s.phase;
    $('#headline').textContent = m.headline;
    $('#subline').textContent = m.subline || '';
    $('#stats').textContent = m.stats;
    $('#notice').textContent = m.notice;
    const button = $('#action');
    button.textContent = m.action.label;
    button.dataset.kind = m.action.kind;
    button.disabled = Boolean(m.action.disabled || updating);
    button.onclick = m.action.run;
    const picture = $('.stage .scene');
    picture.dataset.state = m.look;
    picture.setAttribute('aria-label', m.headline);
    $('#version').textContent = `${s.app.name} ${s.app.version}`;
    $('#update').hidden = !s.app.updatable;

    once('checks', m.checks, () => {
      $('#checks').replaceChildren(...m.checks.map(([name, state, note]) => {
        const icon = el('svg', { svg: true, viewBox: '0 0 18 18', 'aria-hidden': 'true' },
          state === 'busy' ? el('path', { svg: true, d: 'M9 1.8A7.2 7.2 0 1 1 1.8 9' }) : el('circle', { svg: true, cx: 9, cy: 9, r: 7.2 }),
          el('path', { svg: true, d: state === 'done' ? 'm5.8 9.3 2.2 2.2 4.2-4.6' : state === 'attention' ? 'M9 5.4v4.2M9 12.3v.2' : '' }));
        const item = el('li', {}, icon, el('b', { text: name }), el('span', { text: note }));
        item.dataset.state = state;
        return item;
      }));
    });

    const locked = active(s);
    $('#options').disabled = locked;
    $('#locked').hidden = !locked;
    for (const node of $$('[data-windows]')) node.hidden = s.app.platform !== 'win32';
    once('display-row', s.displays.length, () => {
      const row = controls.display_index;
      row.className = s.displays.length > 1 ? 'thumbs' : 'row-value';
      // the row switches between buttons and plain text, so the buttons must be drawn again next time
      delete drawn['thumbs-display-picker'];
    });
    if (s.displays.length > 1) thumbs(controls.display_index, s);
    else if (m.display) controls.display_index.textContent = `${m.display.width} × ${m.display.height}`;
    once('fps', s.choices.fps, () => {
      controls.fps.append(...s.choices.fps.map(fps => {
        const input = el('input', { type: 'radio', name: 'fps', value: fps });
        input.onchange = () => {
          const allowed = snap.choices.bitrates[fps].allowed.includes(snap.options.bitrate_mbps);
          setOptions(allowed ? { fps } : { fps, bitrate_mbps: null });
        };
        return el('label', {}, input, el('span', { text: String(fps) }));
      }));
    });
    for (const input of $$('input', controls.fps)) input.checked = Number(input.value) === o.fps;
    once('thumb', o.fps, placeThumb);
    const rates = s.choices.bitrates[o.fps];
    fill('bitrate_mbps', [null, ...rates.allowed],
      { '': t('automatic', rates.auto), ...Object.fromEntries(rates.allowed.map(r => [r, `${r} Mbps`])) }, o.bitrate_mbps);
    for (const key of ['capture', 'keyframe_seconds', 'h264_profile', 'preset', 'usb_write_size']) {
      fill(key, s.choices[key], NAMES[key], o[key]);
    }
    for (const key of ['show_cursor', 'adaptive_quant', 'low_latency']) $('input', controls[key]).checked = Boolean(o[key]);
  }

  function render() {
    const m = model(snap);
    const key = [m.headline, m.action.label].join('|');
    // cross-fade only when the window says something new, not on every poll
    if (painted && painted !== key && !guide.open) morph(() => paint(snap, m));
    else paint(snap, m);
    painted = key;
    renderGuide();
    rest();
  }

  const guideSteps = s => ['welcome', ...(s.checks.driver.needed ? ['driver'] : []), ...(s.checks.screen.needed ? ['screen'] : []), 'cable',
    ...(s.displays.length > 1 ? ['display'] : []), 'flight', 'done'];

  function go(step) {
    const change = () => { guide.step = step; renderGuide(); };
    if (guide.open && guide.step !== step && document.body.classList.contains('guiding')) morph(change);
    else change();
  }
  function next() {
    const steps = guideSteps(snap);
    go(steps[Math.min(steps.indexOf(guide.step) + 1, steps.length - 1)]);
  }
  function openGuide(step) {
    guide.open = true;
    guide.step = step;
    $('#guide').classList.add('open');
    renderGuide();
    document.body.classList.add('guiding');
  }
  function closeGuide() {
    guide.open = false;
    $('#guide').classList.remove('open');
    document.body.classList.remove('guiding');
    if (!snap.onboarded) api.finish_setup().then(refresh);
  }
  // where a returning user lands in the guide
  function resumeStep(s) {
    if (s.phase === 'streaming') return 'done';
    if (!s.checks.driver.ok) return 'driver';
    if (!s.checks.screen.ok) return 'screen';
    return s.checks.attached === false ? 'cable' : 'flight';
  }

  function renderGuide() {
    if (!guide.open) return;
    const s = snap, steps = guideSteps(s);
    const at = Math.max(steps.indexOf(guide.step), 0), step = steps[at];
    guide.step = step;
    $('#guide-title').textContent = GUIDE[step][0];
    $('#guide-text').textContent = GUIDE[step][1];
    once('dots', steps.length, () => $('#dots').replaceChildren(...steps.map(() => el('i'))));
    $$('#dots i').forEach((dot, i) => { dot.className = i === at ? 'current' : i < at ? 'past' : ''; });
    const picker = $('#guide-picker');
    picker.hidden = step !== 'display';
    thumbs(picker, s);

    // a detected step shows a check and waits for the user to continue
    let label = t('continue'), kind = 'start', run = next, disabled = false, status = '', state = '';
    let look = { welcome: 'welcome', driver: 'driver', screen: 'driver', cable: 'unplugged', display: 'idle', flight: 'idle', done: 'streaming' }[step];
    if (step === 'welcome') {
      label = t('setup');
    } else if (step === 'driver') {
      if (s.checks.driver.ok) [status, state, look] = [t('driverReady'), 'done', 'unplugged'];
      else [label, run, status, state] = [t('getDriver'), () => openLink('driver'), t('waitDriver'), 'waiting'];
    } else if (step === 'screen') {
      if (s.checks.screen.ok) [status, state, look] = [t('screenReady'), 'done', 'unplugged'];
      else [label, run, status, state] = [t('openSettings'), () => openLink('screen'), t('waitPermission'), 'waiting'];
    } else if (step === 'cable') {
      const d = s.device;
      if (s.checks.attached === true && d && d.tested === false) [status, state, look] = [t('connectedDevice', d.model, untested(d)), 'warn', 'idle'];
      else if (s.checks.attached === true) [status, state, look] = [d ? t('connectedDevice', d.model, firmware(d)) : t('attached'), 'done', 'idle'];
      else if (s.checks.attached === null) status = t('unknownUsb');
      else [disabled, status, state] = [true, t('waitCable'), 'waiting'];
    } else if (step === 'flight') {
      if (s.phase === 'streaming') return go('done');
      if (s.phase === 'error') {
        const fault = PROBLEMS[s.problem.code] || PROBLEMS.other;
        [label, run, state, look] = [t('retry'), start, 'bad', 'error'];
        status = t('fault', fault[0], fault[1] || detail(s.problem));
      } else if (active(s)) {
        [label, kind, run, state, look] = [t('cancel'), 'stop', stop, 'waiting', 'waiting'];
        status = s.phase === 'waiting' ? (PROBLEMS[s.problem.code] || PROBLEMS.other)[0] : (BUSY[s.phase] || [t('starting')])[0];
      } else {
        [label, run] = [t('start'), start];
      }
    } else if (step === 'done') {
      [label, run] = [t('done'), closeGuide];
    }
    $('.guide .scene').dataset.state = look;
    const button = $('#guide-action');
    button.textContent = label;
    button.dataset.kind = kind;
    button.disabled = disabled;
    button.onclick = run;
    $('#guide-status').dataset.state = state;
    const line = $('#guide-status-text');
    if (line.textContent !== status) {
      line.textContent = status;
      line.classList.remove('fresh');
      void line.offsetWidth;
      line.classList.add('fresh');
    }
    const skip = $('#guide-skip');
    skip.textContent = s.onboarded ? t('close') : t('skip');
    skip.style.visibility = step === 'done' ? 'hidden' : '';
  }

  // stop drawing when nobody is looking, so a running stream keeps the GPU to itself
  function rest() {
    const idle = document.hidden || (snap && snap.phase === 'streaming' && !document.hasFocus());
    document.documentElement.classList.toggle('asleep', Boolean(idle));
  }

  // the footer button checks for a release, then installs the one it found
  function updateLabel() {
    $('#update').textContent = updateVersion ? t(updating ? 'downloading' : 'updateTo', updateVersion) : t('checkUpdate');
  }

  async function checkUpdate(asked) {
    const button = $('#update');
    const found = await api.check_update();
    if (found.version) {
      updateVersion = found.version;
      updateLabel();
      button.onclick = async () => {
        if (demo) return toast(t('demoUpdate'));
        button.disabled = updating = true;
        updateLabel();
        const result = await api.install_update();
        if (!result.error) return;
        toast(errorText(result));
        button.disabled = updating = false;
        updateLabel();
      };
    } else if (asked) toast(errorText(found) || t('current'));
  }

  function applyLanguage(next) {
    language = next;
    setLocale(language);
    document.documentElement.lang = language;
    labels();
    for (const node of $$('[data-i18n]')) node.textContent = t(node.dataset.i18n);
    for (const node of $$('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
    for (const button of $$('.language')) {
      button.lang = language === 'en' ? 'zh-CN' : 'en';
      button.textContent = language === 'en' ? '简体中文' : 'English';
    }
    // Rebuild translated controls once, without restarting the stream or leaving the guide.
    for (const key of Object.keys(drawn)) delete drawn[key];
    painted = null;
    for (const slot of $$('[data-scene]')) slot.replaceChildren(scene());
    $('#basic').replaceChildren();
    $('#advanced').replaceChildren();
    buildRows($('#basic'), BASIC);
    buildRows($('#advanced'), ADVANCED);
    updateLabel();
    $('#toast').hidden = true;
    $('#demo').hidden = !demo;
  }

  async function refresh() {
    snap = await api.snapshot();
    if (language !== snap.language) applyLanguage(snap.language);
    render();
  }

  function loop() {
    const again = () => setTimeout(loop, snap && active(snap) ? 1000 : 500);
    if (document.hidden) again();
    else refresh().catch(error => console.error(error)).finally(again);
  }

  const openLink = name => demo ? toast(t('demoLink')) : api.open_link(name);

  async function boot(backend) {
    api = backend;
    for (const button of $$('.language')) button.onclick = async () => {
      try {
        const result = await api.set_language(button.lang);
        if (!result.ok) throw new Error('language');
        await refresh();
      } catch {
        toast(t('languageError'));
      }
    };
    for (const node of $$('[data-link]')) node.onclick = () => openLink(node.dataset.link);
    $('#diagnostics').onclick = () => demo ? toast(t('demoCopy')) :
      api.diagnostics().then(() => toast(t('copied'))).catch(() => toast(t('copyError')));
    $('#open-guide').onclick = () => openGuide(resumeStep(snap));
    $('#guide-skip').onclick = closeGuide;
    addEventListener('keydown', event => {
      if (!guide.open) return;
      if (event.key === 'Escape') closeGuide();
      if (event.key === 'Enter' && document.activeElement === document.body) $('#guide-action').click();
    });
    addEventListener('resize', placeThumb);
    for (const name of ['visibilitychange', 'focus', 'blur']) addEventListener(name, rest);
    $('#guide').hidden = false;
    $('#update').onclick = () => checkUpdate(true);
    await refresh();
    if (snap.app.updatable) checkUpdate(false);
    if (!snap.onboarded || params.has('step')) openGuide(params.get('step') || 'welcome');
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));
    loop();
  }

  // opened as a plain file, or with ?demo, the window runs on a simulated backend
  if (demo) {
    const script = el('script', { src: 'demo.js' });
    script.onload = () => boot(window.demoBackend);
    document.head.append(script);
  } else if (window.pywebview && window.pywebview.api) {
    boot(window.pywebview.api);
  } else {
    window.addEventListener('pywebviewready', () => boot(window.pywebview.api), { once: true });
  }
})();
