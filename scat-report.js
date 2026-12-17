// SCATの登録内容から印刷用のプレビューを組み立てる
(() => {
  'use strict';

  const el = id => document.getElementById(id);
  const report = el('scat-report');
  const options = [...el('scat-report-options').querySelectorAll('input[type="checkbox"]')];
  const print = el('scat-report-print');
  let previousPanel = null;
  let previousScroll = 0;

  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  function renderDetails(list, rows) {
    list.replaceChildren(...rows.map(([label, value]) => {
      const pair = document.createElement('div');
      pair.append(element('dt', label), element('dd', value));
      return pair;
    }));
  }

  function renderSchedule(stages, ethics) {
    const rows = stages.map(stage => {
      const row = document.createElement('tr');
      const title = element('th', stage.number + '. ' + stage.title);
      title.scope = 'row';
      const target = element('td', stage.targetDate || '未定');
      if (stage.targetSource) {
        const source = element('small', '仮・' + stage.targetSource + 'から逆算');
        target.append(source);
      }
      if (stage.number === 3 && ethics.meetingDate) {
        target.append(element('small', '審査予定日 ' + ethics.meetingDate + '（' + (ethics.meetingStatus || '未確認') + '）'));
      }
      if (stage.periodLabel && (stage.periodStart || stage.periodEnd)) {
        const range = (stage.periodStart || '未定') + ' ～ ' + (stage.periodEnd || '未定');
        target.append(element('small', stage.periodLabel + ' ' + range));
        if (stage.periodDuration) target.append(element('small', stage.periodDuration));
      }
      row.append(title, element('td', stage.progressLabel || '未入力'), target, element('td', stage.actualDate || '未入力'));
      return row;
    });
    el('scat-report-schedule-rows').replaceChildren(...rows);
  }

  function renderConsultations(stages, consultations) {
    const groups = el('scat-report-consultation-groups');
    groups.replaceChildren();
    if (!consultations.length) {
      groups.append(element('p', '相談記録はまだありません。'));
      return;
    }

    stages.forEach(stage => {
      const entries = consultations.filter(entry => entry.stage === stage.number).reverse();
      if (!entries.length) return;

      const section = document.createElement('section');
      section.className = 'scat-report-consultation-group';
      section.append(element('h4', stage.number + '. ' + stage.title));
      entries.forEach(entry => {
        const record = document.createElement('dl');
        record.className = 'scat-report-details scat-report-consultation';
        renderDetails(record, [
          ['相談日', entry.date || '未定'],
          ['相談内容', entry.content],
          ['次にやること', entry.action || '未登録'],
          ['次回確認日', entry.followUp || '未定']
        ]);
        section.append(record);
      });
      groups.append(section);
    });
  }

  function render() {
    const data = ScatNav.reportData();
    const ethics = data.ethics;

    el('scat-report-theme').textContent = data.theme || '研究テーマ未入力';
    el('scat-report-date').textContent = new Intl.DateTimeFormat('ja-JP', {
      dateStyle: 'long', timeZone: 'Asia/Tokyo'
    }).format(new Date());

    renderDetails(el('scat-report-overview-details'), [
      ['現在のステップ', data.currentStage || '未登録'],
      ['目標到達地点', data.goal || '未定'],
      ['いま相談したいこと', data.question || '未入力'],
      ['次にやること', data.nextAction || '未登録'],
      ['次回の相談・確認予定', data.followUp || '未定']
    ]);
    renderSchedule(data.stages, ethics);
    renderDetails(el('scat-report-ethics-details'), [
      ['審査予定日', (ethics.meetingDate || '未定') + ' ／ ' + (ethics.meetingStatus || '未確認')],
      ['提出期限', (ethics.deadlineDate || '未定') + ' ／ ' + (ethics.deadlineStatus || '未確認')],
      ['倫理審査承認', (ethics.approval || '未確認') + ' ／ 承認日 ' + (ethics.approvalDate || '未入力')],
      ['院内実施許可', (ethics.permission || '未確認') + ' ／ 許可日 ' + (ethics.permissionDate || '未入力')]
    ]);
    renderConsultations(data.stages, data.consultations);
  }

  function updateSelection() {
    options.forEach(option => { el('scat-report-' + option.value).hidden = !option.checked; });
    print.disabled = !options.some(option => option.checked);
    el('scat-report-empty').hidden = !print.disabled;
  }

  el('scat-report-open').addEventListener('click', () => {
    previousPanel = [el('scat-dashboard'), el('scat-tools')].find(panel => !panel.hidden);
    if (!previousPanel) return;
    render();
    updateSelection();
    previousScroll = window.scrollY;
    previousPanel.hidden = true;
    report.hidden = false;
    document.body.classList.add('scat-report-active');
    el('scat-report-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  el('scat-report-back').addEventListener('click', () => {
    report.hidden = true;
    document.body.classList.remove('scat-report-active');
    previousPanel.hidden = false;
    el('scat-report-open').focus({ preventScroll: true });
    window.scrollTo(0, previousScroll);
  });
  el('scat-report-options').addEventListener('change', updateSelection);
  print.addEventListener('click', () => window.print());
})();
