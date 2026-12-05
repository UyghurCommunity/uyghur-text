import {
  UYGHUR_ALPHABET, analyzeCharacters, analyzeScripts, validateUyghur, getTextDiagnostics,
  segmentGraphemes, tokenizeWords, tokenizeSentences, analyzeText, visibleText, previewTransliteration,
} from './src/index.js';
import { byId, bindTabs, element } from './workbench-dom.js';

const VIEW_LIMIT = 240;
const NUMBER_FORMAT = new Intl.NumberFormat('en');
const PERCENT_FORMAT = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 });
const SCRIPT_LABELS = {
  arabic: 'Arabic', latin: 'Latin', cyrillic: 'Cyrillic', other: 'Other scripts',
  number: 'Numbers', punctuation: 'Punctuation', neutral: 'Neutral', mixed: 'Mixed scripts',
};
const ALPHABET_LABELS = { vowel: 'Vowel', consonant: 'Consonant', hamza: 'Hamza carrier' };

function table(caption, headers, rows, total = rows.length) {
  const wrapper = element('div', undefined, 'analysis-table');
  wrapper.tabIndex = 0;
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', caption);
  const node = element('table');
  const headRow = node.createTHead().insertRow();
  for (const header of headers) {
    const th = element('th', header);
    th.scope = 'col';
    headRow.append(th);
  }
  const body = node.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().append(value);
  }
  if (!rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = headers.length;
    cell.textContent = 'No results.';
  }
  wrapper.append(node);
  if (total <= rows.length) return wrapper;
  const group = element('div');
  group.append(wrapper, element('p', `Showing ${rows.length} of ${NUMBER_FORMAT.format(total)} rows. JSON includes all rows.`, 'analysis-limit'));
  return group;
}

function metrics(pairs) {
  const list = element('dl', undefined, 'analysis-metrics');
  for (const [label, value] of pairs) {
    const group = element('div');
    group.append(element('dt', label), element('dd', typeof value === 'number' ? NUMBER_FORMAT.format(value) : value));
    list.append(group);
  }
  return list;
}

function displayText(text, showSpaces = false) {
  // Bound presentation of an individual token while preserving full source offsets and JSON.
  const snippet = text.length > 240 ? text.slice(0, /[\uD800-\uDBFF]/u.test(text[239]) ? 239 : 240) + '…' : text;
  const shown = element('bdi', visibleText(snippet, { showSpaces }), 'analysis-text');
  shown.dir = 'auto';
  return shown;
}

function sourceRange(index, end, selectRange) {
  const range = `${index}–${end}`;
  const button = element('button', range, 'range-button mono');
  button.type = 'button';
  button.setAttribute('aria-label', `Select UTF-16 range ${range}`);
  button.addEventListener('click', () => selectRange(index, end));
  return button;
}

function uyghurGlyph(text) {
  const glyph = displayText(text);
  glyph.lang = 'ug';
  return glyph;
}

function renderAlphabet(text) {
  const characters = analyzeCharacters(text);
  const frequency = new Map(characters.frequency.map(({ character, count }) => [character, count]));
  const alphabet = Object.values(UYGHUR_ALPHABET).map((entry) => ({ ...entry, count: frequency.get(entry.character) ?? 0 }));
  const filter = byId('alphabet-filter').value;
  const rows = alphabet.filter(({ kind }) => filter === 'all' || kind === filter).map(({ character, kind, standalone, count }) => [
    uyghurGlyph(character), 'U+' + character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'),
    ALPHABET_LABELS[kind], uyghurGlyph(standalone), String(count),
  ]);
  const { vowels, consonants, hamzaCarriers, otherArabicLetters } = characters.counts;
  byId('alphabet-result').replaceChildren(
    metrics([['Vowel code points', vowels], ['Consonants', consonants], ['Hamza carriers', hamzaCarriers], ['Other Arabic-script letters', otherArabicLetters]]),
    table('Uyghur alphabet characters', ['Character', 'Unicode', 'Role', 'Standalone form', 'In input'], rows),
  );
  return { alphabet, characters };
}

