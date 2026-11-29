import { inspectUnicode, visibleText, createRTLFixture, createTextReport, createSearchKey } from './src/index.js';
import { createWorkbenchState } from './workbench-state.js';

import { byId as $, bindTabs, element } from './workbench-dom.js';
import { mountAnalysisTools } from './analysis-tools.js';

const source = $('source-text');
const state = createWorkbenchState(source.value);
const samples = Object.freeze({
  mixed: 'سالام، دۇنيا!\nئۇيغۇر\u200bچە تېكىست · Uyghur Text\n\u200fhttps://example.com/ug?q=123 · 2026 / 123.45',
  uyghur: 'سالام، دۇنيا! بۇ ئۇيغۇرچە تېكىست.\nبۈگۈن ھاۋا قانداق؟',
  scripts: 'ئۇيغۇرچە · Uyghur · ئۇيغۇرчә\nئۇيغۇر، 123 · ١٢٣',
  invisible: 'ئا\u200cنا · س\u200dالام · ئۇيغۇر\u200bچە\n\u2067RTL: سالام\u2069 / \u2066Latin: Hello\u2069\nNBSP:\u00a0بوشلۇق · BOM:\ufeffبەلگە · soft:\u00adbreak',
  normalization: 'Canonical: e\u0301 / é\nھەمزە: ئ · ا\u0654\nCompatibility: \ufefb · ＡＢＣ · ①\nبۇ ئىملا تۈزىتىش ياكى تەرجىمە قورالى ئەمەس.',
  emoji: 'سالام 👋🏽\nFamily: 👨‍👩‍👧‍👦 · Flag: 🇺🇳\nAccent: e\u0301 · Keycap: 1️⃣\nبىر گرافېما ≠ بىر كود نۇقتىسى',
  empty: '',
});
let direction = 'rtl';
let keyboard = null;
let keyboardLoading = false;
let copyRequest = 0;
let exported = { text: '', filename: '', mime: '' };
const objectURLs = new Set();
const VIEW_LIMIT = 240;
const PREVIEW_LIMIT = 5000;

function announce(message) { $('page-status').textContent = message; }
function excerpt(text, limit = PREVIEW_LIMIT) {
  if (text.length <= limit) return text;
  let offset = 0;
  let points = 0;
  for (const character of text) {
    if (points === limit) return text.slice(0, offset) + '\n[…] ئالدىن كۆرۈنۈش قىسقارتىلدى';
    offset += character.length;
    points++;
  }
  return text;
}
function cleanupOptions() {
  const options = { normalization: $('normalization').value, lineEndings: $('line-endings').value };
  document.querySelectorAll('[data-cleanup]').forEach((input) => { options[input.dataset.cleanup] = input.checked; });
  return options;
}
function normalizationOptions() {
  return {
    ...cleanupOptions(), whitespace: $('cleanup-whitespace').value, punctuation: $('cleanup-punctuation').value,
  };
}

