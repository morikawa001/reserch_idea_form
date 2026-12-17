// ── GAS URL ──
const GAS_URL = "https://script.google.com/macros/s/AKfycbwFGWXonRPSDqhToxurlrxmvb0oMydOdM18_2Jy5aQWDXP60o6bKjkjYYfu741dgkqB/exec";

let currentStep = 1;

// ── Step navigation ──
function goToStep(n) {
  if (n === 2) { runClassification(); }
  if (n === 5) { renderNovelty(); }
  if (n === 6) { renderDocuments(); }
  if (n === 7) { generateSchedule(); }

  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.step-item').forEach((s, i) => {
    s.classList.remove('active');
    if (i + 1 < n) s.classList.add('done');
    else s.classList.remove('done');
  });

  const panel = document.getElementById('panel-' + n);
  const stepNav = document.getElementById('step-nav-' + n);
  if (panel) panel.classList.add('active');
  if (stepNav) stepNav.classList.add('active');

  currentStep = n;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Get form values ──
function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function getRadio(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : '';
}

const IDEA_FIELDS = [
  { key: 'theme', csv: '研究テーマ', selector: '#theme' },
  { key: 'background', csv: '研究の背景・動機', selector: '#background' },
  { key: 'purpose', csv: '研究目的', selector: '#purpose' },
  { key: 'design', csv: '研究デザイン', selector: '#design' },
  { key: 'disease', csv: '研究対象の疾患・領域', selector: '#disease' },
  { key: 'subjects', csv: '研究対象者', selector: '#subjects' },
  { key: 'setting', csv: '研究対象施設・部署', selector: '#setting' },
  { key: 'intervention', csv: '介入の有無', selector: 'input[name="intervention"]', type: 'radio' },
  { key: 'unapproved', csv: '未承認薬・機器', selector: 'input[name="unapproved"]', type: 'radio' },
  { key: 'funding', csv: '企業からの資金提供', selector: 'input[name="funding"]', type: 'radio' },
  { key: 'clinicalTrial', csv: '臨床研究法の対象', selector: 'input[name="clinicalTrial"]', type: 'radio' },
  { key: 'invasiveness', csv: '侵襲の程度', selector: 'input[name="invasiveness"]', type: 'radio' },
  { key: 'multicenter', csv: '多施設共同研究', selector: 'input[name="multicenter"]', type: 'radio' },
  { key: 'retrospective', csv: '後ろ向き研究', selector: 'input[name="retrospective"]', type: 'radio' },
  { key: 'sapPrimaryEndpoint', csv: '主要評価項目', selector: '#sap-primary-endpoint' },
  { key: 'sapDatatype', csv: 'データの型', selector: 'input[name="sap-datatype"]', type: 'radio' },
  { key: 'sapTiming', csv: '測定タイミング', selector: '#sap-timing' },
  { key: 'sapAnalysisSet', csv: '解析対象集団', selector: 'input[name="sap-analysisset"]', type: 'radio' },
  { key: 'sapExclusionPlan', csv: '除外・中断の対処方針', selector: '#sap-exclusion-plan' },
  { key: 'sapPrimaryMethod', csv: '主要解析手法', selector: '#sap-primary-method' },
  { key: 'sapCovariate', csv: '共変量調整', selector: 'input[name="sap-covariate"]', type: 'radio' },
  { key: 'sapCovariates', csv: '調整する共変量', selector: '#sap-covariates' },
  { key: 'sapAlpha', csv: '有意水準', selector: '#sap-alpha' },
  { key: 'sapSided', csv: '検定の方向性', selector: '#sap-sided' },
  { key: 'sapSoftware', csv: '統計ソフト', selector: '#sap-software' },
  { key: 'sapSensitivityOther', csv: '感度分析（その他）', selector: '#sap-sensitivity-other' },
  { key: 'sapMissing', csv: '欠損値の対処法', selector: 'input[name="sap-missing"]', type: 'radio' },
  { key: 'sapDropoutPlan', csv: '中止・脱落時の方針', selector: '#sap-dropout-plan' },
  { key: 'sapDropoutRate', csv: '想定ドロップアウト率', selector: '#sap-dropout-rate' },
  { key: 'sapCheckMethod', csv: 'SAP確認：症例数計算と解析手法の一致', selector: '#sap-check-method', type: 'checkbox' },
  { key: 'sapCheckDatatype', csv: 'SAP確認：評価項目のデータ型と解析手法の整合', selector: '#sap-check-datatype', type: 'checkbox' },
  { key: 'sapCheckAlpha', csv: 'SAP確認：症例数計算と解析計画の有意水準の一致', selector: '#sap-check-alpha', type: 'checkbox' },
  { key: 'sapCheckDropout', csv: 'SAP確認：脱落を考慮した登録予定症例数の記載', selector: '#sap-check-dropout', type: 'checkbox' },
  { key: 'sapCheckAnalysisset', csv: 'SAP確認：主要解析の解析対象集団の明記', selector: '#sap-check-analysisset', type: 'checkbox' },
  { key: 'startDate', csv: '倫理委員会開催日', selector: '#start-date' },
  { key: 'aiIncludeBasic', csv: 'ブラッシュアップ対象：基本情報', selector: '#ai-include-basic', type: 'checkbox' },
  { key: 'aiIncludeDesign', csv: 'ブラッシュアップ対象：デザイン', selector: '#ai-include-design', type: 'checkbox' },
  { key: 'aiIncludeSamplesize', csv: 'ブラッシュアップ対象：症例数', selector: '#ai-include-samplesize', type: 'checkbox' },
  { key: 'aiIncludeSap', csv: 'ブラッシュアップ対象：SAP', selector: '#ai-include-sap', type: 'checkbox' },
  { key: 'aiOutputType', csv: '出力形式', selector: 'input[name="ai-output-type"]', type: 'radio' },
  { key: 'aiExtraInstruction', csv: '追加の指示', selector: '#ai-extra-instruction' },
  { key: 'c1Test', csv: '対応なしt検定：検定の方向性', selector: '#c1-test' },
  { key: 'c1Alpha', csv: '対応なしt検定：有意水準', selector: '#c1-alpha' },
  { key: 'c1Power', csv: '対応なしt検定：検定力', selector: '#c1-power' },
  { key: 'c1M1', csv: '対応なしt検定：対照群の平均', selector: '#c1-m1' },
  { key: 'c1M2', csv: '対応なしt検定：介入群の平均', selector: '#c1-m2' },
  { key: 'c1Sd', csv: '対応なしt検定：標準偏差', selector: '#c1-sd' },
  { key: 'c1Ratio', csv: '対応なしt検定：群比率', selector: '#c1-ratio' },
  { key: 'c2Test', csv: '比率の比較：検定の方向性', selector: '#c2-test' },
  { key: 'c2Alpha', csv: '比率の比較：有意水準', selector: '#c2-alpha' },
  { key: 'c2Power', csv: '比率の比較：検定力', selector: '#c2-power' },
  { key: 'c2P1', csv: '比率の比較：対照群の反応率', selector: '#c2-p1' },
  { key: 'c2P2', csv: '比率の比較：介入群の反応率', selector: '#c2-p2' },
  { key: 'c2Ratio', csv: '比率の比較：群比率', selector: '#c2-ratio' },
  { key: 'c3Test', csv: '対応ありt検定：検定の方向性', selector: '#c3-test' },
  { key: 'c3Alpha', csv: '対応ありt検定：有意水準', selector: '#c3-alpha' },
  { key: 'c3Power', csv: '対応ありt検定：検定力', selector: '#c3-power' },
  { key: 'c3Diff', csv: '対応ありt検定：平均差', selector: '#c3-diff' },
  { key: 'c3Sd', csv: '対応ありt検定：標準偏差', selector: '#c3-sd' },
  { key: 'c4Metric', csv: '感度・特異度：指標', selector: '#c4-metric' },
  { key: 'c4Alpha', csv: '感度・特異度：有意水準', selector: '#c4-alpha' },
  { key: 'c4P', csv: '感度・特異度：期待する感度・特異度', selector: '#c4-p' },
  { key: 'c4D', csv: '感度・特異度：許容誤差', selector: '#c4-d' },
  { key: 'c4Prev', csv: '感度・特異度：有病率', selector: '#c4-prev' },
  { key: 'c5Test', csv: '1標本t検定：検定の方向性', selector: '#c5-test' },
  { key: 'c5Alpha', csv: '1標本t検定：有意水準', selector: '#c5-alpha' },
  { key: 'c5Power', csv: '1標本t検定：検定力', selector: '#c5-power' },
  { key: 'c5Mu0', csv: '1標本t検定：帰無仮説の平均', selector: '#c5-mu0' },
  { key: 'c5Mu1', csv: '1標本t検定：対立仮説の平均', selector: '#c5-mu1' },
  { key: 'c5Sd', csv: '1標本t検定：標準偏差', selector: '#c5-sd' }
];

const IDEA_STORAGE_KEY = 'researchIdeaFormData';
const CALCULATOR_NAMES = [
  '対応なしt検定', '比率の比較', '対応ありt検定', '感度・特異度', '1標本t検定'
];
const calcResults = new Map();
let activeCalcTab = null;
let initialIdeaFields;
let csvImportRequest = 0;

function calcResultSummary() {
  const result = calcResults.get(activeCalcTab);
  if (!result) return '';
  return [result.name, ...result.items.map(item => item.lbl + '：' + item.val)].join('\n');
}

