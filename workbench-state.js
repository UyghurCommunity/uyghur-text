import { normalizeUyghur } from './src/index.js';

/** Browser workbench state, separate from its DOM. No user text changes without a caller action. */
export function createWorkbenchState(initialText = '') {
  if (typeof initialText !== 'string') throw new TypeError('initialText must be a string');
  let current = initialText;
  let original = initialText;
  const history = [];
  const snapshot = () => ({ text: current, original, canUndo: history.length > 0, canRestore: current !== original, historyDepth: history.length });
  return {
    snapshot,
    /** Manual editing or loading a sample starts a fresh baseline. */
    replace(text) {
      if (typeof text !== 'string') throw new TypeError('text must be a string');
      current = text; original = text; history.length = 0;
      return snapshot();
    },
    preview(options) { return normalizeUyghur(current, options); },
    apply(options) {
      const preview = normalizeUyghur(current, options);
      if (preview.changed) { history.push(current); current = preview.text; }
      return { preview, state: snapshot() };
    },
    undo() {
      if (history.length) current = history.pop();
      return snapshot();
    },
    restoreOriginal() {
      current = original; history.length = 0;
      return snapshot();
    },
  };
}
