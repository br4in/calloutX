import { PluginSettingTab, Setting } from 'obsidian';
import { CalloutFormModal } from './CalloutFormModal.js';
import { createIcon, createSearch, filterCallouts } from './calloutList.js';

export class CalloutIconsSettingTab extends PluginSettingTab {
    constructor(app, plugin, store) {
        super(app, plugin);
        this.store = store;
    }

    async display() {
        await this.store.refresh();
        const { containerEl } = this;
        containerEl.empty();

        if (this.store.isSnippetDisabled()) {
            new Setting(containerEl)
                .setName('Your callouts are turned off')
                .setDesc('The custom-callouts CSS snippet is disabled, so notes don\'t show these styles.')
                .addButton(button => button
                    .setButtonText('Turn on')
                    .setCta()
                    .onClick(async () => {
                        await this.store.enableSnippet();
                        this.display();
                    }));
        }

        new Setting(containerEl)
            .setName('Add new callout')
            .setDesc('Choose a name, a color and an icon.')
            .addButton(button => button
                .setButtonText('Add callout')
                .onClick(() => this.openForm()));

        this.searchEl = createSearch(containerEl, () => this.displayCallouts());
        this.listEl = containerEl.createDiv();
        this.displayCallouts();
    }

    displayCallouts() {
        this.listEl.empty();
        for (const callout of filterCallouts(this.store.callouts, this.searchEl.value)) {
            const itemEl = this.listEl.createDiv({ cls: 'calloutx-item' });
            createIcon(itemEl, callout);
            itemEl.createSpan({ text: `${callout.name} (${callout.icon})` });
            itemEl.createEl('button', { text: 'Edit' })
                .addEventListener('click', () => this.openForm(callout));
            itemEl.createEl('button', { text: 'Delete' })
                .addEventListener('click', async () => {
                    await this.store.remove(callout.name);
                    this.displayCallouts();
                });
        }
    }

    openForm(callout) {
        new CalloutFormModal(this.app, this.store, callout, () => this.displayCallouts()).open();
    }
}