function collectIdeaFields() {
  return Object.fromEntries(IDEA_FIELDS.map(({key, selector, type}) => {
    const value = type === 'radio' ? document.querySelector(selector + ':checked')?.value
      : type === 'checkbox' ? document.querySelector(selector).checked : document.querySelector(selector).value;
    return [key, value ?? ''];
  }));
}

function collectSecondaryEndpoints() {
  return Array.from(document.querySelectorAll('.sap-endpoint-row')).flatMap(row => {
    const name = row.querySelector('.sap-secondary-ep').value;
    const type = row.querySelector('.sap-secondary-type').value;
    return name || type ? [{ name, type }] : [];
  });
}

function collectResearchIdeaData() {
  return {
    ...collectIdeaFields(),
    savedAt: new Date().toISOString(),
    researchType: window._researchType || '',
    calculatedTabs: [...calcResults.keys()],
    activeCalcTab,
    sampleSizeSummary: calcResultSummary(),
    sapSecondaryEndpoints: collectSecondaryEndpoints(),
    sapSensitivityChecks: Array.from(document.querySelectorAll('.sap-sensitivity-chk:checked'), el => el.value),
    sapAdjustedN: document.getElementById('sap-adjusted-n').textContent,
    sapDraft: window._sapDraft || ''
  };
}

function saveResearchIdeaData() {
  try {
    localStorage.setItem(IDEA_STORAGE_KEY, JSON.stringify(collectResearchIdeaData()));
    return true;
  } catch (e) {
    console.error('researchIdeaFormData save error:', e);
    return false;
  }
}

