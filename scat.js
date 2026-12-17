// 研究ステップ、相談履歴、審査・実施手続きの管理
const ScatNav = (() => {
  'use strict';

  const STAGES = [
    { title: '臨床疑問からテーマ決定', advice: '特に歓迎', tools: [5] },
    { title: '研究計画書・様式5の作成', advice: '相談推奨', tools: [2, 3, 4, 5, 6, 8], form5: true },
    { title: '倫理審査', advice: '審査予定日を記録・相談推奨', tools: [2, 6] },
    { title: 'データ収集', advice: '相談可', tools: [4] },
    { title: 'データ解析', advice: '相談推奨', tools: [3, 4, 5, 8] },
    { title: '学会発表', advice: '予演歓迎', tools: [5, 8] },
    { title: '論文化', advice: '相談可', tools: [5, 8] },
    { title: '臨床実装', advice: '次の研究へ', tools: [5] }
  ];
  const BACKPLAN = {
    3: { label: '倫理審査', days: { 1: 56, 2: 28 } }
  };
  const TOOL_LABELS = {
    2: '研究種別の確認', 3: '症例数計算', 4: '統計解析計画',
    5: '先行研究', 6: '必要書類', 8: 'ブラッシュアップ'
  };
  const PERIOD_NAMES = { 4: "データ収集期間", 5: "データ解析期間" };
  const PROGRESS = { todo: '未着手', doing: '対応中', waiting: '確認待ち', done: '完了' };
  const ETHICS_COLUMNS = {
    meetingStatus: '審査予定日の確認', deadlineDate: '提出期限', deadlineStatus: '提出期限の確認',
    approval: '倫理審査承認', approvalDate: '倫理審査承認日',
    permission: '院内実施許可', permissionDate: '院内実施許可日'
  };
  const REVIEW_STATUS = { confirmed: '確認済み' };
  const APPROVAL_STATUS = { pending: '手続き中', done: '承認済み' };
  const PERMISSION_STATUS = { pending: '手続き中', done: '許可済み' };
  const ETHICS_STATUS_LABELS = {
    meetingStatus: REVIEW_STATUS, deadlineStatus: REVIEW_STATUS, approval: APPROVAL_STATUS, permission: PERMISSION_STATUS
  };
  let state;
  let viewedStage = null;
  let editingConsultation = null;
  const consultationDrafts = new Map();

  const el = id => document.getElementById(id);
  const field = (form, name) => form.elements.namedItem(name);
  const getForm = name => el('scat-' + name + '-form');
  const readForm = form => Object.fromEntries(new FormData(form));
  const stageTitle = number => STAGES[number - 1]?.title || '';
  const knownStage = value => {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    const number = Number(value);
    return Number.isInteger(number) && Boolean(stageTitle(number)) ? number : null;
  };
  const stageFromTitle = title => knownStage(STAGES.findIndex(stage => stage.title === title) + 1);
  const knownGoal = value => {
    const stage = knownStage(value);
    return stage >= 6 ? stage : null;
  };
  const text = value => typeof value === 'string' ? value : '';
  const choice = (value, choices) => typeof value === 'string' && Object.hasOwn(choices, value) ? value : '';

  function date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const parsed = new Date(value + 'T00:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : '';
  }

  function cleanStage(source, stage) {
    const days = text(source?.preparationDays);
    // 旧版の学会発表日から逆算した仮日だけを、保存データやCSVの復元時に除く。
    const targetDate = source?.targetDateAnchor === 6 ? '' : date(source?.targetDate);
    const record = {
      progress: choice(source?.progress, PROGRESS),
      targetDate,
      actualDate: date(source?.actualDate),
      preparationDays: /^\d+$/.test(days) && Number(days) <= 36500 ? days : ''
    };
    if (PERIOD_NAMES[stage]) {
      record.periodStart = date(source?.periodStart);
      record.periodEnd = date(source?.periodEnd);
    }
    const anchor = source?.targetDateAnchor;
    if (targetDate && anchor === 3 && stage < 3) record.targetDateAnchor = anchor;

    const defaults = BACKPLAN[stage]?.days || {};
    const leadDays = {};
    for (const [key, defaultDays] of Object.entries(defaults)) {
      const rawDays = source?.leadDays?.[key];
      const number = typeof rawDays === 'number' || typeof rawDays === 'string' ? Number(rawDays) : NaN;
      if (Number.isInteger(number) && number >= 1 && number <= 36500 && number !== defaultDays) leadDays[key] = number;
    }
    if (Object.keys(leadDays).length) record.leadDays = leadDays;
    return record;
  }

  function cleanEthics(source) {
    const meetingDate = date(source?.meetingDate);
    const deadlineDate = date(source?.deadlineDate);
    return {
      meetingDate,
      meetingStatus: meetingDate ? choice(source?.meetingStatus, REVIEW_STATUS) : '',
      deadlineDate,
      deadlineStatus: deadlineDate ? choice(source?.deadlineStatus, REVIEW_STATUS) : '',
      approval: choice(source?.approval, APPROVAL_STATUS),
      approvalDate: date(source?.approvalDate),
      permission: choice(source?.permission, PERMISSION_STATUS),
      permissionDate: date(source?.permissionDate)
    };
  }

  function cleanConsultation(source) {
    return {
      stage: knownStage(source?.stage),
      date: date(source?.date),
      content: text(source?.content).trim(),
      action: text(source?.action).trim(),
      followUp: date(source?.followUp)
    };
  }

  function reportData() {
    const latest = state.consultations.at(-1);
    const ethics = state.ethics;
    return {
      theme: el('theme').value.trim(),
      currentStage: stageTitle(state.currentStage),
      goal: stageTitle(state.goal),
      question: state.question,
      nextAction: latest?.action,
      followUp: latest?.followUp,
      stages: state.stages.map((record, index) => ({
        ...record,
        number: index + 1,
        title: stageTitle(index + 1),
        progressLabel: PROGRESS[record.progress],
        targetSource: BACKPLAN[record.targetDateAnchor]?.label,
        periodLabel: PERIOD_NAMES[index + 1],
        periodDuration: periodDuration(record.periodStart, record.periodEnd)
      })),
      ethics: {
        ...ethics,
        meetingStatus: REVIEW_STATUS[ethics.meetingStatus],
        deadlineStatus: REVIEW_STATUS[ethics.deadlineStatus],
        approval: APPROVAL_STATUS[ethics.approval],
        permission: PERMISSION_STATUS[ethics.permission]
      },
      consultations: state.consultations
    };
  }

  function snapshot() {
    return state;
  }

  function readCsvList(cells, column) {
    const value = cells.get(column);
    if (!value) return [];
    try {
      const entries = JSON.parse(value);
      if (Array.isArray(entries)) return entries;
    } catch {
      // 列名を添えて、どの形式が不正かを画面に表示する
    }
    throw new Error(column + 'の形式が正しくありません。');
  }

  // 一研究一行を維持し、各段階と相談履歴は配列で保存する
  function fromCsv(cells) {
    const ethics = { meetingDate: cells.get('倫理委員会開催日') };
    Object.entries(ETHICS_COLUMNS).forEach(([key, column]) => {
      const value = cells.get(column);
      const labels = ETHICS_STATUS_LABELS[key];
      ethics[key] = labels ? Object.keys(labels).find(code => labels[code] === value) : value;
    });
    return {
      currentStage: stageFromTitle(cells.get('SCAT 現在のステップ')),
      goal: stageFromTitle(cells.get('SCAT 目標到達地点')),
      question: cells.get('SCAT いま相談したいこと'),
      stages: readCsvList(cells, 'SCAT ステップ記録'),
      consultations: readCsvList(cells, 'SCAT 相談履歴'),
      ethics
    };
  }

  function csvColumns() {
    const row = {
      'SCAT 現在のステップ': stageTitle(state.currentStage),
      'SCAT 目標到達地点': stageTitle(state.goal),
      'SCAT いま相談したいこと': state.question,
      'SCAT ステップ記録': JSON.stringify(state.stages),
      'SCAT 相談履歴': JSON.stringify(state.consultations)
    };
    Object.entries(ETHICS_COLUMNS).forEach(([key, column]) => {
      const value = state.ethics[key];
      const labels = ETHICS_STATUS_LABELS[key];
      row[column] = labels ? (labels[value] || '') : value;
    });
    return row;
  }

  function setFields(form, values) {
    for (const input of form.elements) {
      if (input.name) {
        input.setCustomValidity('');
        const value = values[input.name] ?? '';
        if (input.type === 'radio') input.checked = input.value === String(value);
        else input.value = value;
      }
    }
  }

  function restore(data, previousMeetingDate = '') {
    const stages = Array.isArray(data?.stages) ? data.stages : [];
    const consultations = Array.isArray(data?.consultations) ? data.consultations : [];
    state = {
      currentStage: knownStage(data?.currentStage),
      goal: knownGoal(data?.goal),
      question: text(data?.question),
      stages: STAGES.map((_, index) => cleanStage(stages[index], index + 1)),
      consultations: consultations.map(cleanConsultation).filter(entry => entry.stage && entry.content),
      ethics: cleanEthics(data?.ethics ?? { meetingDate: previousMeetingDate })
    };
    consultationDrafts.clear();
    editingConsultation = null;
    viewedStage = null;
    setFields(getForm('setup'), { ...state, theme: el('theme').value });
    setConsultationFields({});
    updateConsultationEditor();
    el('scat-setup').open = false;
    showHome(false);
  }

  function hasWorkingData() {
    const setup = readForm(getForm('setup'));
    const consultation = readConsultationDraft(getForm('consultation'));
    return Boolean(state.currentStage || state.goal || state.question || state.consultations.length
      || Object.values(state.ethics).some(Boolean)
      || state.stages.some(stage => Object.values(stage).some(Boolean))
      || Object.values(setup).some(Boolean) || Object.values(consultation).some(Boolean)
      || consultationDrafts.size);
  }

  function showStatus(message, error = false) {
    const region = el('scat-status');
    region.textContent = message;
    region.classList.toggle('scat-error', error);
    region.hidden = !message;
  }

  function persist(message = '') {
    const saved = saveResearchIdeaData();
    if (!saved) showStatus('このブラウザに保存できませんでした。入力内容はCSVで保存できます。', true);
    else if (message) showStatus(message);
    return saved;
  }

  function syncTheme() {
    field(getForm('setup'), 'theme').value = el('theme').value;
    renderOverview();
  }

  function renderOverview() {
    const latest = state.consultations.at(-1);
    el('scat-overview-title').textContent = el('theme').value.trim() || '研究の現在地';
    const goal = el('scat-overview-goal');
    goal.textContent = stageTitle(state.goal) || '未定';
    if (state.goal) goal.dataset.stageColor = state.goal;
    else goal.removeAttribute('data-stage-color');
    el('scat-summary-stage').textContent = stageTitle(state.currentStage) || '未登録';
    el('scat-summary-action').textContent = latest?.action || '未登録';
    el('scat-summary-followup').textContent = latest?.followUp || '未定';
  }

  function stageStatusLabels(stage) {
    const meta = [];
    if (stage === state.currentStage) meta.push('現在');
    if (stage === state.goal) meta.push('目標到達地点');
    if (state.goal && stage > state.goal) meta.push('参考');
    const progress = state.stages[stage - 1].progress;
    if (progress) meta.push(PROGRESS[progress]);
    return meta;
  }

  function renderStageList() {
    const latestDates = new Map(state.consultations.map(entry => [entry.stage, entry.date]));
    const list = el('scat-stage-list');
    for (const button of list.querySelectorAll('button')) {
      const stage = Number(button.dataset.stage);
      if (stage === state.currentStage) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');

      button.querySelector('.scat-step-meta').textContent = stageStatusLabels(stage).join(' ／ ');
      const record = state.stages[stage - 1];
      const target = button.querySelector('.scat-step-target');
      const reviewDate = stage === 3 ? state.ethics.meetingDate : '';
      target.hidden = !reviewDate && !record.targetDate;
      target.textContent = reviewDate
        ? '審査予定日：' + reviewDate + (state.ethics.meetingStatus === 'confirmed' ? '（確認済み）' : '（未確認）')
        : (record.targetDateAnchor ? '仮の目標日：' : '目標日：') + record.targetDate;
      button.querySelector('.scat-step-consultation-date').textContent = '相談日：' + (latestDates.get(stage) || '未定');
    }
  }

  function ethicsScheduleDate() {
    return state.ethics.meetingDate || state.stages[2].targetDate;
  }

  function ethicsLeadDaysFor(stage) {
    return state.stages[2].leadDays?.[stage] ?? BACKPLAN[3].days[stage];
  }

  function dateBefore(day, days) {
    const result = new Date(day + 'T00:00:00Z');
    result.setUTCDate(result.getUTCDate() - Number(days));
    return result.getUTCFullYear() >= 1 ? result.toISOString().slice(0, 10) : '';
  }

  function updateScheduledDates() {
    const reviewDate = ethicsScheduleDate();
    state.stages.slice(0, 2).forEach((record, index) => {
      if (record.actualDate || record.progress === 'done' || (record.targetDate && !record.targetDateAnchor)) return;

      record.targetDate = reviewDate ? dateBefore(reviewDate, ethicsLeadDaysFor(index + 1)) : '';
      if (record.targetDate) record.targetDateAnchor = 3;
      else delete record.targetDateAnchor;
    });
  }

  function renderTargetDateGuide() {
    const record = state.stages[viewedStage - 1];
    el('scat-target-label').textContent = viewedStage === 6 ? '目標日（学会発表日）' : '目標日（予定）';
    el('scat-target-hint').textContent = viewedStage === 3
      ? '審査予定日を入力すると、その日付が逆算に優先されます。'
      : 'このステップを終えたい日';
    const source = el('scat-target-source');
    source.hidden = !record.targetDateAnchor;
    source.textContent = record.targetDateAnchor
      ? BACKPLAN[record.targetDateAnchor].label + 'から逆算した仮の日付です。直接編集できます。'
      : '';
  }

  function renderScheduleSettings() {
    const plan = BACKPLAN[viewedStage];
    el('scat-schedule-settings').hidden = !plan;
    const fields = el('scat-schedule-fields');
    fields.replaceChildren();
    if (!plan) return;

    el('scat-schedule-offsets').open = false;
    el('scat-schedule-summary').textContent = '審査予定日（未入力の場合はこのステップの目標日）から、ステップ1・2の仮の目標日を入れます。';
    for (const [key, value] of Object.entries(plan.days)) {
      const label = document.createElement('label');
      label.className = 'scat-field';
      label.textContent = stageTitle(Number(key)) + '（何日前）';
      const input = document.createElement('input');
      input.type = 'number';
      input.name = 'lead' + key;
      input.min = '1';
      input.max = '36500';
      input.step = '1';
      input.value = ethicsLeadDaysFor(key);
      input.placeholder = String(value);
      label.appendChild(input);
      fields.appendChild(label);
    }
    renderScheduleResult();
  }

  function renderScheduleResult() {
    if (viewedStage !== 3) return;
    const count = state.stages.filter(record => record.targetDateAnchor === 3).length;
    el('scat-schedule-result').textContent = ethicsScheduleDate()
      ? 'この日付から逆算した仮の目標日：' + count + '件'
      : '';
  }

  function readConsultationDraft(form) {
    const draft = readForm(form);
    if (field(form, 'date').hasAttribute('data-suggested')) draft.date = '';
    return draft;
  }

  function setConsultationFields(values) {
    const form = getForm('consultation');
    field(form, 'date').removeAttribute('data-suggested');
    setFields(form, values);
  }

  function preparationStartDate(record) {
    return record?.targetDate && record.preparationDays !== ''
      ? dateBefore(record.targetDate, record.preparationDays)
      : '';
  }

  function renderConsultationDateHint() {
    const input = field(getForm('consultation'), 'date');
    const suggested = input.hasAttribute('data-suggested');
    el('scat-consulted-hint').textContent = suggested
      ? '準備開始日から入れた仮の日付です。実際の相談日を入力してください。'
      : '実際に相談した日';
    el('scat-confirm-suggested-date').hidden = !suggested;
  }

  function showSuggestedConsultationDate(start) {
    const input = field(getForm('consultation'), 'date');
    if (!input.value || input.hasAttribute('data-suggested')) {
      const suggested = editingConsultation === null ? start : '';
      input.value = suggested;
      input.toggleAttribute('data-suggested', Boolean(suggested));
    }
    renderConsultationDateHint();
  }

  function renderPreparationPlan() {
    const record = cleanStage(readForm(getForm('stage')));
    const {targetDate, preparationDays} = record;
    const start = preparationStartDate(record);
    showSuggestedConsultationDate(start);
    const result = el('scat-plan-result');
    if (!targetDate || preparationDays === '') {
      result.textContent = '目標日と準備期間を入れると、準備開始日の案を表示します。';
      return;
    }
    result.textContent = start ? '準備開始日の案：' + start
      : 'この準備期間では開始日を算出できません。';
  }

  function renderStageNotice() {
    const notice = el('scat-stage-notice');
    const messages = [];
    if (state.goal && viewedStage > state.goal) {
      messages.push('選択した目標より先のため、参考として表示しています。');
    }
    if (viewedStage === 4 && (state.ethics.approval !== 'done' || state.ethics.permission !== 'done')) {
      messages.push('研究目的のデータ収集を始める前に、倫理審査承認と院内実施許可など、必要な手続きが済んでいることを研究推進班へ確認してください。');
    }
    notice.textContent = messages.join('\n');
    notice.hidden = !messages.length;
  }

  function makeButton(label, className, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.addEventListener('click', action);
    return button;
  }

  function renderTools(stage) {
    const target = el('scat-tools-list');
    target.replaceChildren(...stage.tools.map(tool =>
      makeButton(TOOL_LABELS[tool], 'btn btn-secondary', () => goToStep(tool))
    ));
    if (stage.form5) {
      const link = document.createElement('a');
      link.className = 'btn btn-secondary';
      link.textContent = '様式5を開く';
      link.href = 'study-plan-outline.html?from=idea';
      link.target = '_blank';
      link.rel = 'noopener';
      link.addEventListener('click', openForm5WithData);
      target.prepend(link);
    }
    el('scat-tool-links').hidden = !target.children.length;
  }

  function updateConsultationEditor() {
    el('scat-save-consultation').textContent = editingConsultation === null ? '相談記録を追加' : '変更を保存';
    el('scat-cancel-consultation').hidden = editingConsultation === null;
    showSuggestedConsultationDate(preparationStartDate(state.stages[viewedStage - 1]));
  }

  function renderConsultations() {
    const list = el('scat-consultations');
    list.replaceChildren();
    state.consultations.forEach((entry, index) => {
      if (entry.stage !== viewedStage) return;
      const item = document.createElement('li');
      const details = document.createElement('dl');
      for (const [label, value] of [
        ['相談日', entry.date || '未定'], ['相談内容', entry.content],
        ['次にやること', entry.action || '未登録'], ['次回確認日', entry.followUp || '未定']
      ]) {
        const term = document.createElement('dt');
        term.textContent = label;
        const description = document.createElement('dd');
        description.textContent = value;
        details.append(term, description);
      }
      const button = makeButton('編集', 'btn btn-secondary', () => {
        editingConsultation = index;
        const form = getForm('consultation');
        setConsultationFields(entry);
        updateConsultationEditor();
        field(form, 'content').focus();
      });
      item.append(details, button);
      list.prepend(item);
    });
    el('scat-no-consultations').hidden = Boolean(list.children.length);
  }

  function showTools() {
    el('scat-dashboard').hidden = true;
    el('scat-tools').hidden = false;
  }

  function showHome(focus = true) {
    el('scat-dashboard').hidden = false;
    el('scat-tools').hidden = true;
    el('scat-home').hidden = false;
    el('scat-stage').hidden = true;
    renderOverview();
    renderStageList();
    if (focus) {
      const button = el('scat-stage-list').querySelector('[data-stage="' + viewedStage + '"]');
      (button || el('scat-stage-list-title')).focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function updateNeighbors() {
    const previous = el('scat-prev-stage');
    const next = el('scat-next-stage');
    previous.hidden = viewedStage <= 1;
    next.hidden = viewedStage >= STAGES.length;
    if (!previous.hidden) previous.textContent = '← ' + stageTitle(viewedStage - 1);
    if (!next.hidden) next.textContent = '次を見る：' + stageTitle(viewedStage + 1) + ' →';
    el('scat-complete-stage').textContent = next.hidden ? '完了を記録して一覧へ' : '完了を記録して次へ';
  }

  function renderStageWorkflow() {
    const record = state.stages[viewedStage - 1];
    const consultations = state.consultations.filter(entry => entry.stage === viewedStage);
    const latest = consultations.at(-1);
    el('scat-flow-target').textContent = record.targetDate
      ? (record.targetDateAnchor ? '仮の目標日 ' : '目標日 ') + record.targetDate
      : '目標日未定';
    el('scat-flow-consultation').textContent = consultations.length
      ? '相談 ' + consultations.length + '件' + (latest.followUp ? ' ／ 次回 ' + latest.followUp : '')
      : '相談記録なし';
    el('scat-flow-actual').textContent = record.actualDate
      ? '実績日 ' + record.actualDate + (record.progress === 'done' ? ' ／ 完了' : '')
      : '実績日未入力';
  }

  function periodDuration(start, end) {
    if (!start || !end || start > end) return '';
    const days = (Date.parse(end + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000 + 1;
    return days + '日間（約' + new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 2 }).format(days / 30) + 'か月）';
  }

  function renderStagePeriod(form) {
    const name = PERIOD_NAMES[viewedStage];
    const fields = el('scat-stage-period');
    fields.hidden = !name;
    fields.disabled = !name;
    if (!name) return;

    el('scat-period-title').textContent = name;
    const start = field(form, 'periodStart');
    const end = field(form, 'periodEnd');
    const reversed = Boolean(start.value && end.value && start.value > end.value);
    const error = reversed ? '終了日は開始日以降を入力してください。' : '';
    end.setCustomValidity(error);
    el('scat-period-result').textContent = error || periodDuration(start.value, end.value)
      || '開始日と終了日を入力すると期間を表示します。';

    const collectionEnd = state.stages[4 - 1].periodEnd;
    const guidance = el('scat-period-order');
    guidance.textContent = viewedStage === 4
      ? '収集期間を決めたら、次のステップで解析期間を設定します。'
      : collectionEnd
        ? 'データ収集の終了日：' + collectionEnd + (start.value && start.value <= collectionEnd
          ? '。解析開始日が収集終了日以前です。日程を確認してください。'
          : '。収集終了後の解析期間を設定します。')
        : 'ステップ4で収集の終了日を決めてから、解析期間を設定します。';
  }

  function completeStage() {
    const stage = viewedStage;
    const form = getForm('stage');
    const actual = field(form, 'actualDate');
    const status = el('scat-completion-status');
    if (!date(actual.value)) {
      status.textContent = '完了を記録するには、実績日を入力してください。';
      status.hidden = false;
      actual.focus();
      return;
    }
    if (!form.reportValidity()) return;

    field(form, 'progress').value = 'done';
    const next = knownStage(stage + 1);
    if (next && state.currentStage === stage) {
      state.currentStage = next;
      field(getForm('setup'), 'currentStage').value = next;
    }
    if (!saveStage(form)) return;

    if (next) showStage(next);
    else showHome();
    showStatus('「' + stageTitle(stage) + '」の完了を記録しました。');
  }

  function showStage(stage = viewedStage) {
    const consultation = getForm('consultation');
    const nextStage = knownStage(stage);
    if (!nextStage) {
      showHome();
      return;
    }
    if (viewedStage && viewedStage !== nextStage) {
      const draft = readConsultationDraft(consultation);
      if (Object.values(draft).some(Boolean)) {
        consultationDrafts.set(viewedStage, { draft, editingConsultation });
      } else {
        consultationDrafts.delete(viewedStage);
      }
    }
    if (nextStage !== viewedStage) {
      const savedDraft = consultationDrafts.get(nextStage);
      editingConsultation = savedDraft?.editingConsultation ?? null;
      viewedStage = nextStage;
      setConsultationFields(savedDraft?.draft || {});
      updateConsultationEditor();
    }
    el('scat-dashboard').hidden = false;
    el('scat-tools').hidden = true;
    el('scat-home').hidden = true;
    el('scat-stage').hidden = false;
    renderOverview();
    renderStageList();
    updateNeighbors();

    const definition = STAGES[viewedStage - 1];
    el('scat-stage-title').textContent = definition.title;
    el('scat-stage-meta').textContent = 'ステップ ' + viewedStage;
    el('scat-consultation-advice').textContent = 'このステップの相談案内：' + definition.advice;
    el('scat-stage-heading').dataset.stageColor = viewedStage;
    el('scat-stage-status').textContent = stageStatusLabels(viewedStage).join(' ／ ');
    el('scat-set-current').hidden = state.currentStage === viewedStage;

    const stageForm = getForm('stage');
    setFields(stageForm, state.stages[viewedStage - 1]);
    renderStagePeriod(stageForm);
    el('scat-completion-status').hidden = true;
    renderStageWorkflow();
    stageForm.querySelector('.scat-plan').open = state.stages[viewedStage - 1].preparationDays !== '';
    renderPreparationPlan();
    renderTargetDateGuide();
    renderScheduleSettings();

    const ethics = getForm('ethics');
    ethics.hidden = viewedStage !== 3;
    el('scat-ethics-jump').hidden = ethics.hidden;
    setFields(ethics, state.ethics);
    updateDateConfirmationOptions();
    renderStageNotice();
    renderConsultations();
    renderTools(definition);
    el('scat-stage-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function showBasicInfo() {
    showStage();
    el('scat-basic-criteria').open = true;
    el('scat-basic-info-title').focus();
    el('scat-basic-info').scrollIntoView({ block: 'start' });
  }

  function updateDateConfirmationOptions() {
    const form = getForm('ethics');
    for (const [dateName, statusName] of [['meetingDate', 'meetingStatus'], ['deadlineDate', 'deadlineStatus']]) {
      field(form, statusName).options[1].disabled = !field(form, dateName).value;
    }
  }

  function saveStage(form, announce = false) {
    if (!viewedStage) return;
    renderStagePeriod(form);
    if (!form.checkValidity()) return;
    const input = readForm(form);
    const previous = state.stages[viewedStage - 1];
    const leadDays = Object.fromEntries(Object.keys(BACKPLAN[viewedStage]?.days || {})
      .map(key => [key, input['lead' + key]]));
    const record = cleanStage({
      ...input,
      leadDays,
      targetDateAnchor: previous.targetDate === input.targetDate ? previous.targetDateAnchor : undefined
    }, viewedStage);
    state.stages[viewedStage - 1] = record;
    if (BACKPLAN[viewedStage] && (previous.targetDate !== record.targetDate
        || JSON.stringify(previous.leadDays) !== JSON.stringify(record.leadDays))) {
      updateScheduledDates();
      field(form, 'targetDate').value = record.targetDate;
    }
    renderPreparationPlan();
    renderTargetDateGuide();
    renderScheduleResult();
    renderStageList();
    el('scat-stage-status').textContent = stageStatusLabels(viewedStage).join(' ／ ');
    renderStageWorkflow();
    return persist(announce ? '進捗と日程を保存しました。' : '');
  }

  function saveEthics(form, announce = false) {
    const input = readForm(form);
    const meetingChanged = input.meetingDate !== state.ethics.meetingDate;
    if (meetingChanged) field(form, 'meetingStatus').value = '';
    if (input.deadlineDate !== state.ethics.deadlineDate) field(form, 'deadlineStatus').value = '';
    updateDateConfirmationOptions();
    state.ethics = cleanEthics(readForm(form));
    if (meetingChanged) {
      updateScheduledDates();
      field(getForm('stage'), 'targetDate').value = state.stages[2].targetDate;
      renderPreparationPlan();
      renderTargetDateGuide();
      renderScheduleResult();
      renderStageList();
    }
    persist(announce ? '審査日程と実施手続きを保存しました。' : '');
  }

  function clearStageInputs() {
    const stage = viewedStage;
    const title = stageTitle(stage);
    const scope = '進捗・日程・相談記録（編集中の内容を含む）';
    const ethics = stage === 3 ? '、審査・実施手続きの記録' : '';
    const estimates = BACKPLAN[stage] ? '\nこのステップから逆算した仮の目標日もクリアします。完了済みや実績日があるステップの予定は保持します。' : '';
    if (!confirm('「' + title + '」の' + scope + ethics + 'をクリアしますか？' + estimates)) return;

    state.stages[stage - 1] = cleanStage({}, stage);
    if (stage === 3) state.ethics = cleanEthics({});
    for (const record of state.stages) {
      if (record.targetDateAnchor === stage && record.progress !== 'done' && !record.actualDate) {
        record.targetDate = '';
        delete record.targetDateAnchor;
      }
    }

    const previousEntries = state.consultations;
    state.consultations = previousEntries.filter(entry => entry.stage !== stage);
    consultationDrafts.delete(stage);
    for (const draft of consultationDrafts.values()) {
      if (draft.editingConsultation === null) continue;
      const index = state.consultations.indexOf(previousEntries[draft.editingConsultation]);
      draft.editingConsultation = index === -1 ? null : index;
    }
    editingConsultation = null;
    setConsultationFields({});
    updateConsultationEditor();
    showStage(stage);
    persist('「' + title + '」の入力をクリアしました。');
  }

  function requireText(input) {
    input.setCustomValidity(input.value.trim() ? '' : '内容を入力してください。');
    return input.reportValidity();
  }

  function init() {
    const setup = getForm('setup');
    const setupStage = field(setup, 'currentStage');
    const stageList = el('scat-stage-list');
    STAGES.forEach(({title, advice}, index) => {
      const number = index + 1;
      setupStage.add(new Option(number + '　' + title, number));
      const item = document.createElement('li');
      const button = makeButton('', 'scat-step-button', () => showStage(number));
      button.dataset.stage = number;
      const label = document.createElement('span');
      label.className = 'scat-step-label';
      label.textContent = title;
      const meta = document.createElement('span');
      meta.className = 'scat-step-meta';
      const ordinal = document.createElement('span');
      ordinal.className = 'scat-step-number';
      ordinal.textContent = number;
      const arrow = document.createElement('span');
      arrow.className = 'scat-step-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      const hint = document.createElement('span');
      hint.className = 'scat-step-advice';
      hint.textContent = 'SCAT相談：' + advice;
      const face = document.createElement('span');
      face.className = 'scat-step-face';
      face.dataset.stageColor = number;
      const target = document.createElement('span');
      target.className = 'scat-step-target';
      face.append(ordinal, arrow, label, meta, target);
      const consultation = document.createElement('span');
      consultation.className = 'scat-step-consultation';
      const dateLabel = document.createElement('span');
      dateLabel.className = 'scat-step-consultation-date';
      consultation.append(hint, dateLabel);
      button.append(face, consultation);
      item.appendChild(button);
      stageList.appendChild(item);
    });
    setup.addEventListener('input', event => event.target.setCustomValidity(''));
    setup.addEventListener('submit', event => {
      event.preventDefault();
      if (!requireText(field(setup, 'theme')) || !requireText(field(setup, 'question'))) return;
      const data = readForm(setup);
      const nextTheme = data.theme.trim();
      if (el('theme').value !== nextTheme) renderSAPDraft('');
      el('theme').value = nextTheme;
      state.question = data.question.trim();
      state.currentStage = knownStage(data.currentStage);
      state.goal = knownGoal(data.goal);
      el('scat-setup').open = false;
      showStage(state.currentStage);
      persist('研究の基本設定を保存しました。');
    });
    el('scat-set-current').addEventListener('click', () => {
      state.currentStage = viewedStage;
      setupStage.value = viewedStage;
      showStage(viewedStage);
      persist('現在のステップを更新しました。');
    });
    el('scat-back').addEventListener('click', () => showStage());
    el('scat-stage-home').addEventListener('click', () => showHome());
    el('scat-clear-stage').addEventListener('click', clearStageInputs);
    el('scat-prev-stage').addEventListener('click', () => showStage(viewedStage - 1));
    el('scat-next-stage').addEventListener('click', () => showStage(viewedStage + 1));
    el('scat-stage-setup').addEventListener('click', () => {
      if (!state.currentStage) setupStage.value = viewedStage;
      showHome(false);
      el('scat-setup').open = true;
      field(setup, 'theme').focus();
    });

    const stageForm = getForm('stage');
    stageForm.addEventListener('input', () => saveStage(stageForm));
    field(stageForm, 'actualDate').addEventListener('input', () => {
      el('scat-completion-status').hidden = true;
      saveStage(stageForm);
    });
    el('scat-complete-stage').addEventListener('click', completeStage);
    stageForm.addEventListener('submit', event => {
      event.preventDefault();
      saveStage(stageForm, true);
    });
    const ethics = getForm('ethics');
    ethics.addEventListener('input', () => saveEthics(ethics));
    ethics.addEventListener('submit', event => {
      event.preventDefault();
      saveEthics(ethics, true);
    });

    const consultation = getForm('consultation');
    const consultationDate = field(consultation, 'date');
    const useEnteredDate = () => {
      consultationDate.removeAttribute('data-suggested');
      renderConsultationDateHint();
    };
    consultationDate.addEventListener('input', useEnteredDate);
    consultationDate.addEventListener('change', useEnteredDate);
    el('scat-confirm-suggested-date').addEventListener('click', () => {
      useEnteredDate();
      consultationDate.focus();
    });
    consultation.addEventListener('input', event => event.target.setCustomValidity(''));
    consultation.addEventListener('submit', event => {
      event.preventDefault();
      if (!viewedStage || !requireText(field(consultation, 'content'))) return;
      const entry = cleanConsultation({ ...readConsultationDraft(consultation), stage: viewedStage });
      if (editingConsultation === null) state.consultations.push(entry);
      else state.consultations[editingConsultation] = entry;
      editingConsultation = null;
      consultationDrafts.delete(viewedStage);
      setConsultationFields({});
      updateConsultationEditor();
      renderConsultations();
      renderOverview();
      renderStageWorkflow();
      persist('相談記録を保存しました。');
    });
    el('scat-cancel-consultation').addEventListener('click', () => {
      editingConsultation = null;
      consultationDrafts.delete(viewedStage);
      setConsultationFields({});
      updateConsultationEditor();
    });
  }

  return { init, restore, snapshot, reportData, fromCsv, csvColumns, showStage, showBasicInfo, showTools, showStatus, syncTheme, hasWorkingData };
})();
