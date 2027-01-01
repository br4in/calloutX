import { Modal, Notice } from 'obsidian';
import { createIcon, createSearch, filterCallouts } from './calloutList.js';

export class CalloutIconsModal extends Modal {
    constructor(app, callouts) {
        super(app);
        this.callouts = callouts;
    }

    onOpen() {
        this.setTitle('Custom callouts');
        this.searchEl = createSearch(this.contentEl, () => this.displayCallouts());
        this.gridEl = this.contentEl.createDiv({ cls: 'calloutx-grid' });
        this.displayCallouts();
    }

    displayCallouts() {
        this.gridEl.empty();
        for (const callout of filterCallouts(this.callouts, this.searchEl.value)) {
            const buttonEl = this.gridEl.createEl('button', { cls: 'calloutx-grid-item' });
            createIcon(buttonEl, callout);
            buttonEl.createSpan({ text: callout.name });
            buttonEl.addEventListener('click', () => this.copyTemplate(callout.name));
        }
    }

    async copyTemplate(name) {
        await navigator.clipboard.writeText(`> [!${name}] Title\n> Contents`);
        new Notice('Template copied to clipboard.');
        this.close();
    }

    onClose() {
        this.contentEl.empty();
    }
}