function loadResearchIdeaData() {
  try {
    const data = JSON.parse(localStorage.getItem(IDEA_STORAGE_KEY));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch (e) {
    console.error('researchIdeaFormData load error:', e);
    return null;
  }
}

function restoreResearchIdeaData(data) {
  IDEA_FIELDS.forEach(({key, selector, type}) => {
    const value = data[key] ?? initialIdeaFields[key];
    if (type === 'radio') {
      document.querySelectorAll(selector).forEach(input => { input.checked = input.value === value; });
    } else {
      const input = document.querySelector(selector);
      if (type === 'checkbox') input.checked = value === true;
      else input.value = value;
    }
  });

  const list = document.getElementById('sap-secondary-list');
  list.replaceChildren();
  const endpoints = Array.isArray(data.sapSecondaryEndpoints) ? data.sapSecondaryEndpoints : [];
  endpoints.forEach(endpoint => {
    if (endpoint && typeof endpoint.name === 'string') appendSecondaryEndpoint(endpoint.name, endpoint.type);
  });
  if (!list.children.length) appendSecondaryEndpoint();

  const sensitivity = new Set(Array.isArray(data.sapSensitivityChecks) ? data.sapSensitivityChecks : []);
  document.querySelectorAll('.sap-sensitivity-chk').forEach(input => { input.checked = sensitivity.has(input.value); });
  renderSAPDraft(typeof data.sapDraft === 'string' ? data.sapDraft : '');

  CALCULATOR_NAMES.forEach((_, index) => clearCalcResult(index + 1));
  const tabs = new Set(Array.isArray(data.calculatedTabs) ? data.calculatedTabs : []);
  calculators.forEach((calculate, index) => {
    if (tabs.has(index + 1)) calculate(false);
  });
  activeCalcTab = calcResults.has(data.activeCalcTab) ? data.activeCalcTab : null;
  switchCalcTab(activeCalcTab || 1);
  runClassification();
  generateSchedule();
  sapUpdateDatatype(false);
  sapUpdateSampleSizeSummary();
}

// ============================================================
// ── CSV出力 ──
// ============================================================
function collectCsvRows() {
  const data = collectResearchIdeaData();
  const login = window.ResearchAuth?.getLogin() || {};
  const row = {
    '登録日時': data.savedAt,
    '利用者（氏名）': login.user || '',
    '所属': login.affiliation || ''
  };
  IDEA_FIELDS.forEach(({key, csv, type}) => {
    row[csv] = type === 'checkbox' ? (data[key] ? '有' : '無') : data[key];
  });
  return Object.assign(row, {
    '研究種別（判定結果）': data.researchType,
    '症例数計算サマリ': data.sampleSizeSummary,
    '副次評価項目': JSON.stringify(data.sapSecondaryEndpoints),
    '感度分析': data.sapSensitivityChecks.join('；'),
    '補正後の必要症例数': data.sapAdjustedN,
    'SAPひな型全文': data.sapDraft,
    '計算済みタブ': data.calculatedTabs.join('；'),
    'SAPに引き継ぐ計算タブ': data.activeCalcTab ?? ''
  });
}

function csvEscape(value) {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function downloadCSV() {
  saveResearchIdeaData();
  const row = collectCsvRows();
  const header = Object.keys(row);
  const rows = [header, header.map(key => row[key])];
  const output = '\uFEFF' + rows.map(r => r.map(csvEscape).join(',')).join('\r\n');

  const now = new Date();
  const pad = (n) => ('0' + n).slice(-2);
  const fileName = `研究アイデア_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.csv`;

  const blob = new Blob([output], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  alert('入力内容をCSVファイルとして出力しました。');
}

function openForm5WithData(event) {
  if (saveResearchIdeaData()) return;
  event.preventDefault();
  alert('研究アイデアを保存できないため、様式5に引き継げませんでした。');
}

// ============================================================
// ── CSV読込 ──
// ============================================================
function openCsvPicker() {
  const input = document.getElementById('csv-file-input');
  if (input) input.click();
}

// 引用符とセル内改行を含むCSVを読み込む
function parseCsvText(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let quoteClosed = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else { inQuotes = false; quoteClosed = true; }
    } else if (c === ',' || c === '\r' || c === '\n') {
      row.push(field);
      field = '';
      quoteClosed = false;
      if (c !== ',') {
        rows.push(row);
        row = [];
        if (c === '\r' && text[i + 1] === '\n') i++;
      }
    } else if (quoteClosed || (c === '"' && field !== '')) {
      throw new Error('引用符の形式が正しくありません。');
    } else if (c === '"') {
      inQuotes = true;
    } else {
      field += c;
    }
  }
  if (inQuotes) throw new Error('閉じられていない引用符があります。');
  if (field || row.length || quoteClosed) rows.push([...row, field]);
  return rows.filter(cells => cells.length > 1 || cells[0].trim() !== '');
}

function readCsvIdeaData(text) {
  const rows = parseCsvText(text.replace(/^\uFEFF/, ''));
  const [headers, values] = rows;
  if (!headers?.includes('研究テーマ') || !headers.includes('研究目的')) {
    throw new Error('このアプリから出力したCSVを選択してください。');
  }
  if (rows.length !== 2 || values.length !== headers.length || new Set(headers).size !== headers.length) {
    throw new Error('列見出しと、対応する研究データ1行が必要です。');
  }

  const cells = new Map(headers.map((label, index) => [label, values[index]]));
  const data = Object.fromEntries(IDEA_FIELDS.filter(({csv}) => cells.has(csv)).map(({key, csv, type}) => {
    const value = cells.get(csv);
    return [key, type === 'checkbox' ? value === '有' : value];
  }));

  const endpoints = cells.get('副次評価項目') || '';
  // 旧形式の「名称（型）；名称（型）」も読み込む
  data.sapSecondaryEndpoints = cells.has('計算済みタブ')
    ? JSON.parse(endpoints || '[]')
    : endpoints.split(/[;；]/).flatMap(value => {
      const match = value.match(/^(.*?)（([^（）]*)）$/);
      return match ? [{ name: match[1], type: match[2] }] : [];
    });
  if (!Array.isArray(data.sapSecondaryEndpoints)) throw new Error('副次評価項目の形式が正しくありません。');

  data.sapSensitivityChecks = (cells.get('感度分析') || '').split(/[;；、]/);
  data.sapDraft = cells.get('SAPひな型全文') || '';
  data.calculatedTabs = (cells.get('計算済みタブ') || '').split('；').map(Number);
  data.activeCalcTab = Number(cells.get('SAPに引き継ぐ計算タブ'));
  return data;
}

async function handleCsvFile(file) {
  if (!file) return;
  const request = ++csvImportRequest;
  const status = document.getElementById('csv-status');
  const setStatus = (message, error) => {
    status.textContent = message;
    status.style.color = error ? 'var(--danger)' : 'var(--secondary)';
    status.style.display = 'block';
  };

  try {
    const text = await file.text();
    if (request !== csvImportRequest) return;
    const data = readCsvIdeaData(text);
    restoreResearchIdeaData(data);
    const saved = saveResearchIdeaData();
    const note = Object.hasOwn(data, 'c1Test') ? '' : ' 旧形式のCSVのため、症例数の計算条件は初期値です。';
    setStatus(saved ? 'CSVの内容を復元しました。' + note
      : 'CSVの内容を復元しましたが、ブラウザには保存できませんでした。' + note, !saved);
  } catch (e) {
    if (request !== csvImportRequest) return;
    setStatus('CSVの読み込みに失敗しました: ' + e.message, true);
  }
  goToStep(1);
}

function bindCsvImport() {
  const area = document.getElementById('csv-drop-area');
  const input = document.getElementById('csv-file-input');
  ['dragenter', 'dragover'].forEach(evt => {
    area.addEventListener(evt, e => {
      e.preventDefault();
      area.classList.add('dragover');
    });
  });
  ['dragleave', 'drop'].forEach(evt => {
    area.addEventListener(evt, e => {
      e.preventDefault();
      area.classList.remove('dragover');
    });
  });
  area.addEventListener('drop', e => handleCsvFile(e.dataTransfer?.files[0]));
  input.addEventListener('change', () => {
    const file = input.files[0];
    input.value = '';
    handleCsvFile(file);
  });
  input.addEventListener('click', e => e.stopPropagation());
  area.addEventListener('click', openCsvPicker);
}

function bindAutoSave() {
  const selectors = IDEA_FIELDS.map(({selector}) => selector).concat(
    '.sap-secondary-ep', '.sap-secondary-type', '.sap-sensitivity-chk'
  ).join(', ');
  document.addEventListener('input', e => {
    const input = e.target;
    if (!input.matches(selectors)) return;

    const calcMatch = input.id.match(/^c([1-5])-/);
    if (calcMatch || input.closest('#panel-1, #panel-4')) renderSAPDraft('');
    if (calcMatch) {
      clearCalcResult(Number(calcMatch[1]));
      sapUpdateSampleSizeSummary();
    } else if (CLASSIFICATION_FIELDS.includes(input.name)) {
      runClassification();
    }

    saveResearchIdeaData();
  });
}

const CLASSIFICATION_FIELDS = ['intervention', 'unapproved', 'funding', 'clinicalTrial', 'invasiveness', 'multicenter', 'retrospective'];

// ── Classification logic ──
function runClassification() {
  const intervention  = getRadio('intervention');
  const unapproved    = getRadio('unapproved');
  const funding       = getRadio('funding');
  const clinicalTrial = getRadio('clinicalTrial');
  const retrospective = getRadio('retrospective');

  let type = '', badgeClass = '', description = '', flowSteps = [];

  if (clinicalTrial === 'yes') {
    flowSteps.push({ text: '臨床研究法の対象（特定臨床研究）に該当しますか？', type: 'question' });
    flowSteps.push({ text: 'はい → 特定臨床研究', type: 'answer-yes' });
    type = '特定臨床研究';
    badgeClass = 'badge-spec';
    description = '臨床研究法が適用される特定臨床研究です。認定臨床研究審査委員会（CRB）の審査、jRCTへの登録、モニタリングが必須です。';
  } else if (intervention === 'yes' && (!clinicalTrial || !unapproved || !funding)) {
    description = '臨床研究法の対象、薬剤・機器の使用、企業資金の有無を入力してください。';
  } else if (intervention === 'no' && !retrospective) {
    description = '既存資料・診療情報のみを用いるか選択してください。';
  } else {
    flowSteps.push({ text: '研究に「介入」を行いますか？', type: 'question' });

    if (intervention === 'yes') {
      flowSteps.push({ text: 'はい → 介入研究', type: 'answer-yes' });
      flowSteps.push({ text: '未承認薬・未承認機器を使用しますか？', type: 'question' });

      if (unapproved === 'yes') {
        flowSteps.push({ text: 'はい → 治験（薬事法規制対象）', type: 'answer-yes' });
        flowSteps.push({ text: '医師が自ら実施する治験ですか？', type: 'question' });

        if (funding === 'yes') {
          flowSteps.push({ text: 'いいえ（企業依頼）→ 企業治験', type: 'answer-yes' });
          type = '企業治験';
          badgeClass = 'badge-trial';
          description = '製薬・医療機器企業が依頼する治験です。GCP（医薬品臨床試験の実施基準）が適用されます。最も規制が厳しく、倫理審査委員会（IRB）の承認に加え、薬事規制当局への届出が必要です。';
        } else {
          flowSteps.push({ text: 'はい → 医師主導治験', type: 'answer-yes' });
          type = '医師主導治験';
          badgeClass = 'badge-trial';
          description = '医師が自ら実施する治験です。GCPの適用を受けます。治験計画届（薬機法第80条の2）が必要で、倫理審査委員会の審査と規制当局への届出が必要です。';
        }
      } else if (unapproved === 'na') {
        flowSteps.push({ text: '薬剤・機器を使用しない介入', type: 'answer-no' });
        if (funding === 'yes') {
          description = '薬剤・機器を使用しない企業資金提供ありの介入です。研究種別は臨床研究支援センターに確認してください。';
        } else {
          type = '介入研究（非特定臨床研究）';
          badgeClass = 'badge-inv';
          description = '薬剤・機器を使用しない介入研究です。適用される指針と審査手続きを確認してください。';
        }
      } else {
        flowSteps.push({ text: 'いいえ（承認済み薬剤のみ）→ 承認済みの介入', type: 'answer-no' });
        flowSteps.push({ text: '企業（製薬・医療機器）からの資金提供はありますか？', type: 'question' });

        if (funding === 'yes') {
          flowSteps.push({ text: 'はい → 特定臨床研究（臨床研究法 第2条2項該当）', type: 'answer-yes' });
          type = '特定臨床研究';
          badgeClass = 'badge-spec';
          description = '企業（製薬・医療機器）からの資金提供を受けた承認済み医薬品・機器を用いた介入研究です。臨床研究法第2条2項により特定臨床研究に該当します。認定臨床研究審査委員会（CRB）の審査、jRCTへの登録、モニタリングが必須です。';
        } else {
          flowSteps.push({ text: 'いいえ（自己資金・公的資金のみ）', type: 'answer-no' });
          flowSteps.push({ text: 'いいえ → 介入研究（非特定臨床研究）', type: 'answer-no' });
          type = '介入研究（非特定臨床研究）';
          badgeClass = 'badge-inv';
          description = '承認済み医薬品・機器を用いた介入研究で、臨床研究法の規制対象外です。「人を対象とする生命科学・医学系研究に関する倫理指針」が適用され、倫理審査委員会（IRB）の承認が必要です。侵襲の程度により審査区分が変わります。';
        }
      }
    } else if (intervention === 'no') {
      flowSteps.push({ text: 'いいえ → 観察研究・調査研究', type: 'answer-no' });
      flowSteps.push({ text: '既存資料・診療情報のみを使用しますか？', type: 'question' });

      if (retrospective === 'yes') {
        flowSteps.push({ text: 'はい → 後ろ向き観察研究', type: 'answer-yes' });
        type = '後ろ向き観察研究';
        badgeClass = 'badge-obs';
        description = '既存の診療情報・データベースを用いた後ろ向き研究です。「人を対象とする生命科学・医学系研究に関する倫理指針」が適用されます。個人情報の適切な管理と匿名化が必要です。侵襲なしの場合、倫理審査は簡略審査の対象になる可能性があります。';
      } else {
        flowSteps.push({ text: 'いいえ（前向き収集あり）→ 前向き観察研究', type: 'answer-no' });
        type = '前向き観察研究';
        badgeClass = 'badge-obs';
        description = '前向きにデータを収集する観察研究（コホート研究・横断研究等）です。「人を対象とする生命科学・医学系研究に関する倫理指針」が適用されます。研究参加者への十分なインフォームド・コンセントが必要です。';
      }

      if (funding === 'yes') {
        flowSteps.push({ text: '⚠️ 企業からの資金提供あり → 特定臨床研究（介入研究の場合）に該当する可能性があります', type: 'answer-yes' });
        description += ' ⚠️ 企業（製薬・医療機器）からの資金提供がある場合、介入研究では臨床研究法上の特定臨床研究に該当する可能性があります。研究内容を改めて確認し、必要に応じて臨床研究支援室に相談してください。';
      }
    } else {
      description = 'ステップ1に戻り、「介入を行いますか？」を選択してください。';
      flowSteps = [{ text: '介入の有無が選択されていません。ステップ1に戻ってください。', type: 'question' }];
    }
  }

  window._researchType = type;

  const fc = document.getElementById('flowchart-visual');
  if (fc) {
    fc.innerHTML = '';
    flowSteps.forEach((s, i) => {
      if (i > 0) {
        const arr = document.createElement('div');
        arr.className = 'flow-arrow';
        fc.appendChild(arr);
      }
      const node = document.createElement('div');
      node.className = 'flow-node ' + s.type;
      node.textContent = s.text;
      fc.appendChild(node);
    });

    if (type) {
      const arr = document.createElement('div');
      arr.className = 'flow-arrow';
      fc.appendChild(arr);

      const result = document.createElement('div');
      result.className = 'flow-node result-node';
      result.innerHTML = '🏁 判定結果：<strong>' + type + '</strong>';
      fc.appendChild(result);
    }
  }

  const badgeArea = document.getElementById('classification-badge-area');
  if (badgeArea) {
    badgeArea.innerHTML = badgeClass
      ? `<span class="result-badge ${badgeClass}">${type}</span>`
      : '';
  }

  const desc = document.getElementById('classification-desc');
  if (desc) {
    desc.textContent = description;
    desc.classList.remove('hidden');
  }
}

// ============================================================
// ── Novelty / keywords ──
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}
// ============================================================
window._selectedKwEn = new Set();
window._selectedKwJa = new Set();

