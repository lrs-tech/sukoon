(() => {
  'use strict';
  const items = [
    'Feeling nervous, anxious or on edge',
    'Not being able to stop or control worrying',
    'Worrying too much about different things',
    'Trouble relaxing',
    'Being so restless that it is hard to sit still',
    'Becoming easily annoyed or irritable',
    'Feeling afraid as if something awful might happen'
  ];
  const options = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];
  const bands = [
    ['Minimal', 'You reported few anxiety symptoms. If something is still weighing on you, it’s okay to talk about it. You don’t need a higher score to ask for help.'],
    ['Mild', 'Some anxiety has been showing up lately. You might tell a friend what’s on your mind. If it’s affecting your sleep, studies or relationships, consider talking to a counsellor.'],
    ['Moderate', 'These symptoms are worth discussing with a counsellor or doctor. Consider booking a conversation with LUMS CAPS soon, even if you’re still keeping up with classes.'],
    ['Severe', 'That sounds like a lot to carry. Please reach out to a counsellor or doctor as soon as you can. You could ask someone you trust to sit with you while you make the appointment.']
  ];
  const get = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const app = get('app');
  const quizAnswers = new Array(items.length).fill(null);
  let question = 0;
  let reviewing = false;
  let returnTo = 'home';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function show(view, title) {
    all('main > section').forEach(s => { s.hidden = s.id !== view; });
    app.dataset.state = view;
    window.scrollTo(0, 0);
    get(title).focus({preventScroll:true});
  }

  function clearResult() {
    get('outcome').replaceChildren();
    get('suggestion').textContent = '';
    get('scale').open = false;
    all('dl div').forEach(row => row.classList.remove('active'));
  }

  function reset() {
    stopLoop();
    all('dialog[open]').forEach(d => d.close());
    quizAnswers.fill(null);
    question = 0;
    reviewing = false;
    returnTo = 'home';
    get('choices').replaceChildren();
    get('symptom').textContent = '';
    get('counter').textContent = '';
    clearResult();
    show('home', 'greeting');
  }

  items.forEach(() => document.querySelector('.progress').append(document.createElement('span')));

  function openQuestion() {
    get('counter').textContent = 'Question ' + (question+1) + ' of ' + items.length;
    all('.progress span').forEach((segment, i) => segment.classList.toggle('done', i <= question));
    get('symptom').textContent = items[question];
    get('choices').replaceChildren();
    options.forEach((name, i) => {
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'frequency';
      radio.autocomplete = 'off';
      radio.value = String(i);
      radio.checked = quizAnswers[question] === i;
      radio.addEventListener('change', () => {
        if (radio.checked) {
          quizAnswers[question] = i;
          get('next').disabled = false;
        }
      });
      const label = document.createElement('label');
      label.append(radio, name);
      get('choices').append(label);
    });
    get('back').textContent = question === 0 && reviewing ? 'Back to result' : 'Back';
    get('next').textContent = question === items.length-1 ? 'See my result' : 'Next';
    get('next').disabled = quizAnswers[question] === null;
    show('quiz','symptom');
  }

  function displayResult() {
    if (quizAnswers.includes(null)) return;
    const score = quizAnswers.reduce((sum, value) => sum + value, 0);
    const index = score >= 15 ? 3 : score >= 10 ? 2 : score >= 5 ? 1 : 0;
    const [band, advice] = bands[index];
    clearResult();
    const number = document.createElement('span');
    const outOf = document.createElement('small');
    outOf.textContent = ' out of 21';
    number.append(String(score),outOf);
    get('outcome').append(number, band + ' anxiety symptoms');
    get('suggestion').textContent = advice;
    all('dl div')[index].classList.add('active');
    show('result','outcome');
  }

  get('start').onclick = openQuestion;
  get('back').onclick = () => {
    if (question > 0) { question--; openQuestion(); }
    else if (reviewing) displayResult();
    else if (quizAnswers.some(answer => answer !== null)) openDialog('leave');
    else reset();
  };
  get('next').onclick = () => {
    if (quizAnswers[question] === null) return;
    if (question === items.length-1) displayResult();
    else { question++; openQuestion(); }
  };
  get('review').onclick = () => {
    reviewing = true;
    question = 0;
    clearResult();
    openQuestion();
  };
  get('exit').onclick = get('clear').onclick = reset;

  // Measure active time only. Each phase is a gentle cue, with no breath holds.
  let frame = 0;
  let running = false;
  let elapsed = 0;
  let startedAt = 0;
  const duration = 60000;
  function stopLoop() {
    cancelAnimationFrame(frame);
    running = false;
  }
  function guide(phase, text) {
    if (get('phase').textContent !== phase) get('phase').textContent = phase;
    if (get('time').textContent !== text) get('time').textContent = text;
  }
  function draw(t) {
    const remaining = Math.ceil((duration-t)/1000);
    if (remaining <= 0) {
      stopLoop();
      elapsed = duration;
      guide('All done','1 minute');
      get('orb').style.transform = 'scale(.85)';
      get('tip').textContent = 'Let your breath settle into its own rhythm. Take a moment to notice how you feel.';
      get('pause').textContent = 'Again';
      return;
    }
    const cycle = (t % 10000)/10000;
    guide(cycle < .5 ? 'Breathe in' : 'Breathe out',remaining === 60 ? '1:00' : '0:' + String(remaining).padStart(2,'0'));
    const size = reducedMotion.matches ? .86 : .865 - .135 * Math.cos(cycle*2*Math.PI);
    get('orb').style.transform = 'scale(' + size + ')';
  }
  function tick() {
    if (!running) return;
    draw(elapsed + performance.now() - startedAt);
    if (running) frame = requestAnimationFrame(tick);
  }
  function resume() {
    if (elapsed >= duration) elapsed = 0;
    startedAt = performance.now();
    running = true;
    get('tip').textContent = 'Breathe gently at your own pace. If the rhythm feels uncomfortable, return to your usual breathing.';
    get('pause').textContent = 'Pause';
    tick();
  }
  function pause() {
    if (!running) return;
    elapsed += performance.now() - startedAt;
    stopLoop();
    draw(elapsed);
    if (elapsed < duration) {
      get('pause').textContent = 'Resume';
      get('phase').textContent = 'Paused';
    }
  }
  all('.breathe').forEach(btn => btn.onclick = () => {
    returnTo = app.dataset.state;
    elapsed = 0;
    get('finish').textContent = returnTo === 'result' ? 'Back to result' : 'Finish';
    show('breathing','breatheTitle');
    resume();
  });
  get('pause').onclick = () => running ? pause() : resume();
  get('finish').onclick = () => {
    stopLoop();
    show(returnTo,returnTo === 'result' ? 'outcome' : 'greeting');
  };
  // Fallback for older in-app browsers without native modal dialogs.
  all('dialog').forEach(dialog => {
    if (typeof dialog.showModal === 'function') return;
    dialog.showModal = () => {
      dialog.setAttribute('open', '');
      app.inert = true;
      dialog.querySelector('button').focus();
    };
    dialog.close = () => {
      dialog.removeAttribute('open');
      app.inert = false;
    };
    dialog.addEventListener('keydown', e => { if (e.key === 'Escape') dialog.close(); });
  });
  function openDialog(id) {
    pause();
    get(id).showModal();
    get(id).scrollTop = 0;
  }
  all('[data-dialog]').forEach(button => button.onclick = () => openDialog(button.dataset.dialog));
  all('[data-close]').forEach(button => button.onclick = () => button.closest('dialog').close());
  all('dialog').forEach(d => d.addEventListener('click', event => {
    if (event.target !== d) return;
    const bounds = d.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) d.close();
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
})();
