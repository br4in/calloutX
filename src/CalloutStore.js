import { Notice, normalizePath } from 'obsidian';
import defaultCallouts from '../custom-callouts.css';
import { addCallout, parseCallouts, removeCallout, updateCallout, upgradeCallouts } from './css.js';

const SNIPPET = 'custom-callouts';

export class CalloutStore {
    constructor(app, pluginDir) {
        this.app = app;
        this.adapter = app.vault.adapter;
        this.folder = normalizePath(`${app.vault.configDir}/snippets`);
        this.path = `${this.folder}/${SNIPPET}.css`;
        this.backupPath = normalizePath(`${pluginDir}/${SNIPPET}.backup.css`);
        this.callouts = [];
    }

    async load() {
        if (!await this.adapter.exists(this.path)) {
            await this.createFile(defaultCallouts);
            await this.enableSnippet();
            new Notice('CalloutX added a set of callouts to your CSS snippets.');
        }
        const css = await this.adapter.read(this.path);
        const upgraded = upgradeCallouts(css);
        if (upgraded !== css) {
            if (!await this.adapter.exists(this.backupPath)) {
                await this.adapter.write(this.backupPath, css);
            }
            await this.adapter.write(this.path, upgraded);
            new Notice('CalloutX updated your callouts for this version of Obsidian.');
        }
        this.callouts = parseCallouts(upgraded);
    }

    /** Picks up changes made to the file outside the plugin. */
    async refresh() {
        const exists = await this.adapter.exists(this.path);
        this.callouts = exists ? parseCallouts(await this.adapter.read(this.path)) : [];
    }

    has(name) {
        return this.callouts.some(callout => callout.name === name);
    }

    add(callout) {
        return this.edit(css => addCallout(css, callout));
    }

    update(oldName, callout) {
        return this.edit(css => updateCallout(css, oldName, callout));
    }

    remove(name) {
        return this.edit(css => removeCallout(css, name));
    }

    /** Returns false, after telling the user, if the file could not be saved. */
    async edit(change) {
        try {
            if (!await this.adapter.exists(this.path)) {
                await this.createFile('');
                await this.enableSnippet();
            }
            this.callouts = parseCallouts(await this.adapter.process(this.path, change));
            return true;
        } catch (error) {
            console.error('CalloutX: could not save callouts', error);
            new Notice('CalloutX could not save your callouts.');
            return false;
        }
    }

    async createFile(css) {
        if (!await this.adapter.exists(this.folder)) await this.adapter.mkdir(this.folder);
        await this.adapter.write(this.path, css);
    }

    // app.customCss is not part of the public API, so every use is optional.

    isSnippetDisabled() {
        return this.app.customCss?.enabledSnippets?.has(SNIPPET) === false;
    }

    async enableSnippet() {
        await this.app.customCss?.readSnippets?.();
        this.app.customCss?.setCssEnabledStatus?.(SNIPPET, true);
    }
}