function renderNovelty() {
  const theme = getVal('theme');
  const disease = getVal('disease');
  const purpose = getVal('purpose');
  const keywords = generateKeywords(theme, disease, purpose);

  window._selectedKwEn = new Set();
  window._selectedKwJa = new Set();

  const area = document.getElementById('novelty-keywords-area');
  if (area) {
    area.innerHTML = `
      <h3>🔑 推奨検索キーワード</h3>
      <p class="kw-hint">キーワードをクリックして選択 → 下のデータベースボタンで検索できます</p>
      <div class="doc-section">
        <h4>英語キーワード（PubMed用）</h4>
        <div class="kw-tag-list" id="kw-en-list">
          ${keywords.en.map((k) =>
            `<button class="kw-tag" data-lang="en" data-kw="${escapeHtml(k)}"
              onclick="toggleKwTag(this,'en')">${escapeHtml(k)}</button>`
          ).join('')}
        </div>
      </div>
      <div class="doc-section">
        <h4>日本語キーワード（医中誌Web用）</h4>
        <div class="kw-tag-list" id="kw-ja-list">
          ${keywords.ja.map((k) =>
            `<button class="kw-tag" data-lang="ja" data-kw="${escapeHtml(k)}"
              onclick="toggleKwTag(this,'ja')">${escapeHtml(k)}</button>`
          ).join('')}
        </div>
      </div>
      <div id="kw-selected-count" class="kw-selected-count" style="display:none;"></div>
    `;
  }

  const assess = document.getElementById('novelty-assessment');
  if (assess) {
    assess.innerHTML = `
      <h3>📌 新規性評価の視点</h3>
      <div class="doc-list">
        <div class="doc-item"><span class="doc-num">Population</span><span>${escapeHtml(getVal('subjects') || '（未入力）')}</span></div>
        <div class="doc-item"><span class="doc-num">Setting</span><span>${escapeHtml(getVal('setting') || '（未入力）')}</span></div>
        <div class="doc-item"><span class="doc-num">Design</span><span>${escapeHtml(getVal('design') || '（未入力）')}</span></div>
        <div class="doc-item"><span class="doc-num">研究種別</span><span>${escapeHtml(window._researchType || '（要判定）')}</span></div>
      </div>
    `;
  }

  renderDbList();
}

function toggleKwTag(btn, lang) {
  const kw = btn.dataset.kw;
  const set = lang === 'en' ? window._selectedKwEn : window._selectedKwJa;

  if (set.has(kw)) {
    set.delete(kw);
    btn.classList.remove('selected');
  } else {
    set.add(kw);
    btn.classList.add('selected');
  }

  updateKwCount();
  renderDbList();
}

function updateKwCount() {
  const total = window._selectedKwEn.size + window._selectedKwJa.size;
  const el = document.getElementById('kw-selected-count');
  const tip = document.getElementById('kw-search-tip');

  if (!el) return;

  if (total > 0) {
    el.style.display = 'block';
    el.textContent = `✓ ${total}件のキーワードを選択中（英語：${window._selectedKwEn.size}件、日本語：${window._selectedKwJa.size}件）`;
    if (tip) tip.classList.add('show');
  } else {
    el.style.display = 'none';
    if (tip) tip.classList.remove('show');
  }
}

function buildSearchUrl(db) {
  const enArr = Array.from(window._selectedKwEn);
  const jaArr = Array.from(window._selectedKwJa);
  const allArr = [...enArr, ...jaArr];
  const hasEn = enArr.length > 0;
  const hasJa = jaArr.length > 0;
  const hasAny = allArr.length > 0;

  switch (db) {
    case 'pubmed': {
      if (!hasEn && !hasAny) return 'https://pubmed.ncbi.nlm.nih.gov/';
      const terms = (hasEn ? enArr : allArr)
        .map(k => `"${k}"[Title/Abstract]`).join(' AND ');
      return `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(terms)}`;
    }
    case 'jamas': {
      if (!hasJa && !hasAny) return 'https://search.jamas.or.jp/';
      const q = (hasJa ? jaArr : allArr).join(' AND ');
      return `https://search.jamas.or.jp/api/opensearch?q=${encodeURIComponent(q)}`;
    }
    case 'cochrane': {
      if (!hasEn && !hasAny) return 'https://www.cochranelibrary.com/';
      const q = (hasEn ? enArr : allArr).join(' AND ');
      return `https://www.cochranelibrary.com/search?q=${encodeURIComponent(q)}&t=1`;
    }
    case 'jrct':
      return 'https://jrct.mhlw.go.jp/search';
    case 'semantic': {
      if (!hasEn && !hasAny) return 'https://www.semanticscholar.org/';
      const q = (hasEn ? enArr : allArr).join(' ');
      return `https://www.semanticscholar.org/search?q=${encodeURIComponent(q)}&sort=Relevance`;
    }
    default:
      return '#';
  }
}

function renderDbList() {
  const hasAny = window._selectedKwEn.size + window._selectedKwJa.size > 0;
  const DBS = [
    {
      id: 'pubmed',
      label: '英文文献',
      name: 'PubMed / MEDLINE',
      desc: '国際医学文献の主要データベース',
      baseUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
      formula: () => {
        const arr = Array.from(window._selectedKwEn);
        if (!arr.length) return null;
        return arr.map(k => `"${k}"[Title/Abstract]`).join(' AND ');
      }
    },
    {
      id: 'jamas',
      label: '日本語文献',
      name: '医中誌Web',
      desc: '国内医学文献の総合データベース',
      baseUrl: 'https://search.jamas.or.jp/',
      formula: () => {
        const arr = Array.from(window._selectedKwJa);
        if (!arr.length) return null;
        return arr.join(' AND ');
      }
    },
    {
      id: 'cochrane',
      label: '系統的レビュー',
      name: 'Cochrane Library',
      desc: '系統的レビュー・メタアナリシス',
      baseUrl: 'https://www.cochranelibrary.com/',
      formula: () => {
        const arr = Array.from(window._selectedKwEn);
        if (!arr.length) return null;
        return arr.join(' AND ');
      }
    },
    {
      id: 'jrct',
      label: '試験登録',
      name: 'jRCT（日本臨床試験登録システム）',
      desc: '国内臨床試験登録（※ キーワードをコピーして検索欄に貼り付けてください）',
      baseUrl: 'https://jrct.mhlw.go.jp/search',
      formula: () => {
        const arr = [...Array.from(window._selectedKwJa), ...Array.from(window._selectedKwEn)];
        if (!arr.length) return null;
        return arr.join(' ');
      }
    },
    {
      id: 'semantic',
      label: 'AI検索',
      name: 'Semantic Scholar',
      desc: 'AI支援論文検索',
      baseUrl: 'https://www.semanticscholar.org/',
      formula: () => {
        const arr = Array.from(window._selectedKwEn);
        if (!arr.length) return null;
        return arr.join(' ');
      }
    }
  ];

  const container = document.getElementById('db-list-area');
  if (!container) return;

  container.innerHTML = DBS.map(db => {
    const formula = db.formula();
    const btnActive = hasAny;
    const formulaHtml = formula
      ? `<div style="margin-top:4px;font-size:0.75rem;font-family:monospace;
           background:#f0f4ff;padding:3px 7px;border-radius:4px;color:var(--primary);
           word-break:break-all;">
           ${formula.replace(/</g, '&lt;').replace(/>/g, '&gt;')}
         </div>`
      : '';

    return `
      <div class="db-item" id="db-${db.id}">
        <span class="db-label">${db.label}</span>
        <div style="flex:1;min-width:0;">
          <a class="db-link" href="${db.baseUrl}" target="_blank" rel="noopener noreferrer">${db.name}</a>
          <div class="db-desc">${db.desc}</div>
          ${formulaHtml}
        </div>
        <button class="db-search-btn"
          ${btnActive ? '' : 'disabled'}
          onclick="openDbSearch('${db.id}', event)"
          title="${hasAny ? '選択したキーワードで検索' : 'キーワードを選択してください'}">
          🔍 検索
        </button>
      </div>`;
  }).join('');
}

function openDbSearch(dbId, event) {
  event.preventDefault();
  const url = buildSearchUrl(dbId);

  if (dbId === 'jrct') {
    const jaArr = Array.from(window._selectedKwJa);
    const enArr = Array.from(window._selectedKwEn);
    const kwText = [...jaArr, ...enArr].join(' ');

    if (kwText) {
      navigator.clipboard.writeText(kwText).then(() => {
        alert('キーワードをクリップボードにコピーしました。\njRCT の検索欄に貼り付けてください。\n\n' + kwText);
      }).catch(() => {
        window.prompt('以下のキーワードをコピーして jRCT 検索欄に貼り付けてください:', kwText);
      });
    }

    window.open(url, '_blank');
    return;
  }

  window.open(url, '_blank');
}

function generateKeywords(theme, disease, purpose) {
  const base = (theme + ' ' + disease + ' ' + purpose).replace(/[　]/g, ' ');
  const jaWords = base.split(/[\s、。，．,\.]+/).filter(w => w.length > 1).slice(0, 5);

  while (jaWords.length < 5) {
    jaWords.push(['臨床研究', '観察研究', 'がん', '看護', '介入'][jaWords.length]);
  }

  const enMap = {
    'がん': 'cancer',
    '腫瘍': 'tumor',
    '乳がん': 'breast cancer',
    '肺がん': 'lung cancer',
    '胃がん': 'gastric cancer',
    '大腸': 'colorectal',
    '術後': 'postoperative',
    '疼痛': 'pain',
    '看護': 'nursing',
    '介入': 'intervention',
    '観察': 'observational',
    '治療': 'treatment',
    '予後': 'prognosis',
    'QOL': 'quality of life',
    '化学療法': 'chemotherapy',
    '緩和': 'palliative',
    '外来': 'outpatient',
    '入院': 'inpatient',
    'リハビリ': 'rehabilitation',
    '栄養': 'nutrition',
    '感染': 'infection'
  };

  const enWords = [];
  for (const [ja, en] of Object.entries(enMap)) {
    if (base.includes(ja)) enWords.push(en);
    if (enWords.length >= 5) break;
  }

  const defaults = ['clinical study', 'randomized controlled trial', 'cohort study', 'observational study', 'cancer care'];
  while (enWords.length < 5) {
    enWords.push(defaults[enWords.length]);
  }

  return { ja: jaWords, en: enWords };
}

