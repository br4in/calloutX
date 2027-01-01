import { setIcon } from 'obsidian';

export function filterCallouts(callouts, query) {
    const term = query.trim().toLowerCase();
    return callouts.filter(({ name, icon }) =>
        name.toLowerCase().includes(term) || icon.toLowerCase().includes(term));
}

export function createSearch(containerEl, onInput) {
    const inputEl = containerEl.createEl('input', {
        type: 'search',
        placeholder: 'Search callouts...',
        cls: 'calloutx-search'
    });
    inputEl.addEventListener('input', onInput);
    return inputEl;
}

export function createIcon(containerEl, { color, icon }) {
    const iconEl = containerEl.createDiv({ cls: 'calloutx-icon' });
    iconEl.setCssProps({ '--calloutx-color': color });
    setIcon(iconEl, icon);
    return iconEl;
}