function renderScripts(text) {
  const analysis = analyzeScripts(text);
  const rows = Object.entries(analysis.counts).map(([category, count]) => {
    const fraction = analysis.distribution[category];
    const meter = element('meter');
    meter.max = 1;
    meter.value = fraction;
    meter.setAttribute('aria-label', SCRIPT_LABELS[category] + ' share of code points');
    const share = element('span', undefined, 'script-share');
    share.append(meter, element('span', PERCENT_FORMAT.format(fraction)));
    return [SCRIPT_LABELS[category], NUMBER_FORMAT.format(count), share];
  });
  byId('scripts-result').replaceChildren(
    metrics([['Detected script', SCRIPT_LABELS[analysis.script]], ['Code points', analysis.total]]),
    table('Unicode script distribution', ['Category', 'Count', 'Share'], rows),
  );
  return analysis;
}

function renderValidator(text, selectRange) {
  const script = byId('validation-scripts').value;
  const options = { normalization: byId('validation-normalization').value };
  if (script === 'arabic') options.expectedScripts = ['arabic'];
  if (script === 'all') options.expectedScripts = ['arabic', 'latin', 'cyrillic', 'other'];
  const diagnostics = byId('validation-alphabet').checked ? validateUyghur(text, options) : getTextDiagnostics(text, options);
  const rows = diagnostics.slice(0, VIEW_LIMIT).map(({ code, severity, message, index, end, suggestedAction }) => {
    const badge = element('span', severity, `severity severity-${severity}`);
    const detail = element('span', message);
    detail.append(element('small', suggestedAction));
    return [badge, element('code', code), detail, sourceRange(index, end, selectRange)];
  });
  const summary = diagnostics.length ? `${NUMBER_FORMAT.format(diagnostics.length)} diagnostics.` : 'No diagnostics for the selected checks.';
  byId('validator-result').replaceChildren(element('p', summary), ...(rows.length
    ? [table('Text diagnostics', ['Severity', 'Code', 'Diagnostic', 'UTF-16'], rows, diagnostics.length)] : []));
  return diagnostics;
}

function renderTokenizer(text, selectRange) {
  const granularity = byId('token-kind').value;
  let result;
  if (granularity === 'word') result = tokenizeWords(text);
  else if (granularity === 'sentence') result = tokenizeSentences(text);
  else {
    const { mode, segments } = segmentGraphemes(text);
    result = { mode, tokens: segments };
  }
  const includesKind = granularity === 'word';
  const rows = result.tokens.slice(0, VIEW_LIMIT).map(({ segment, kind, index, end }) => [
    displayText(segment, kind === 'whitespace'),
    ...(includesKind ? [kind] : []),
    sourceRange(index, end, selectRange),
  ]);
  const mode = ['intl', 'grapheme'].includes(result.mode) ? 'Intl.Segmenter'
    : result.mode === 'code-point-fallback' ? 'Code-point fallback' : 'Rule-based fallback';
  byId('tokenizer-result').replaceChildren(
    metrics([[result.mode === 'code-point-fallback' ? 'Code points' : 'Segments', result.tokens.length], ['Segmentation', mode]]),
    table('Text segments', ['Segment', ...(includesKind ? ['Kind'] : []), 'UTF-16'], rows, result.tokens.length),
  );
  return { granularity, ...result };
}

function renderStatistics(text) {
  const result = analyzeText(text);
  const frequency = (items, key, label) => table(label, [label, 'Count'], items.slice(0, 50).map((item) => [
    displayText(item[key], true),
    NUMBER_FORMAT.format(item.count),
  ]), items.length);
  const tables = element('div', undefined, 'frequency-tables');
  tables.append(frequency(result.wordFrequency, 'word', 'Word'), frequency(result.characterFrequency, 'character', 'Code point'));
  byId('statistics-result').replaceChildren(metrics([
    ['Code points', result.codePointCount], ['UTF-16 units', result.utf16Count], ['Graphemes', result.graphemeCount ?? 'Unavailable'],
    ['Words', result.wordCount], ['Sentences', result.sentenceCount], ['Unique words', result.uniqueWordCount],
  ]), tables);
  return result;
}