// ── Documents list ──
function renderDocuments() {
  const type = window._researchType || '';
  const isRetrospective = type === '後ろ向き観察研究';
  const multicenter = getRadio('multicenter');
  const isTrial = type === '企業治験' || type === '医師主導治験';

  let html = '';

  html += `
    <div class="doc-section">
      <h4>📋 全研究共通（必須）</h4>
      <div class="doc-list">
        <div class="doc-item">
          <span class="doc-num">様式5</span>
          <span>
            <a href="study-plan-outline.html?from=idea"
               target="_blank"
               rel="noopener noreferrer"
               onclick="openForm5WithData(event)">
              研究計画概略書
            </a>
          </span>
          <span class="required">必須</span>
        </div>
        <div class="doc-item"><span class="doc-num">様式7</span><span>研究者の履歴書</span><span class="required">必須</span></div>
        <div class="doc-item"><span class="doc-num">様式40</span><span>利益相反自己申告書</span><span class="required">必須</span></div>
        <div class="doc-item"><span class="doc-num">様式29</span><span>誓約書</span><span class="required">必須</span></div>
        <div class="doc-item"><span class="doc-num">研究計画書</span><span>詳細な研究プロトコル</span><span class="required">必須</span></div>
      </div>
    </div>`;

  if (isRetrospective && multicenter === 'no') {
    html += `
      <div class="doc-section">
        <h4>📋 後ろ向き観察研究（SCC内後向き観察研究用）</h4>
        <div class="doc-list">
          <div class="doc-item"><span class="doc-num">様式8-3</span><span>臨床研究申請書（SCC内後向き観察研究用）</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式6</span><span>分担者リスト</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">院内掲示文書</span><span>様式39 院内掲示文書（オプトアウト対応）</span><span class="optional">条件付</span></div>
        </div>
      </div>`;
  } else if (isRetrospective) {
    html += '<div class="info-box">様式8-3はSCC内後向き観察研究用です。研究の実施施設を確認し、必要書類は臨床研究支援センターに確認してください。</div>';
  } else if (type === '前向き観察研究') {
    html += `
      <div class="doc-section">
        <h4>📋 前向き観察研究</h4>
        <div class="doc-list">
          <div class="doc-item"><span class="doc-num">様式8</span><span>臨床研究申請書（臨床研究IRB用）</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式8-1</span><span>計画書作成者が配慮するべきポイントの申請者チェック表</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式6</span><span>分担者リスト</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式38</span><span>臨床研究への参加についての同意書（インフォームドコンセント）</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式13</span><span>研究経費概算書</span><span class="optional">要確認</span></div>
        </div>
      </div>`;
  }

  if (type === '介入研究（非特定臨床研究）') {
    html += `
      <div class="doc-section">
        <h4>📋 介入研究共通書類</h4>
        <div class="doc-list">
          <div class="doc-item"><span class="doc-num">様式8</span><span>臨床研究申請書（臨床研究IRB用）</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式8-1</span><span>計画書作成者チェック表</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式6</span><span>分担者リスト</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式38</span><span>インフォームドコンセント同意書</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式13</span><span>研究経費概算書</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式15</span><span>モニタリング申請書</span><span class="required">必須</span></div>
        </div>
      </div>`;
  }

  if (isTrial) {
    html += `
      <div class="doc-section">
        <h4>⚠️ 治験（企業治験・医師主導治験）追加書類</h4>
        <div class="warn-box">治験はGCPが適用され、通常の臨床研究より大幅に多くの書類が必要です。治験統一書式（厚生労働省様式）を使用してください。</div>
        <div class="doc-list">
          <div class="doc-item"><span class="doc-num">治験統一書式</span><span>治験の依頼等に係る統一書式（厚生労働省様式）</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">治験計画届</span><span>薬機法に基づく治験計画届（薬事規制当局へ）</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">治験薬概要書</span><span>Investigator's Brochure（IB）</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式18</span><span>被検者の安全等に関わる報告書</span><span class="required">必須</span></div>
          <div class="doc-item"><span class="doc-num">様式20</span><span>重篤な有害事象等報告書</span><span class="required">必須</span></div>
        </div>
      </div>`;
  }

  if (!type) {
    html += '<div class="info-box">研究種別を判定した後、研究種別ごとの書類を確認できます。</div>';
  } else if (type === '特定臨床研究') {
    html += '<div class="info-box">特定臨床研究の提出先と必要様式は、臨床研究支援センターに確認してください。</div>';
  }

  const container = document.getElementById('documents-list-area');
  if (container) container.innerHTML = html;
}

// ── Novelty progress ──
function updateNoveltyProgress() {
  const checks = Array.from(document.querySelectorAll('.novelty-chk'));
  if (!checks.length) return;

  const done = checks.filter(c => c.checked).length;
  const rate = Math.round((done / checks.length) * 100);

  const bar = document.getElementById('novelty-progress-bar');
  const fill = document.getElementById('novelty-progress-fill');
  const label = document.getElementById('novelty-progress-label');
  if (!bar || !fill || !label) return;

  if (done > 0) {
    bar.style.display = 'block';
    fill.style.width = rate + '%';
    label.textContent = `チェック達成率：${rate}%（${done}/${checks.length}項目）`;
  } else {
    bar.style.display = 'none';
  }
}

// ── Sample size helper ──
function zAlpha(alpha, two) {
  const p = two ? 1 - alpha / 2 : 1 - alpha;
  return inverseNormal(p);
}

function zBeta(power) {
  return inverseNormal(power);
}

function inverseNormal(p) {
  const a1 = -39.6968302866538, a2 = 220.946098424521, a3 = -275.928510446969;
  const a4 = 138.357751867269, a5 = -30.6647980661472, a6 = 2.50662827745924;
  const b1 = -54.4760987982241, b2 = 161.585836858041, b3 = -155.698979859887;
  const b4 = 66.8013118877197, b5 = -13.2806815528857;
  const c1 = -0.00778489400243029, c2 = -0.322396458041136, c3 = -2.40075827716184;
  const c4 = -2.54973253934373, c5 = 4.37466414146497, c6 = 2.93816398269878;
  const d1 = 0.00778469570904146, d2 = 0.32246712907004, d3 = 2.445134137143;
  const d4 = 3.75440866190742;
  const plow = 0.02425, phigh = 1 - plow;
  let q, r;

  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
      ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  }

  if (phigh < p) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
      ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  }

  q = p - 0.5;
  r = q * q;
  return (((((a1 * r + a2) * r + a3) * r + a4) * r + a5) * r + a6) * q /
    (((((b1 * r + b2) * r + b3) * r + b4) * r + b5) * r + 1);
}

function calcTTest(interactive = true) {
  if (!validateCalcInputs(1, interactive)) return;
  const two = document.getElementById('c1-test').value === 'two';
  const alpha = parseFloat(document.getElementById('c1-alpha').value);
  const power = parseFloat(document.getElementById('c1-power').value);
  const m1 = parseFloat(document.getElementById('c1-m1').value);
  const m2 = parseFloat(document.getElementById('c1-m2').value);
  const sd = parseFloat(document.getElementById('c1-sd').value);
  const ratio = parseFloat(document.getElementById('c1-ratio').value);

  const za = zAlpha(alpha, two);
  const zb = zBeta(power);
  const d = Math.abs(m1 - m2) / sd;
  const n1 = Math.max(2, Math.ceil((za + zb) ** 2 * (1 + 1 / ratio) / d ** 2));
  const n2 = Math.max(2, Math.ceil(n1 * ratio));

  finishCalculation(1, n1 + n2, [
    { val: n1, lbl: '対照群（人）' },
    { val: n2, lbl: '介入群（人）' },
    { val: n1 + n2, lbl: '総症例数（人）' },
    { val: d.toFixed(2), lbl: "Cohen's d" }
  ], interactive);
}

function calcProportions(interactive = true) {
  if (!validateCalcInputs(2, interactive)) return;
  const two = document.getElementById('c2-test').value === 'two';
  const alpha = parseFloat(document.getElementById('c2-alpha').value);
  const power = parseFloat(document.getElementById('c2-power').value);
  const p1 = parseFloat(document.getElementById('c2-p1').value) / 100;
  const p2 = parseFloat(document.getElementById('c2-p2').value) / 100;
  const ratio = parseFloat(document.getElementById('c2-ratio').value);

  const za = zAlpha(alpha, two);
  const zb = zBeta(power);
  const p = (p1 + ratio * p2) / (1 + ratio);
  const n1 = Math.ceil(
    (za * Math.sqrt((1 + 1 / ratio) * p * (1 - p)) +
      zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2) / ratio)) ** 2 /
    (p2 - p1) ** 2
  );
  const n2 = Math.ceil(n1 * ratio);

  finishCalculation(2, n1 + n2, [
    { val: n1, lbl: '対照群（人）' },
    { val: n2, lbl: '介入群（人）' },
    { val: n1 + n2, lbl: '総症例数（人）' },
    { val: ((p2 - p1) * 100).toFixed(1) + '%', lbl: '反応率の差' }
  ], interactive);
}