function renderRows(inspection) {
  const fragment = document.createDocumentFragment();
  for (const row of inspection.rows) {
    const tr = element('tr');
    const glyphCell = element('td');
    const glyph = element('bdi', row.combiningMark && !row.invisible ? '◌' + row.display : row.display,
      'glyph' + (row.invisible || row.unpairedSurrogate ? ' is-invisible' : ''));
    glyph.setAttribute('dir', row.label ? 'ltr' : 'auto');
    glyphCell.append(glyph);
    const code = element('td');
    code.append(element('bdi', row.codePoint, 'offset'));
    const offsets = element('td');
    const range = element('bdi', `${row.offset}–${row.end}`, 'offset');
    range.title = 'UTF-16 start–end (end exclusive)';
    offsets.append(range);
    const category = element('td');
    category.append(element('bdi', row.category, 'category'));
    tr.append(glyphCell, code, offsets, category);
    fragment.append(tr);
  }
  if (!inspection.rows.length) {
    const tr = element('tr');
    const cell = element('td', 'تېكىست كىرگۈزۈپ تەكشۈرۈشنى باشلاڭ.'); cell.colSpan = 4; tr.append(cell); fragment.append(tr);
  }
  $('characters-body').replaceChildren(fragment);
}
function renderGraphemes(inspection) {
  const fragment = document.createDocumentFragment();
  for (const part of inspection.graphemes) {
    const node = element('div', undefined, 'grapheme');
    const text = element('span', visibleText(part.segment));
    text.dir = 'auto';
    const codes = Array.from(part.segment, (char) => 'U+' + char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
    node.append(text, element('small', codes), element('small', `${part.index}–${part.end}`));
    fragment.append(node);
  }
  if (!inspection.graphemes.length) fragment.append(element('p', 'ھازىرچە تېكىست يوق.', 'field-help'));
  $('grapheme-grid').replaceChildren(fragment);
}
function renderInspection(text, inspection = inspectUnicode(text, { limit: VIEW_LIMIT })) {
  const { counts } = inspection;
  $('codepoint-count').textContent = counts.codePoints.toLocaleString('en');
  $('grapheme-count').textContent = counts.graphemes === null ? 'N/A' : counts.graphemes.toLocaleString('en');
  $('utf16-count').textContent = counts.utf16Units.toLocaleString('en');
  $('control-pill').textContent = `${counts.directionalControls} bidi`;
  $('control-pill').classList.toggle('has-controls', counts.directionalControls > 0);
  renderRows(inspection); renderGraphemes(inspection);
  $('visible-preview').textContent = visibleText(excerpt(text));
  $('invisible-summary').replaceChildren(
    element('span', `${counts.directionalControls} يۆنىلىش بەلگىسى`),
    element('span', `${counts.joiningControls} ئۇلاش بەلگىسى`),
    element('span', `${counts.invisible} كۆرۈنمەس / بوشلۇق`),
    element('span', `${counts.combiningMarks} بىرلەشمە بەلگە`),
  );
  $('inspection-note').textContent = [
    inspection.truncated ? `جەدۋەلدە دەسلەپكى ${VIEW_LIMIT} كود نۇقتىسى كۆرسىتىلدى؛ ساناق تولۇق تېكىست ئۈچۈن.` : 'ئورۇن — UTF-16 باشلىنىش ۋە ئاخىرلىشىش ئارىلىقى (ئاخىر كىرگۈزۈلمەيدۇ).',
    inspection.segmentation === 'code-point-fallback' ? 'Intl.Segmenter يوق: گرافېما سانى نامەلۇم، كارتا كود نۇقتىسى بويىچە.' : 'گرافېما: Intl.Segmenter. بەلگە تۈرى bidi دەرىجىسى ئەمەس.',
    counts.unpairedSurrogates ? 'جۈپسىز surrogate بايقالدى؛ JSON ئەسلى قىممەتنى ساقلايدۇ.' : '',
  ].filter(Boolean).join(' ');
}
function renderDiffLine(target, prefix, changed, suffix, tag) {
  const fragment = document.createDocumentFragment();
  fragment.append(document.createTextNode(visibleText(excerpt(prefix, 1500))));
  if (changed) fragment.append(element(tag, visibleText(excerpt(changed, 2500))));
  fragment.append(document.createTextNode(visibleText(excerpt(suffix, 1500))));
  target.replaceChildren(fragment);
}
const operationLabels = {
  removeDirectionalControls: 'يۆنىلىش بەلگىسى', removeZeroWidthSpace: 'ZWSP', removeByteOrderMark: 'BOM',
  removeSoftHyphen: 'يۇمشاق سىزىقچە', removeJoiningControls: 'ئۇلاش بەلگىسى', trim: 'چەت بوشلۇق', lineEndings: 'قۇر ئاخىرى', NFC: 'NFC', NFKC: 'NFKC', whitespace: 'Horizontal spaces', punctuation: 'Punctuation',
};
function renderCleanup() {
  const preview = state.preview(normalizationOptions());
  const diff = preview.diff;
  renderDiffLine($('diff-before'), diff.prefix, diff.removed, diff.suffix, 'del');
  renderDiffLine($('diff-after'), diff.prefix, diff.added, diff.suffix, 'ins');
  if (!preview.original) {
    $('diff-before').textContent = 'قۇرۇق تېكىست'; $('diff-after').textContent = 'قۇرۇق تېكىست';
  }
  $('cleanup-state').textContent = preview.changed ? 'ئۆزگىرىش تەييار' : 'ئۆزگەرتىش يوق';
  $('cleanup-state').classList.toggle('is-changed', preview.changed);
  $('change-summary').textContent = preview.changed
    ? preview.changes.map((change) => `${operationLabels[change.operation]}${change.count === null ? '' : ': ' + change.count}`).join(' · ')
    : 'تاللانغان مەشغۇلات تېكىستنى ئۆزگەرتمەيدۇ.';
  $('apply-cleanup').disabled = !preview.changed;
  const snapshot = state.snapshot();
  $('undo-cleanup').disabled = !snapshot.canUndo;
  $('restore-original').disabled = !snapshot.canRestore;
  $('normalization-help').classList.toggle('option-caution', $('normalization').value === 'NFKC');
  return preview;
}
function renderPreview(text) {
  source.dir = direction;
  $('text-preview').dir = direction;
  $('mixed-text-preview').dir = direction;
  $('text-preview').textContent = excerpt(text);
  $('mixed-text-preview').textContent = excerpt(text, 1800);
  $('preview-direction').textContent = `dir="${direction}"`;
}
function renderExport(preview) {
  const text = state.snapshot().text;
  const format = $('export-format').value;
  const includeFontFace = $('export-font').checked;
  let inspection;
  let warning;
  if (format === 'json') {
    const report = createTextReport(text, { direction, cleanup: cleanupOptions(), limit: VIEW_LIMIT });
    inspection = report.inspection;
    const options = normalizationOptions();
    if (options.whitespace !== 'preserve' || options.punctuation !== 'preserve') {
      report.normalizationPreview = preview ?? state.preview(options);
    }
    exported = { text: JSON.stringify(report, null, 2), filename: 'uyghur-text-report.json', mime: 'application/json;charset=utf-8' };
    warning = 'دوكلات ئەسلى تېكىستنى ئۆز ئىچىگە ئالىدۇ. ئورتاقلىشىشتىن بۇرۇن مەزمۇننى ئۆزىڭىز تەكشۈرۈڭ.';
  } else {
    const fixture = createRTLFixture(format === 'css' ? '' : text, { direction, includeFontFace });
    exported = format === 'css'
      ? { text: fixture.css, filename: 'uyghur-text-fixture.css', mime: 'text/css;charset=utf-8' }
      : { text: fixture.document, filename: 'uyghur-text-fixture.html', mime: 'text/html;charset=utf-8' };
    warning = format === 'html'
      ? 'تولۇق HTML بېتىنى چۈشۈرۈپ توركۆرگۈچتە ئاچالايسىز. خەت ئۇلىنىشى قوشۇلمىدى.'
      : 'خەت ئۇلىنىشى قوشۇلمىدى.';
    if (includeFontFace) warning = 'خەت نۇسخىسى تاشقى مۇلازىمەتتىن يۈكلىنىدۇ؛ تېكىست يوللانمايدۇ.';
    if (fixture.warnings.length) warning = 'NUL ياكى جۈپسىز surrogate HTML دا U+FFFD غا ئايلىنىدۇ. ئەسلى قىممەت ئۈچۈن JSON نى ئىشلىتىڭ.';
  }
  $('export-content').value = exported.text;
  $('export-file-label').textContent = exported.filename;
  $('export-font').disabled = format === 'json';
  $('export-warning').textContent = warning;
  return inspection;
}
function render() {
  const text = state.snapshot().text;
  const preview = renderCleanup();
  renderInspection(text, renderExport(preview));
  renderPreview(text);
  $('search-key-text').value = createSearchKey(text);
  renderAnalysis();
}
function commitSource(snapshot, message) {
  source.value = snapshot.text;
  render(); announce(message);
}

source.addEventListener('input', () => { state.replace(source.value); render(); });
$('load-sample').addEventListener('click', () => {
  commitSource(state.replace(samples[$('sample-select').value]), 'سىناق تېكىستى يۈكلەندى. يېڭى ئەسلى نۇسخا ساقلىنىۋاتىدۇ.');
  source.focus({ preventScroll: true });
});
document.querySelectorAll('input[name=direction]').forEach((radio) => radio.addEventListener('change', () => {
  if (!radio.checked) return;
  direction = radio.value;
  renderPreview(state.snapshot().text); renderExport();
  announce(`يۆنىلىش ${direction.toUpperCase()} قىلىندى. تېكىست ئۆزگەرمىدى.`);
}));
$('cleanup-options').addEventListener('submit', (event) => event.preventDefault());
$('cleanup-options').addEventListener('change', () => {
  const preview = renderCleanup();
  if ($('export-format').value === 'json') renderExport(preview);
});
$('apply-cleanup').addEventListener('click', () => {
  const { preview, state: snapshot } = state.apply(normalizationOptions());
  commitSource(snapshot, preview.changed ? 'ئالدىن كۆرۈلگەن ئۆزگىرىش قوللىنىلدى. قايتۇرۇش ياكى ئەسلىگە قايتۇرۇش مۇمكىن.' : 'ئۆزگىرىش يوق.');
});
$('undo-cleanup').addEventListener('click', () => commitSource(state.undo(), 'ئەڭ ئاخىرقى تازىلاش قايتۇرۇلدى.'));
$('restore-original').addEventListener('click', () => commitSource(state.restoreOriginal(), 'ئەسلى تېكىست ئەسلىگە كەلتۈرۈلدى.'));

bindTabs($('inspection-tabs'));

$('keyboard-toggle').addEventListener('click', async () => {
  if (keyboardLoading) return;
  const panel = $('keyboard-panel');
  if (!keyboard) {
    keyboardLoading = true;
    try {
      const { createKeyboard } = await import('./vendor/keyboard/index.js');
      keyboard = createKeyboard(source, { container: $('keyboard-mount'), direction: 'preserve', physical: false });
    } catch {
      announce('كۇنۇپكا تاختىسى يۈكلەنمىدى. ئادەتتىكى كىرگۈزۈشنى داۋاملاشتۇرالايسىز.');
      return;
    } finally { keyboardLoading = false; }
  }
  panel.hidden = !panel.hidden;
  $('keyboard-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  keyboard.setPhysicalMapping(!panel.hidden && $('physical-mapping').checked);
});
$('physical-mapping').addEventListener('change', () => {
  keyboard?.setPhysicalMapping($('physical-mapping').checked && !$('keyboard-panel').hidden);
});

async function copyText(text, fallbackTarget) {
  const request = ++copyRequest;
  const focused = document.activeElement;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);
    if (request === copyRequest && fallbackTarget.value === text) announce('كۆچۈرۈلدى.');
  } catch {
    if (request !== copyRequest || fallbackTarget.value !== text || document.activeElement !== focused) return;
    fallbackTarget.focus(); fallbackTarget.select();
    announce('ئاپتوماتىك كۆچۈرۈش مۇمكىن بولمىدى. تاللانغان تېكىستنى Ctrl+C ياكى Command+C بىلەن كۆچۈرۈڭ.');
  }
}
$('copy-search-key').addEventListener('click', () => copyText($('search-key-text').value, $('search-key-text')));
$('copy-input').addEventListener('click', () => copyText(state.snapshot().text, source));
$('copy-export').addEventListener('click', () => copyText(exported.text, $('export-content')));
$('export-format').addEventListener('change', () => renderExport());
$('export-font').addEventListener('change', () => renderExport());
function download(text, filename, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  objectURLs.add(url);
  const link = element('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Give browsers time to start the download before releasing the object URL.
  setTimeout(() => { URL.revokeObjectURL(url); objectURLs.delete(url); }, 1000);
}

$('download-export').addEventListener('click', () => {
  download(exported.text, exported.filename, exported.mime);
  announce(`${exported.filename} چۈشۈرۈشكە تەييارلاندى.`);
});
window.addEventListener('pagehide', (event) => {
  for (const url of objectURLs) URL.revokeObjectURL(url);
  objectURLs.clear();
  if (!event.persisted) keyboard?.destroy();
});
const renderAnalysis = mountAnalysisTools({
  getText: () => state.snapshot().text,
  selectRange(index, end) {
    source.focus();
    source.setSelectionRange(index, end);
  },
  download,
});
render();
