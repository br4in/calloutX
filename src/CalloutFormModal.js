import { Modal, Setting, getIcon, setIcon } from 'obsidian';
import { nameError, normalizeName } from './css.js';

const NEW_CALLOUT = { name: '', color: '#34ab34', icon: '' };

/** Form to add a callout, or to edit the one passed in. */
export class CalloutFormModal extends Modal {
    constructor(app, store, callout, onSaved) {
        super(app);
        this.store = store;
        this.original = callout;
        this.values = { ...(callout ?? NEW_CALLOUT) };
        this.onSaved = onSaved;
    }

    onOpen() {
        const { contentEl, values } = this;
        this.setTitle(this.original ? 'Edit callout' : 'Add callout');

        const nameSetting = new Setting(contentEl).setName('Name');
        const describeName = () => {
            const name = normalizeName(values.name);
            nameSetting.setDesc(name && name !== values.name
                ? `Will be saved as "${name}": Obsidian uses lowercase names without spaces.`
                : 'The word you type in > [!name].');
        };
        nameSetting.addText(text => text
            .setValue(values.name)
            .onChange(value => {
                values.name = value;
                describeName();
            }));
        describeName();

        new Setting(contentEl)
            .setName('Color')
            .addColorPicker(picker => this.setUpPicker(picker));

        const iconSetting = new Setting(contentEl).setName('Icon');
        iconSetting.descEl.appendText('Name of an icon from ');
        iconSetting.descEl.createEl('a', { text: 'lucide.dev', href: 'https://lucide.dev/icons/' });
        const previewEl = iconSetting.controlEl.createDiv({ cls: 'calloutx-icon' });
        const showPreview = () => {
            previewEl.empty();
            setIcon(previewEl, normalizeName(values.icon));
        };
        iconSetting.addText(text => text
            .setValue(values.icon)
            .onChange(value => {
                values.icon = value;
                showPreview();
            }));
        showPreview();

        this.errorEl = contentEl.createDiv({ cls: 'calloutx-error', attr: { role: 'alert' } });
        new Setting(contentEl)
            .addButton(button => button
                .setButtonText(this.original ? 'Save' : 'Add')
                .setCta()
                .onClick(() => this.submit()));
    }

    setUpPicker(picker) {
        // A color the picker can't show, such as var(--color-red), is kept until a new one is picked.
        if (/^#[\da-f]{6}$/i.test(this.values.color)) picker.setValue(this.values.color);
        picker.onChange(value => this.values.color = value);
    }

    async submit() {
        const callout = {
            name: normalizeName(this.values.name),
            color: this.values.color,
            icon: normalizeName(this.values.icon)
        };
        const error = this.findError(callout);
        this.errorEl.setText(error ?? '');
        if (error) return;

        const saved = this.original
            ? await this.store.update(this.original.name, callout)
            : await this.store.add(callout);
        if (!saved) return;
        this.close();
        this.onSaved();
    }

    findError({ name, icon }) {
        const error = nameError(name);
        if (error) return error;
        if (name !== this.original?.name && this.store.has(name)) return `"${name}" already exists.`;
        if (!icon) return 'Enter an icon name.';
        if (!getIcon(icon)) return `Obsidian has no icon named "${icon}".`;
        return null;
    }

    onClose() {
        this.contentEl.empty();
    }
}