function calcPaired(interactive = true) {
  if (!validateCalcInputs(3, interactive)) return;
  const two = document.getElementById('c3-test').value === 'two';
  const alpha = parseFloat(document.getElementById('c3-alpha').value);
  const power = parseFloat(document.getElementById('c3-power').value);
  const diff = parseFloat(document.getElementById('c3-diff').value);
  const sd = parseFloat(document.getElementById('c3-sd').value);

  const za = zAlpha(alpha, two);
  const zb = zBeta(power);
  const d = Math.abs(diff) / sd;
  const n = Math.max(2, Math.ceil((za + zb) ** 2 / d ** 2));

  finishCalculation(3, n, [
    { val: n, lbl: '必要症例数（人）' },
    { val: d.toFixed(2), lbl: "Cohen's d" }
  ], interactive);
}

function calcSensSpec(interactive = true) {
  if (!validateCalcInputs(4, interactive)) return;
  const alpha = parseFloat(document.getElementById('c4-alpha').value);
  const p = parseFloat(document.getElementById('c4-p').value);
  const d = parseFloat(document.getElementById('c4-d').value);
  const prev = parseFloat(document.getElementById('c4-prev').value);

  const za = zAlpha(alpha, true);
  const nTarget = Math.ceil(za ** 2 * p * (1 - p) / d ** 2);
  const specificity = getVal('c4-metric') === 'specificity';
  const targetShare = specificity ? Number((1 - prev).toPrecision(15)) : prev;
  const nTotal = Math.ceil(nTarget / targetShare);

  finishCalculation(4, nTotal, [
    { val: nTarget, lbl: specificity ? '陰性例数（人）' : '陽性例数（人）' },
    { val: nTotal, lbl: '総対象者数（人）' }
  ], interactive);
}

function calcOneSample(interactive = true) {
  if (!validateCalcInputs(5, interactive)) return;
  const two = document.getElementById('c5-test').value === 'two';
  const alpha = parseFloat(document.getElementById('c5-alpha').value);
  const power = parseFloat(document.getElementById('c5-power').value);
  const mu0 = parseFloat(document.getElementById('c5-mu0').value);
  const mu1 = parseFloat(document.getElementById('c5-mu1').value);
  const sd = parseFloat(document.getElementById('c5-sd').value);

  const za = zAlpha(alpha, two);
  const zb = zBeta(power);
  const d = Math.abs(mu1 - mu0) / sd;
  const n = Math.max(2, Math.ceil((za + zb) ** 2 / d ** 2));

  finishCalculation(5, n, [
    { val: n, lbl: '必要症例数（人）' },
    { val: d.toFixed(2), lbl: "Cohen's d" }
  ], interactive);
}

const calculators = [calcTTest, calcProportions, calcPaired, calcSensSpec, calcOneSample];

// 画面とSAPで同じ計算結果を参照する
function finishCalculation(tab, total, items, interactive) {
  const el = document.getElementById('c' + tab + '-result');
  const valid = Number.isSafeInteger(total) && total > 0 && items.every(item =>
    Number.isFinite(parseFloat(item.val))
  );
  clearCalcResult(tab);
  if (valid) {
    const name = tab === 4
      ? CALCULATOR_NAMES[tab - 1] + '（' + (getVal('c4-metric') === 'specificity' ? '特異度' : '感度') + '）'
      : CALCULATOR_NAMES[tab - 1];
    calcResults.set(tab, { name, total, items });
    el.replaceChildren(...items.map(({val, lbl}) => {
      const number = document.createElement('div');
      number.className = 'calc-num';
      const value = document.createElement('div');
      value.className = 'val';
      value.textContent = val;
      const label = document.createElement('div');
      label.className = 'lbl';
      label.textContent = lbl;
      number.append(value, label);
      return number;
    }));
    el.classList.remove('hidden');
  } else if (interactive) {
    el.textContent = '症例数を計算できません。入力範囲と、比較する値に差があることを確認してください。';
    el.classList.remove('hidden');
  }

  if (interactive) {
    if (valid) activeCalcTab = tab;
    renderSAPDraft('');
    sapUpdateSampleSizeSummary();
    saveResearchIdeaData();
  }
}

function clearCalcResult(tab) {
  calcResults.delete(tab);
  if (activeCalcTab === tab) activeCalcTab = null;
  const el = document.getElementById('c' + tab + '-result');
  el.textContent = '';
  el.classList.add('hidden');
}

function resetCalc(tab) {
  clearCalcResult(tab);
  renderSAPDraft('');
  sapUpdateSampleSizeSummary();
  saveResearchIdeaData();
}

// 入力の最小値・最大値を確認する。刻み幅は表示上の操作単位として扱う
function validateCalcInputs(tab, interactive) {
  const inputs = Array.from(document.querySelectorAll('#cpanel-' + tab + ' input[type="number"]'));
  const valid = inputs.every(input => Number.isFinite(input.valueAsNumber)
    && !input.validity.rangeUnderflow && !input.validity.rangeOverflow);
  if (!valid) finishCalculation(tab, null, [], interactive);
  return valid;
}

function switchCalcTab(n) {
  for (let i = 1; i <= 5; i++) {
    const panel = document.getElementById('cpanel-' + i);
    if (panel) panel.classList.toggle('hidden', i !== n);

    const btn = document.getElementById('ctab-' + i);
    if (btn) btn.style.borderBottom = i === n ? '3px solid var(--primary)' : '';
  }
}

function selectCalcTab(tab) {
  switchCalcTab(tab);
  if (calcResults.has(tab) && activeCalcTab !== tab) {
    activeCalcTab = tab;
    renderSAPDraft('');
    sapUpdateSampleSizeSummary();
    saveResearchIdeaData();
  }
}

// ── Schedule ──
function generateSchedule() {
  const input = document.getElementById('start-date');
  const container = document.getElementById('schedule-area');
  if (!container) return;

  let committeeDate = null;
  if (input && input.value) {
    committeeDate = new Date(input.value);
  } else {
    container.innerHTML = '<div class="info-box">倫理委員会開催日を入力してください。</div>';
    return;
  }

  function addDays(d, days) {
    const nd = new Date(d);
    nd.setDate(nd.getDate() + days);
    return nd;
  }

  function addMonths(d, months) {
    const nd = new Date(d);
    const originalDate = nd.getDate();
    nd.setMonth(nd.getMonth() + months);

    if (nd.getDate() !== originalDate) {
      nd.setDate(0);
    }
    return nd;
  }

  function fmt(d) {
    const y = d.getFullYear();
    const m = ('0' + (d.getMonth() + 1)).slice(-2);
    const day = ('0' + d.getDate()).slice(-2);
    return `${y}-${m}-${day}`;
  }

  const beforeMilestones = [
    { phase: '準備開始', date: addMonths(committeeDate, -2), title: '研究構想・先行研究整理', desc: '研究テーマ・背景・目的の明確化、文献検索開始' },
    { phase: '7週前', date: addDays(committeeDate, -49), title: '研究計画相談', desc: '臨床研究支援センターへ事前相談、様式5作成開始' },
    { phase: '5週前', date: addDays(committeeDate, -35), title: '書類作成', desc: '研究計画書、説明文書、必要書類の整備' },
    { phase: '3週前', date: addDays(committeeDate, -21), title: '提出準備', desc: '申請書最終確認、院内調整、提出準備' },
    { phase: '委員会当日', date: committeeDate, title: '倫理委員会審査', desc: 'IRB/倫理審査委員会で審査' }
  ];

  const afterMilestones = [
    { phase: '2週後', date: addDays(committeeDate, 14), title: 'IRB結果受領', desc: '承認・条件付き承認・修正指示への対応' },
    { phase: '4週後', date: addDays(committeeDate, 28), title: '研究開始準備', desc: 'CRF整備、研究者説明、データ収集開始準備' },
    { phase: '6週後', date: addDays(committeeDate, 42), title: '研究開始', desc: '同意取得・症例登録・データ収集開始' }
  ];

  const milestones = [...beforeMilestones, ...afterMilestones];

  container.innerHTML = `
    <div class="timeline">
      ${milestones.map((m, i) => `
        <div class="tl-item ${m.phase} ${i === milestones.length - 1 ? 'milestone' : ''}">
          <div class="tl-week">${m.phase}<br>${fmt(m.date)}</div>
          <div class="tl-title">${m.title}</div>
          <div class="tl-desc">${m.desc}</div>
        </div>
      `).join('')}
    </div>
  `;
}

// ── Markdown → HTML ──
function markdownToHtml(md) {
  let html = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  html = html.replace(/^### (.*)$/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*)$/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*)$/gim, '<h1>$1</h1>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  html = html.replace(/^- (.*)$/gim, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>');
  html = html.replace(/\n{2,}/g, '</p><p>');
  html = '<p>' + html + '</p>';
  html = html.replace(/<p><\/p>/g, '');
  html = html.replace(/<\/ul>\s*<ul>/g, '');
  return html;
}

// ── AI Brushup ──
function copyAiResult() {
  const el = document.getElementById('ai-result');
  if (!el) return;

  const range = document.createRange();
  range.selectNodeContents(el);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);

  document.execCommand('copy');
  sel.removeAllRanges();
  alert('AI結果をクリップボードにコピーしました。');
}

function printAiResult() {
  const el = document.getElementById('ai-result');
  if (!el) return;

  const win = window.open('', '_blank');
  win.document.write('<html><head><title>ブラッシュアップ結果</title></head><body>');
  win.document.write(el.innerHTML);
  win.document.write('</body></html>');
  win.document.close();
  win.print();
}

