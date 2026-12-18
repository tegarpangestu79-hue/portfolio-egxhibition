(() => {
  const form = document.querySelector('#project-brief');
  const fields = form.elements;
  const panels = [...form.querySelectorAll('section')];
  const steps = [...document.querySelectorAll('.steps button')];
  const bars = [...form.querySelectorAll('.progress i')];
  const back = form.querySelector('.back');
  const next = form.querySelector('.next');
  const send = form.querySelector('.send');
  const alternatives = form.querySelector('.alternatives');
  const copyResult = form.querySelector('#copy-result');
  const manualCopy = alternatives.querySelector('textarea');
  const review = panels.length - 1;
  let current = 0;
  let editing = false;
  let message = '';

  const services = () => new FormData(form).getAll('services');
  const examples = {
    'Brand identity': 'A logo, color palette and packaging guidelines for our bakery.',
    'Social media': 'Six Instagram posts and three stories for our launch week.',
    'Event visuals': 'A festival poster, a stage backdrop and two digital banners.',
    'Illustration': 'Three full-color illustrations for our website and printed menu.',
    'Mascot design': 'One mascot in five poses for stickers and social media.',
    'Animation': 'A 15-second vertical animation for Instagram Reels, with captions.'
  };

  // Use the visitor’s local date so midnight UTC does not change the deadline.
  function today() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  fields.deadline.min = today();

  function showError(name, text = '') {
    const input = name === 'services' ? fields.services[0] : fields[name];
    document.getElementById(name + '-error').textContent = text;
    if (text) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function validate() {
    let valid = true;
    function check(name, problem, description) {
      showError(name, problem ? description : '');
      if (problem) valid = false;
    }
    if (current === 0) {
      check('services', !services().length, 'Choose a service or select “Something else or not sure yet”.');
    } else if (current === 1) {
      check('goal', !fields.goal.value.trim(), 'Tell me what you want to achieve and who you want to reach.');
      check('scope', !fields.scope.value.trim(), 'Describe what you need, or tell me what you’d like help deciding.');
      let link = fields.reference.value.trim();
      if (link && !/^[a-z]+:/i.test(link)) link = 'https://' + link;
      let validLink = false;
      try {
        const url = new URL(link);
        validLink = ['https:', 'http:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password;
      } catch { /* Invalid URLs are reported beside the field. */ }
      check('reference', link && !validLink, 'Use a web link like https://example.com, or leave this blank.');
      if (validLink) fields.reference.value = link;
    } else if (current === 2) {
      check('client', !fields.client.value.trim(), 'Enter your name so I know who to reply to.');
      check('email', !fields.email.validity.valid, 'Enter a valid email address or leave this blank.');
      fields.deadline.min = today();
      check('deadline', !fields.deadline.validity.valid, 'Choose today or a future date, or leave this blank for flexible timing.');
    }
    if (!valid) panels[current].querySelector('[aria-invalid]').focus();
    return valid;
  }

  // The review, clipboard, WhatsApp and email all use the same set of answers.
  function collectBrief() {
    const value = key => fields[key].value.trim();
    const deadline = value('deadline')
      ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(fields.deadline.valueAsDate)
      : 'Flexible';
    return [
      { title: 'Services', rows: [['Design work', services().join(', ')]] },
      { title: 'Project details', rows: [
        ['Project', value('brand')], ['Goal & audience', value('goal')],
        ['Deliverables', value('scope')], ['Reference', value('reference')]
      ] },
      { title: 'Timing & contact', rows: [
        ['Name', value('client')], ['Email', value('email')], ['Deadline', deadline],
        ['Budget', value('budget') || 'Open to discussion'], ['Notes', value('notes')]
      ] }
    ];
  }

  function renderReview() {
    const summary = document.querySelector('#summary');
    summary.replaceChildren();
    const lines = ['Hi Ega! I’m ' + fields.client.value.trim() + '. I’d like to discuss a design project.'];
    collectBrief().forEach(({ title, rows }, index) => {
      const group = document.createElement('div');
      group.className = 'summary-group';
      const heading = document.createElement('div');
      heading.className = 'summary-heading';
      const label = document.createElement('h3');
      label.textContent = title;
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.textContent = 'Edit';
      edit.className = 'edit';
      edit.setAttribute('aria-label', 'Edit ' + title);
      edit.addEventListener('click', () => showStep(index, true));
      heading.append(label, edit);
      const list = document.createElement('dl');
      lines.push('', '*' + title + '*');
      for (const [name, value] of rows) {
        if (!value) continue;
        const term = document.createElement('dt');
        term.textContent = name;
        const answer = document.createElement('dd');
        answer.textContent = value;
        list.append(term, answer);
        lines.push(name + ': ' + value);
      }
      group.append(heading, list);
      summary.append(group);
    });
    lines.push('', 'Could you let me know your availability and estimated cost?');
    message = lines.join('\n');
    const chat = new URL('https://wa.me/62895375754804');
    chat.searchParams.set('text', message);
    send.href = chat.href;
    const subject = 'Project brief from ' + fields.client.value.trim();
    form.querySelector('.email').href = 'mailto:Tegarpangestu79@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
    copyResult.textContent = '';
    manualCopy.hidden = true;
  }

  function showStep(index, edit = false, initial = false) {
    current = index;
    editing = edit;
    const reviewing = current === review;
    if (index === 1) {
      const selected = services();
      fields.scope.placeholder = selected.length === 1
        ? examples[selected[0]] || 'Tell me where you need guidance, even if the format is still open.'
        : 'For example, a new logo, a launch poster and three Instagram posts.';
    }
    if (reviewing) renderReview();
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      steps[i].disabled = i >= index;
      if (i === index) steps[i].setAttribute('aria-current', 'step');
      else steps[i].removeAttribute('aria-current');
      bars[i].classList.toggle('filled', i <= index);
    });
    document.querySelector('#counter').textContent = 'Step ' + (index + 1) + ' of ' + panels.length;
    back.hidden = index === 0;
    next.hidden = reviewing;
    next.querySelector('span').textContent = edit || index === review - 1 ? 'Review brief' : 'Continue';
    send.hidden = alternatives.hidden = !reviewing;
    if (!initial) {
      panels[index].querySelector('h2').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (current < review && validate()) showStep(editing ? review : current + 1);
  });
  form.addEventListener('input', event => {
    const name = event.target.name;
    if (name && document.getElementById(name + '-error')) showError(name);
  });
  back.addEventListener('click', () => showStep(current - 1));
  steps.forEach((step, i) => step.addEventListener('click', () => {
    if (i < current) showStep(i, current === review);
  }));
  form.querySelector('.copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message);
      copyResult.textContent = 'Brief copied.';
    } catch {
      manualCopy.value = message;
      manualCopy.hidden = false;
      manualCopy.select();
      copyResult.textContent = 'Select and copy the message below.';
    }
  });
  showStep(0, false, true);
  document.querySelector('.workspace').hidden = false;
})();