function renderTransliteration(text, selectRange) {
  const from = byId('transliteration-from').value;
  const target = byId('transliteration-to');
  for (const option of target.options) {
    option.disabled = option.value === from || (from !== 'arabic' && option.value !== 'arabic');
  }
  if (target.selectedIndex === -1 || target.options[target.selectedIndex].disabled) {
    target.value = from === 'arabic' ? 'latin' : 'arabic';
  }
  const to = target.value;
  const profile = from === 'cyrillic' || to === 'cyrillic' ? 'uey-usy-v1' : 'uey-uly-v1';
  const result = previewTransliteration(text, { from, to, profile });
  const output = byId('transliteration-output');
  output.dir = to === 'arabic' ? 'rtl' : 'ltr';
  output.lang = { arabic: 'ug-Arab', latin: 'ug-Latn', cyrillic: 'ug-Cyrl' }[to];
  output.value = result.text;
  const { issues } = result;
  byId('transliteration-summary').textContent = issues.length
    ? `${NUMBER_FORMAT.format(issues.length)} ${issues.length === 1 ? 'issue' : 'issues'}. Original spans retained.`
    : 'No transliteration issues.';
  const rows = issues.slice(0, VIEW_LIMIT).map(({ code, index, end, source, candidates }) => {
    const readings = element('span');
    for (const [position, candidate] of (candidates ?? []).entries()) {
      if (position) readings.append(' / ');
      readings.append(candidate ? displayText(candidate) : '(omit)');
    }
    return [element('code', code), displayText(source), readings, sourceRange(index, end, selectRange)];
  });
  byId('transliteration-issues').replaceChildren(...(rows.length
    ? [table('Transliteration issues', ['Code', 'Source', 'Candidates', 'UTF-16'], rows, issues.length)] : []));
  return { from, to, profile, ...result };
}

const TOOLS = {
  alphabet: renderAlphabet, scripts: renderScripts, validator: renderValidator,
  tokenizer: renderTokenizer, statistics: renderStatistics, transliterate: renderTransliteration,
};

export function mountAnalysisTools({ getText, selectRange, download }) {
  let tool = 'alphabet';
  let result;
  let copyRequest = 0;
  const status = byId('analysis-status');
  const fallback = byId('analysis-fallback');
  const field = byId('analysis-json');

  function render() {
    copyRequest++;
    result = TOOLS[tool](getText(), selectRange);
    fallback.hidden = true;
    field.value = '';
    status.textContent = '';
  }
  const navigation = byId('tool-nav');
  function markLocation(id) {
    for (const link of navigation.querySelectorAll('a')) {
      if (link.hash.slice(1) === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  const selectTool = bindTabs(byId('analysis-tabs'), (id, fromTab) => {
    if (fromTab) {
      history.replaceState(history.state, '', `#${id}`);
      markLocation(id);
    }
    if (tool === id) return;
    tool = id;
    render();
  });
  const selectFromHash = () => {
    const id = location.hash.slice(1);
    markLocation(id);
    if (Object.hasOwn(TOOLS, id)) {
      if (id !== tool) selectTool(id);
      byId(id).scrollIntoView();
    }
  };
  window.addEventListener('hashchange', selectFromHash);
  navigation.addEventListener('click', (event) => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('a');
    if (link) selectTool(link.hash.slice(1));
  });
  for (const control of byId('analysis-tools').querySelectorAll('select, input')) {
    control.addEventListener('change', render);
  }
  const json = () => JSON.stringify({ tool, result }, null, 2);
  byId('copy-analysis').addEventListener('click', async () => {
    const request = ++copyRequest;
    const focused = document.activeElement;
    const text = json();
    try {
      await navigator.clipboard.writeText(text);
      if (request === copyRequest) status.textContent = 'Results copied.';
    } catch {
      if (request !== copyRequest) return;
      fallback.hidden = false;
      field.value = text;
      if (document.activeElement === focused) {
        field.focus();
        field.select();
        status.textContent = 'Results selected for manual copying.';
      } else {
        status.textContent = 'Clipboard unavailable. Select the JSON to copy it manually.';
      }
    }
  });
  byId('download-analysis').addEventListener('click', () => {
    const filename = `uyghur-text-${tool}.json`;
    download(json(), filename, 'application/json;charset=utf-8');
    status.textContent = `Download requested for ${filename}.`;
  });
  selectFromHash();
  return render;
}