function resetAi() {
  const result = document.getElementById('ai-result');
  const aibtns = document.getElementById('ai-btns');

  if (result) {
    result.innerHTML = '';
    result.style.display = 'none';
  }
  if (aibtns) aibtns.style.display = 'none';

  document.querySelectorAll('#panel-7 .checkbox-group input').forEach(c => {
    c.checked = false;
  });
}

// ── Print all ──
function printAll() {
  window.print();
}

// ── 終了画面 ──
function showEndScreen() {
  if (!confirm('入力内容をリセットして終了しますか？')) return;
  resetAllInputs();

  const endScreen = document.getElementById('endScreen');
  if (endScreen) endScreen.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function restartFromEnd() {
  const endScreen = document.getElementById('endScreen');
  if (endScreen) endScreen.classList.remove('active');
  goToStep(1);
}

function resetAllInputs() {
  csvImportRequest++;
  restoreResearchIdeaData({});
  window._selectedKwEn = new Set();
  window._selectedKwJa = new Set();
  localStorage.removeItem(IDEA_STORAGE_KEY);

  const fv = document.getElementById('flowchart-visual');
  if (fv) fv.innerHTML = '';

  const ba = document.getElementById('classification-badge-area');
  if (ba) ba.innerHTML = '';

  const desc = document.getElementById('classification-desc');
  if (desc) {
    desc.innerHTML = '';
    desc.classList.add('hidden');
  }

  ['c1-result', 'c2-result', 'c3-result', 'c4-result', 'c5-result'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });

  const noveltyKw = document.getElementById('novelty-keywords-area');
  if (noveltyKw) noveltyKw.innerHTML = '';

  const noveltyAs = document.getElementById('novelty-assessment');
  if (noveltyAs) noveltyAs.innerHTML = '';

  const dbList = document.getElementById('db-list-area');
  if (dbList) dbList.innerHTML = '';

  const docs = document.getElementById('documents-list-area');
  if (docs) docs.innerHTML = '';

  const sched = document.getElementById('schedule-area');
  if (sched) sched.innerHTML = '';

  const aiRes = document.getElementById('ai-result');
  if (aiRes) {
    aiRes.innerHTML = '';
    aiRes.style.display = 'none';
  }

  const aibtns = document.getElementById('ai-btns');
  if (aibtns) aibtns.style.display = 'none';

  updateNoveltyProgress();
  renderDbList();
}

// ── Init ──
window.addEventListener('DOMContentLoaded', () => {
  initialIdeaFields = collectIdeaFields();
  restoreResearchIdeaData(loadResearchIdeaData() || {});
  renderDbList();
  bindAutoSave();
  bindCsvImport();
});

// ============================================================
// ── SAP（統計解析計画）関連関数 ──
// ============================================================

let currentSapStep = 1;
const SAP_TOTAL = 7;

function sapGoTo(n) {
  for (let i = 1; i <= SAP_TOTAL; i++) {
    const panel = document.getElementById('sap-panel-' + i);
    if (panel) panel.classList.toggle('hidden', i !== n);

    const nav = document.getElementById('sap-nav-' + i);
    if (nav) {
      nav.classList.remove('active', 'done');
      if (i === n) nav.classList.add('active');
      else if (i < n) nav.classList.add('done');
    }
  }

  currentSapStep = n;

  const pct = Math.round((n / SAP_TOTAL) * 100);
  const bar = document.getElementById('sap-progress-bar');
  const label = document.getElementById('sap-progress-label');
  if (bar) bar.style.width = pct + '%';
  if (label) label.textContent = 'Step ' + n + ' / ' + SAP_TOTAL;

  if (n === 4) sapUpdateMethodRecommend(false);
  if (n === 7) sapUpdateSampleSizeSummary();
}

function sapUpdateDatatype(selectRecommendation = true) {
  const val = getRadio('sap-datatype');
  const tip = document.getElementById('sap-datatype-tip');
  if (!tip) return;

  const tips = {
    continuous: '✅ 平均・標準偏差で要約します。正規性の確認（Shapiro-Wilk検定等）を忘れずに。t検定 or Mann-Whitney U検定が候補です。',
    binary: '✅ 割合・率で要約します。χ²検定 or Fisherの正確確率検定、ロジスティック回帰が候補です。',
    ordinal: '✅ 中央値（IQR）で要約します。Kruskal-Wallis検定 or 順序ロジスティック回帰が候補です。',
    survival: '✅ Kaplan-Meier曲線で可視化し、log-rank検定 or Cox回帰を使用します。打ち切りの定義を明確に。',
    count: '✅ 発生数・発生率で要約します。ポアソン回帰 or 負の二項回帰が候補です。過分散に注意。'
  };

  if (val && tips[val]) {
    tip.textContent = tips[val];
    tip.classList.remove('hidden');
  } else {
    tip.classList.add('hidden');
  }

  sapUpdateMethodRecommend(selectRecommendation);
}

function sapUpdateMethodRecommend(selectRecommendation = true) {
  const datatype = getRadio('sap-datatype');
  const el = document.getElementById('sap-method-recommend');
  const sel = document.getElementById('sap-primary-method');
  if (!el) return;

  const recommends = {
    continuous: { text: '📊 連続変数 → 推奨：対応なしt検定 / ANCOVA（共変量調整あり） / MMRM（反復測定）', value: 'ttest_2' },
    binary:     { text: '📊 二値変数 → 推奨：χ²検定 / Fisherの正確確率検定 / ロジスティック回帰', value: 'chisq' },
    ordinal:    { text: '📊 順序変数 → 推奨：Kruskal-Wallis検定 / 順序ロジスティック回帰', value: 'kruskal' },
    survival:   { text: '📊 生存時間 → 推奨：Kaplan-Meier + log-rank検定 / Cox比例ハザードモデル', value: 'km_logrank' },
    count:      { text: '📊 カウントデータ → 推奨：ポアソン回帰 / 負の二項回帰', value: 'poisson' }
  };

  if (datatype && recommends[datatype]) {
    const r = recommends[datatype];
    el.textContent = r.text;
    if (selectRecommendation && sel && !sel.value) sel.value = r.value;
  } else {
    el.textContent = '← Step 1 でデータ型を選択すると、ここに推奨手法が表示されます';
  }
  sapShowMethodDetail();
}

function sapShowMethodDetail() {
  const method = document.getElementById('sap-primary-method')?.value;
  const detail = document.getElementById('sap-method-detail');
  if (!detail) return;

  const details = {
    ttest_2: '対応なしt検定：2群の平均比較。Rなら t.test、EZRなら Student t-test を使用。',
    ttest_paired: '対応ありt検定：同一対象の前後比較。Rなら t.test(paired=TRUE)。',
    ancova: 'ANCOVA：ベースライン値などを調整して2群比較。Rなら lm。',
    mixed_model: '混合効果モデル（MMRM）：反復測定データに適する。Rなら nlme::lme や mmrm。',
    anova: '一元配置分散分析：3群以上の平均比較。多重比較は Tukey, Bonferroni など。',
    mw: 'Mann-Whitney U検定：非正規分布の2群比較。Rなら wilcox.test。',
    wilcoxon: 'Wilcoxon符号付き順位検定：非正規分布の前後比較。Rなら wilcox.test(paired=TRUE)。',
    chisq: 'カイ二乗検定：2×2表などの比率比較。期待度数が小さい場合はFisher検定。',
    fisher: 'Fisherの正確確率検定：小標本の比率比較。Rなら fisher.test。',
    logistic: 'ロジスティック回帰：調整済みORと95%CIを算出。Rなら glm(family=binomial)。',
    rr: 'リスク比（RR）・リスク差（RD）：臨床的解釈がしやすい効果量指標。',
    km_logrank: 'Kaplan-Meier法 + log-rank検定：生存曲線比較。Rなら survival::survfit, survdiff。',
    cox: 'Cox比例ハザードモデル：HRを推定。比例ハザード性の確認が必要。Rなら survival::coxph。',
    kruskal: 'Kruskal-Wallis検定：順序変数や非正規連続変数の3群以上比較。',
    ordinal_logistic: '順序ロジスティック回帰：順序カテゴリの回帰モデル。Rなら MASS::polr。',
    cmh: 'Cochran-Mantel-Haenszel検定：層別したカテゴリ比較。',
    poisson: 'ポアソン回帰：発生数・発生率のモデル化。offset の設定に注意。',
    negbinom: '負の二項回帰：過分散があるカウントデータに適する。Rなら MASS::glm.nb。'
  };

  if (method && details[method]) {
    detail.textContent = details[method];
    detail.classList.remove('hidden');
  } else {
    detail.classList.add('hidden');
  }
}

function appendSecondaryEndpoint(name = '', type = '') {
  const list = document.getElementById('sap-secondary-list');
  const row = document.getElementById('sap-secondary-template').content.firstElementChild.cloneNode(true);
  row.querySelector('.sap-secondary-ep').value = name;
  row.querySelector('.sap-secondary-type').value = type || '';
  list.appendChild(row);
}

function sapAddSecondary() {
  appendSecondaryEndpoint();
  renderSAPDraft('');
  saveResearchIdeaData();
}

function sapRemoveSecondary(button) {
  button.closest('.sap-endpoint-row').remove();
  renderSAPDraft('');
  saveResearchIdeaData();
}

function sapCalcAdjusted() {
  const input = document.getElementById('sap-dropout-rate');
  const rate = input.valueAsNumber;
  const el = document.getElementById('sap-adjusted-n');
  const result = calcResults.get(activeCalcTab);
  if (!result) {
    el.textContent = '─';
    return;
  }
  if (!Number.isFinite(rate) || !input.validity.valid) {
    el.textContent = '脱落率を入力範囲内で指定してください。';
    return;
  }

  const adjusted = Math.ceil(result.total / (1 - rate / 100));
  el.textContent = adjusted + '（ベース ' + result.total + ' / 脱落率 ' + rate + '%）';
}

