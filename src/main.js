import { Notice, Plugin } from 'obsidian';
import { CalloutIconsModal } from './CalloutIconsModal.js';
import { CalloutIconsSettingTab } from './CalloutIconsSettingTab.js';
import { CalloutStore } from './CalloutStore.js';

export default class CalloutXPlugin extends Plugin {
    async onload() {
        this.store = new CalloutStore(this.app, this.manifest.dir);
        this.addSettingTab(new CalloutIconsSettingTab(this.app, this, this.store));
        this.addCommand({
            id: 'show-callout-icons',
            name: 'Show callout icons',
            callback: async () => {
                await this.store.refresh();
                new CalloutIconsModal(this.app, this.store.callouts).open();
            }
        });

        try {
            await this.store.load();
        } catch (error) {
            console.error('CalloutX: could not load callouts', error);
            new Notice('CalloutX could not read your callouts.');
        }
    }
}
