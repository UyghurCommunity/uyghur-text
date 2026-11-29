export const byId = (id) => document.getElementById(id);

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function bindTabs(tablist, onChange = () => {}) {
  const tabs = Array.from(tablist.querySelectorAll('[role=tab]'));
  function activate(tab, { focus = false, fromTab = false } = {}) {
    for (const item of tabs) {
      const selected = tab === item;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      byId(item.getAttribute('aria-controls')).hidden = !selected;
    }
    if (focus) tab.focus();
    onChange(tab.getAttribute('aria-controls'), fromTab);
  }
  for (const tab of tabs) tab.addEventListener('click', () => activate(tab, { fromTab: true }));
  tablist.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const rtl = getComputedStyle(tablist).direction === 'rtl';
    let next;
    if (event.key === 'ArrowLeft') next = (index + (rtl ? 1 : tabs.length - 1)) % tabs.length;
    if (event.key === 'ArrowRight') next = (index + (rtl ? tabs.length - 1 : 1)) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      activate(tabs[next], { focus: true, fromTab: true });
    }
  });
  return (id) => {
    const tab = tabs.find((item) => item.getAttribute('aria-controls') === id);
    if (tab) activate(tab);
    return Boolean(tab);
  };
}