function sapUpdateSampleSizeSummary() {
  const el = document.getElementById('sap-samplesize-summary');
  el.textContent = calcResultSummary() || 'Step 3 で使用する方法の症例数を計算してください。';
  sapCalcAdjusted();
}

function renderSAPDraft(draft) {
  window._sapDraft = draft;
  document.getElementById('sap-draft-area').classList.toggle('hidden', !draft);
  document.getElementById('sap-draft-content').textContent = draft;
}

function generateSAPDraft() {
  const primaryEp = document.getElementById('sap-primary-endpoint')?.value;
  const datatype = getRadio('sap-datatype');
  const timing = document.getElementById('sap-timing')?.value;
  const analysisSet = getRadio('sap-analysisset');
  const method = document.getElementById('sap-primary-method')?.value;
  const covariate = getRadio('sap-covariate');
  const covariates = document.getElementById('sap-covariates')?.value;
  const alpha = document.getElementById('sap-alpha')?.value || 0.05;
  const sided = document.getElementById('sap-sided')?.value || 'two';
  const software = document.getElementById('sap-software')?.value;
  const missing = getRadio('sap-missing');
  const exclusion = document.getElementById('sap-exclusion-plan')?.value;
  const dropout = document.getElementById('sap-dropout-plan')?.value;
  const dropoutRate = document.getElementById('sap-dropout-rate').value;
  const sampleSize = calcResultSummary();
  const adjusted = document.getElementById('sap-adjusted-n').textContent;
  const sensChecks = Array.from(document.querySelectorAll('.sap-sensitivity-chk:checked')).map(c => c.value);
  const sensitivityOther = document.getElementById('sap-sensitivity-other')?.value;
  const secondaryEps = Array.from(document.querySelectorAll('.sap-secondary-ep'))
    .map((el, i) => {
      const type = el.parentElement?.querySelector('.sap-secondary-type')?.value;
      return el.value ? `${i + 1}. ${el.value}（${type || '型未設定'}）` : null;
    })
    .filter(Boolean)
    .join('\n');

  const sidedLabel = sided === 'two' ? '両側検定' : '片側検定';
  const datatypeLabel = {
    continuous: '連続変数',
    binary: '二値変数',
    ordinal: '順序変数',
    survival: '時間-イベントデータ',
    count: 'カウントデータ'
  }[datatype] || datatype;

  const sensList = sensChecks.map(v => ({
    pp: 'PP解析（Per-Protocol）',
    imputation: '欠損値補完解析',
    outlier: '外れ値除外解析',
    covariate: '共変量調整の有無比較',
    subgroup: 'サブグループ解析',
    competing: '競合リスク解析'
  }[v] || v)).filter(Boolean).join('、');

  const draft = `【統計解析計画書ひな型】作成日：${new Date().toLocaleDateString('ja-JP')}

研究テーマ：${document.getElementById('theme')?.value || '未入力'}
研究種別：${window._researchType || '未判定'}

1. 主要評価項目
主要評価項目：${primaryEp || '未入力'}
データ型：${datatypeLabel || '未入力'}
測定タイミング：${timing || '未入力'}

2. 副次評価項目
${secondaryEps || '特になし'}

3. 解析対象集団
主要解析集団：${analysisSet || '未入力'}
除外・中断の扱い：${exclusion || '未入力'}

4. 主要解析方法
解析手法：${method || '未入力'}
共変量調整：${covariate || '未入力'}
調整する共変量：${covariates || 'なし'}
有意水準：${alpha}
検定方針：${sidedLabel}
使用ソフト：${software || '未入力'}

5. 感度分析
予定する感度分析：${sensList || '未設定'}
その他：${sensitivityOther || 'なし'}

6. 欠損値・中止例の扱い
欠損値の扱い：${missing || '未入力'}
中止・脱落時の方針：${dropout || '未入力'}

7. 症例数との整合
想定ドロップアウト率：${dropoutRate ? dropoutRate + '%' : '未入力'}
${sampleSize || '症例数は未計算'}
補正後の登録必要症例数：${adjusted}
症例数計算結果との整合を確認し、登録予定症例数を最終決定する。`;

  const area = document.getElementById('sap-draft-area');
  renderSAPDraft(draft);
  saveResearchIdeaData();

  area?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function copySAPDraft() {
  const content = document.getElementById('sap-draft-content');
  if (!content) return;

  const text = content.textContent;
  navigator.clipboard.writeText(text).then(() => {
    alert('統計解析計画書ひな型をコピーしました。');
  }).catch(() => {
    window.prompt('以下をコピーしてください:', text);
  });
}

function buildAIPrompt() {
  const theme = getVal('theme');
  const background = getVal('background');
  const purpose = getVal('purpose');
  const design = getVal('design');
  const disease = getVal('disease');
  const subjects = getVal('subjects');
  const setting = getVal('setting');
  const type = window._researchType;
  const intervention = getRadio('intervention');
  const invasiveness = getRadio('invasiveness');

  const outputType = getRadio('ai-output-type') || 'protocol';
  const extraInst = document.getElementById('ai-extra-instruction')?.value;
  const includeBasic = document.getElementById('ai-include-basic')?.checked;
  const includeDesign = document.getElementById('ai-include-design')?.checked;
  const includeSamplesize = document.getElementById('ai-include-samplesize')?.checked;
  const includeSAP = document.getElementById('ai-include-sap')?.checked;

  const sampleSizeSummary = includeSamplesize ? calcResultSummary() : '';

  const outputInstructions = {
    protocol: '研究計画書ひな型（全体）を作成してください。背景・目的・方法・統計解析・倫理的配慮・参考文献リストの構成でお願いします。',
    sap_only: '統計解析計画書（SAP）のみを作成してください。主要評価項目・副次評価項目・解析対象集団・解析手法・感度分析・欠損値の扱いを含む詳細な計画書にしてください。',
    summary:  '研究概要サマリー（A4 1ページ相当）を作成してください。PICO/PECO・研究デザイン・主要評価項目・統計解析の概要を簡潔にまとめてください。'
  };

  let prompt = `あなたは静岡県立静岡がんセンター臨床研究支援センターの方針に精通した臨床研究専門家AIです。
以下の研究情報をもとに、日本語で研究計画書のひな型を作成してください。

${outputInstructions[outputType] || outputInstructions['protocol']}

`;

  if (includeBasic) {
    prompt += `【基本情報】
研究テーマ：${theme || '未入力'}
研究背景・動機：${background || '未入力'}
研究目的：${purpose || '未入力'}
対象疾患・領域：${disease || '未入力'}
研究対象者：${subjects || '未入力'}
研究対象施設・部署：${setting || '未入力'}

`;
  }

  if (includeDesign) {
    prompt += `【研究デザイン・種別】
研究デザイン：${design || '未選択'}
研究種別（システム判定）：${type}
介入の有無：${intervention === 'yes' ? 'あり' : intervention === 'no' ? 'なし' : '未選択'}
侵襲の程度：${invasiveness === 'none' ? 'なし' : invasiveness === 'minor' ? '軽微' : invasiveness === 'major' ? 'あり' : '未選択'}

`;
  }

  if (includeSamplesize && sampleSizeSummary) {
    prompt += `【症例数計算結果】
${sampleSizeSummary}
`;
  }

  if (includeSAP && window._sapDraft) {
    prompt += `【統計解析計画（Step 4 入力内容）】
${window._sapDraft}
`;
  }

  if (extraInst) {
    prompt += `【追加の指示・要望】
${extraInst}

`;
  }

  prompt += `
出力はMarkdown形式で、見出し・表・箇条書きを活用して読みやすく作成してください。
倫理的配慮は静岡がんセンターの倫理審査委員会（IRB）を想定して記載してください。
`;

  return prompt;
}

async function runAI() {
  const theme = getVal('theme');
  if (!theme) {
    alert('研究テーマ（ステップ1）を入力してください。');
    return;
  }

  const btn     = document.getElementById('brushup-btn') || document.querySelector('#panel-8 .btn-warn');
  const loading = document.getElementById('ai-loading');
  const result  = document.getElementById('ai-result');
  const aibtns  = document.getElementById('ai-btns');

  if (!loading || !result || !aibtns) return;

  if (btn) btn.disabled = true;
  loading.style.display = 'flex';
  result.style.display = 'none';
  aibtns.style.display = 'none';

  const prompt = buildAIPrompt();

  try {
    const res = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, topP: 0.9, maxOutputTokens: 8192 }
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || 'APIエラー ' + res.status);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('レスポンスが空です。');

    result.innerHTML = markdownToHtml(text);
    result.style.display = 'block';
    aibtns.style.display = 'flex';
  } catch (e) {
    result.innerHTML = `<div style="color:#f87171;">エラー: ${e.message}</div>`;
    result.style.display = 'block';
  } finally {
    if (btn) btn.disabled = false;
    loading.style.display = 'none';
  }
}

function copyAiPrompt() {
  const prompt = buildAIPrompt();
  navigator.clipboard.writeText(prompt).then(() => {
    alert('プロンプトをクリップボードにコピーしました。\nChatGPT・Claude等に貼り付けてご利用ください。');
  }).catch(() => {
    window.prompt('以下のプロンプトをコピーしてください:', prompt);
  });
}
