var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.js
var main_exports = {};
__export(main_exports, {
  default: () => CalloutXPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian6 = require("obsidian");

// src/CalloutIconsModal.js
var import_obsidian2 = require("obsidian");

// src/calloutList.js
var import_obsidian = require("obsidian");
function filterCallouts(callouts, query) {
  const term = query.trim().toLowerCase();
  return callouts.filter(({ name, icon }) => name.toLowerCase().includes(term) || icon.toLowerCase().includes(term));
}
function createSearch(containerEl, onInput) {
  const inputEl = containerEl.createEl("input", {
    type: "search",
    placeholder: "Search callouts...",
    cls: "calloutx-search"
  });
  inputEl.addEventListener("input", onInput);
  return inputEl;
}
function createIcon(containerEl, { color, icon }) {
  const iconEl = containerEl.createDiv({ cls: "calloutx-icon" });
  iconEl.setCssProps({ "--calloutx-color": color });
  (0, import_obsidian.setIcon)(iconEl, icon);
  return iconEl;
}

// src/CalloutIconsModal.js
var CalloutIconsModal = class extends import_obsidian2.Modal {
  constructor(app, callouts) {
    super(app);
    this.callouts = callouts;
  }
  onOpen() {
    this.setTitle("Custom callouts");
    this.searchEl = createSearch(this.contentEl, () => this.displayCallouts());
    this.gridEl = this.contentEl.createDiv({ cls: "calloutx-grid" });
    this.displayCallouts();
  }
  displayCallouts() {
    this.gridEl.empty();
    for (const callout of filterCallouts(this.callouts, this.searchEl.value)) {
      const buttonEl = this.gridEl.createEl("button", { cls: "calloutx-grid-item" });
      createIcon(buttonEl, callout);
      buttonEl.createSpan({ text: callout.name });
      buttonEl.addEventListener("click", () => this.copyTemplate(callout.name));
    }
  }
  async copyTemplate(name) {
    await navigator.clipboard.writeText(`> [!${name}] Title
> Contents`);
    new import_obsidian2.Notice("Template copied to clipboard.");
    this.close();
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/CalloutIconsSettingTab.js
var import_obsidian4 = require("obsidian");

// src/CalloutFormModal.js
var import_obsidian3 = require("obsidian");

// src/css.js
var CALLOUT_SELECTOR = /^\.callout\[\s*data-callout\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'\]]+))\s*\]$/;
function normalizeName(name) {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}
function nameError(name) {
  if (!name) return "Enter a name.";
  if (/["\\[\]|]/.test(name)) return `The name can't contain " \\ [ ] or |.`;
  return null;
}
function upgradeColor(color) {
  const match = /^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/.exec(color.trim());
  if (!match) return color;
  const channels = match.slice(1).map(Number);
  if (channels.some((channel) => channel > 255)) return color;
  return "#" + channels.map((channel) => channel.toString(16).padStart(2, "0")).join("");
}
function endOfString(css, start) {
  for (let i = start + 1; i < css.length; i++) {
    if (css[i] === "\\") i++;
    else if (css[i] === css[start] || css[i] === "\n") return i;
  }
  return css.length;
}
function topLevelRules(css) {
  const rules = [];
  let depth = 0;
  let start = -1;
  let open = -1;
  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (char === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      if (end === -1) break;
      i = end + 1;
    } else if (char === '"' || char === "'") {
      i = endOfString(css, i);
    } else if (char === "{") {
      if (depth === 0) open = i;
      depth++;
    } else if (char === "}") {
      if (depth > 0) depth--;
      if (depth === 0) {
        if (start !== -1 && open > start) rules.push({ start, open, end: i + 1 });
        start = -1;
        open = -1;
      }
    } else if (depth === 0) {
      if (char === ";") start = -1;
      else if (start === -1 && /\S/.test(char)) start = i;
    }
  }
  return rules;
}
function findDeclaration(css, rule, property) {
  const body = css.slice(rule.open + 1, rule.end - 1).replace(/\/\*[\s\S]*?\*\//g, (comment) => " ".repeat(comment.length));
  const match = [...body.matchAll(new RegExp(`(${property}\\s*:\\s*)([^;]*)`, "g"))].pop();
  if (!match) return null;
  const value = match[2].trimEnd();
  const start = rule.open + 1 + match.index + match[1].length;
  return { value, start, end: start + value.length };
}
function calloutRules(css) {
  const rules = [];
  for (const rule of topLevelRules(css)) {
    const selector = css.slice(rule.start, rule.open).trimEnd();
    const match = CALLOUT_SELECTOR.exec(selector);
    if (!match) continue;
    const color = findDeclaration(css, rule, "--callout-color");
    const icon = findDeclaration(css, rule, "--callout-icon");
    if (!color?.value || !icon || !/^[\w-]+$/.test(icon.value)) continue;
    rules.push({
      ...rule,
      name: match[1] ?? match[2] ?? match[3],
      selector: { start: rule.start, end: rule.start + selector.length },
      color,
      icon
    });
  }
  return rules;
}
function applyEdits(css, edits) {
  return edits.sort((a, b) => b.start - a.start).reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), css);
}
var selectorFor = (name) => `.callout[data-callout="${name}"]`;
function parseCallouts(css) {
  const callouts = /* @__PURE__ */ new Map();
  for (const { name, color, icon } of calloutRules(css)) {
    callouts.set(name, { name, color: color.value, icon: icon.value });
  }
  return [...callouts.values()];
}
function addCallout(css, { name, color, icon }) {
  const before = css.trimEnd();
  return `${before}${before ? "\n\n" : ""}${selectorFor(name)} {
    --callout-color: ${color};
    --callout-icon: ${icon};
}
`;
}
function updateCallout(css, oldName, { name, color, icon }) {
  const rules = calloutRules(css).filter((rule) => rule.name === oldName);
  if (rules.length === 0) return addCallout(css, { name, color, icon });
  return applyEdits(css, rules.flatMap((rule) => [
    ...name === oldName ? [] : [{ ...rule.selector, text: selectorFor(name) }],
    { ...rule.color, text: color },
    { ...rule.icon, text: icon }
  ]));
}
function removeCallout(css, name) {
  return applyEdits(css, calloutRules(css).filter((rule) => rule.name === name).map((rule) => ({
    start: rule.start,
    end: rule.end + /^\s*/.exec(css.slice(rule.end))[0].length,
    text: ""
  })));
}
function upgradeCallouts(css) {
  const rules = calloutRules(css);
  const names = new Set(rules.map((rule) => rule.name));
  return applyEdits(css, rules.flatMap((rule) => {
    const edits = [];
    const name = normalizeName(rule.name);
    if (name !== rule.name && !names.has(name) && !nameError(name)) {
      edits.push({ ...rule.selector, text: selectorFor(name) });
    }
    const color = upgradeColor(rule.color.value);
    if (color !== rule.color.value) edits.push({ ...rule.color, text: color });
    return edits;
  }));
}

// src/CalloutFormModal.js
var NEW_CALLOUT = { name: "", color: "#34ab34", icon: "" };
var CalloutFormModal = class extends import_obsidian3.Modal {
  constructor(app, store, callout, onSaved) {
    super(app);
    this.store = store;
    this.original = callout;
    this.values = { ...callout ?? NEW_CALLOUT };
    this.onSaved = onSaved;
  }
  onOpen() {
    const { contentEl, values } = this;
    this.setTitle(this.original ? "Edit callout" : "Add callout");
    const nameSetting = new import_obsidian3.Setting(contentEl).setName("Name");
    const describeName = () => {
      const name = normalizeName(values.name);
      nameSetting.setDesc(name && name !== values.name ? `Will be saved as "${name}": Obsidian uses lowercase names without spaces.` : "The word you type in > [!name].");
    };
    nameSetting.addText((text) => text.setValue(values.name).onChange((value) => {
      values.name = value;
      describeName();
    }));
    describeName();
    new import_obsidian3.Setting(contentEl).setName("Color").addColorPicker((picker) => this.setUpPicker(picker));
    const iconSetting = new import_obsidian3.Setting(contentEl).setName("Icon");
    iconSetting.descEl.appendText("Name of an icon from ");
    iconSetting.descEl.createEl("a", { text: "lucide.dev", href: "https://lucide.dev/icons/" });
    const previewEl = iconSetting.controlEl.createDiv({ cls: "calloutx-icon" });
    const showPreview = () => {
      previewEl.empty();
      (0, import_obsidian3.setIcon)(previewEl, normalizeName(values.icon));
    };
    iconSetting.addText((text) => text.setValue(values.icon).onChange((value) => {
      values.icon = value;
      showPreview();
    }));
    showPreview();
    this.errorEl = contentEl.createDiv({ cls: "calloutx-error", attr: { role: "alert" } });
    new import_obsidian3.Setting(contentEl).addButton((button) => button.setButtonText(this.original ? "Save" : "Add").setCta().onClick(() => this.submit()));
  }
  setUpPicker(picker) {
    if (/^#[\da-f]{6}$/i.test(this.values.color)) picker.setValue(this.values.color);
    picker.onChange((value) => this.values.color = value);
  }
  async submit() {
    const callout = {
      name: normalizeName(this.values.name),
      color: this.values.color,
      icon: normalizeName(this.values.icon)
    };
    const error = this.findError(callout);
    this.errorEl.setText(error ?? "");
    if (error) return;
    const saved = this.original ? await this.store.update(this.original.name, callout) : await this.store.add(callout);
    if (!saved) return;
    this.close();
    this.onSaved();
  }
  findError({ name, icon }) {
    const error = nameError(name);
    if (error) return error;
    if (name !== this.original?.name && this.store.has(name)) return `"${name}" already exists.`;
    if (!icon) return "Enter an icon name.";
    if (!(0, import_obsidian3.getIcon)(icon)) return `Obsidian has no icon named "${icon}".`;
    return null;
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/CalloutIconsSettingTab.js
var CalloutIconsSettingTab = class extends import_obsidian4.PluginSettingTab {
  constructor(app, plugin, store) {
    super(app, plugin);
    this.store = store;
  }
  async display() {
    await this.store.refresh();
    const { containerEl } = this;
    containerEl.empty();
    if (this.store.isSnippetDisabled()) {
      new import_obsidian4.Setting(containerEl).setName("Your callouts are turned off").setDesc("The custom-callouts CSS snippet is disabled, so notes don't show these styles.").addButton((button) => button.setButtonText("Turn on").setCta().onClick(async () => {
        await this.store.enableSnippet();
        this.display();
      }));
    }
    new import_obsidian4.Setting(containerEl).setName("Add new callout").setDesc("Choose a name, a color and an icon.").addButton((button) => button.setButtonText("Add callout").onClick(() => this.openForm()));
    this.searchEl = createSearch(containerEl, () => this.displayCallouts());
    this.listEl = containerEl.createDiv();
    this.displayCallouts();
  }
  displayCallouts() {
    this.listEl.empty();
    for (const callout of filterCallouts(this.store.callouts, this.searchEl.value)) {
      const itemEl = this.listEl.createDiv({ cls: "calloutx-item" });
      createIcon(itemEl, callout);
      itemEl.createSpan({ text: `${callout.name} (${callout.icon})` });
      itemEl.createEl("button", { text: "Edit" }).addEventListener("click", () => this.openForm(callout));
      itemEl.createEl("button", { text: "Delete" }).addEventListener("click", async () => {
        await this.store.remove(callout.name);
        this.displayCallouts();
      });
    }
  }
  openForm(callout) {
    new CalloutFormModal(this.app, this.store, callout, () => this.displayCallouts()).open();
  }
};

// src/CalloutStore.js
var import_obsidian5 = require("obsidian");

// custom-callouts.css
var custom_callouts_default = '.callout[data-callout="pro"] {\n    --callout-color: #41c96c;\n    --callout-icon: thumbs-up;\n}\n\n.callout[data-callout="con"] {\n    --callout-color: #ff5454;\n    --callout-icon: thumbs-down;\n}\n\n.callout[data-callout="idea"] {\n    --callout-color: #e1ff00;\n    --callout-icon: lightbulb;\n}\n\n.callout[data-callout="related"] {\n    --callout-color: #b894ff;\n    --callout-icon: shuffle;\n}\n\n.callout[data-callout="comment"] {\n    --callout-color: #b894ff;\n    --callout-icon: message-circle;\n}\n\n.callout[data-callout="code"] {\n    --callout-color: #b894ff;\n    --callout-icon: code-2;\n}\n\n.callout[data-callout="shopping-cart"] {\n    --callout-color: #b894ff;\n    --callout-icon: shopping-cart;\n}\n\n.callout[data-callout="network"] {\n    --callout-color: #4de0b9;\n    --callout-icon: network;\n}\n\n.callout[data-callout="moon"] {\n    --callout-color: #9fa7bc;\n    --callout-icon: moon;\n}\n\n.callout[data-callout="alarm-clock"] {\n    --callout-color: #00ee5a;\n    --callout-icon: alarm-clock;\n}\n\n.callout[data-callout="laptop"] {\n    --callout-color: #41c96c;\n    --callout-icon: laptop;\n}\n\n.callout[data-callout="align-left"] {\n    --callout-color: #b894ff;\n    --callout-icon: align-left;\n}\n\n.callout[data-callout="briefcase"] {\n    --callout-color: #b894ff;\n    --callout-icon: briefcase;\n}\n\n.callout[data-callout="laugh"] {\n    --callout-color: #4de0b9;\n    --callout-icon: laugh;\n}\n\n.callout[data-callout="wand"] {\n    --callout-color: #4ab0ff;\n    --callout-icon: wand;\n}\n\n.callout[data-callout="heart"] {\n    --callout-color: #ff5454;\n    --callout-icon: heart;\n}\n\n.callout[data-callout="skull"] {\n    --callout-color: #9fa7bc;\n    --callout-icon: skull;\n}\n\n.callout[data-callout="home"] {\n    --callout-color: #4ab0ff;\n    --callout-icon: home;\n}\n\n.callout[data-callout="map"] {\n    --callout-color: #41c96c;\n    --callout-icon: map;\n}\n\n.callout[data-callout="document"] {\n    --callout-color: #4ab0ff;\n    --callout-icon: file-text;\n}\n\n.callout[data-callout="documents"] {\n    --callout-color: #41c96c;\n    --callout-icon: folders;\n}\n\n.callout[data-callout="map-pin"] {\n    --callout-color: #4ab0ff;\n    --callout-icon: map-pin;\n}\n\n.callout[data-callout="brain"] {\n    --callout-color: #4ab0ff;\n    --callout-icon: brain;\n}\n\n.callout[data-callout="person"] {\n    --callout-color: #4ab0ff;\n    --callout-icon: person-standing;\n}\n\n.callout[data-callout="flower"] {\n    --callout-color: #41c96c;\n    --callout-icon: flower-2;\n}\n\n.callout[data-callout="video"] {\n    --callout-color: #ff5454;\n    --callout-icon: video;\n}\n\n.callout[data-callout="money"] {\n    --callout-color: #41c96c;\n    --callout-icon: piggy-bank;\n}\n\n.callout[data-callout="clover"] {\n    --callout-color: #41c96c;\n    --callout-icon: clover;\n}\n\n.callout[data-callout="glasses"] {\n    --callout-color: #41c96c;\n    --callout-icon: glasses;\n}\n\n.callout[data-callout="megaphone"] {\n    --callout-color: #ff5454;\n    --callout-icon: megaphone;\n}\n\n.callout[data-callout="star"] {\n    --callout-color: #fbff00;\n    --callout-icon: star;\n}\n\n.callout[data-callout="origami"] {\n    --callout-color: #fb4f3c;\n    --callout-icon: origami;\n}\n\n.callout[data-callout="paw"] {\n    --callout-color: #d9d8cd;\n    --callout-icon: paw-print;\n}\n\n.callout[data-callout="shield"] {\n    --callout-color: #c86400;\n    --callout-icon: shield;\n}\n\n.callout[data-callout="camp"] {\n    --callout-color: #e30202;\n    --callout-icon: flame-kindling;\n}\n\n.callout[data-callout="alarm"] {\n    --callout-color: #2bfd39;\n    --callout-icon: alarm-clock;\n}\n\n.callout.is-collapsible .callout-title { cursor: pointer; }\n';

// src/CalloutStore.js
var SNIPPET = "custom-callouts";
var CalloutStore = class {
  constructor(app, pluginDir) {
    this.app = app;
    this.adapter = app.vault.adapter;
    this.folder = (0, import_obsidian5.normalizePath)(`${app.vault.configDir}/snippets`);
    this.path = `${this.folder}/${SNIPPET}.css`;
    this.backupPath = (0, import_obsidian5.normalizePath)(`${pluginDir}/${SNIPPET}.backup.css`);
    this.callouts = [];
  }
  async load() {
    if (!await this.adapter.exists(this.path)) {
      await this.createFile(custom_callouts_default);
      await this.enableSnippet();
      new import_obsidian5.Notice("CalloutX added a set of callouts to your CSS snippets.");
    }
    const css = await this.adapter.read(this.path);
    const upgraded = upgradeCallouts(css);
    if (upgraded !== css) {
      if (!await this.adapter.exists(this.backupPath)) {
        await this.adapter.write(this.backupPath, css);
      }
      await this.adapter.write(this.path, upgraded);
      new import_obsidian5.Notice("CalloutX updated your callouts for this version of Obsidian.");
    }
    this.callouts = parseCallouts(upgraded);
  }
  /** Picks up changes made to the file outside the plugin. */
  async refresh() {
    const exists = await this.adapter.exists(this.path);
    this.callouts = exists ? parseCallouts(await this.adapter.read(this.path)) : [];
  }
  has(name) {
    return this.callouts.some((callout) => callout.name === name);
  }
  add(callout) {
    return this.edit((css) => addCallout(css, callout));
  }
  update(oldName, callout) {
    return this.edit((css) => updateCallout(css, oldName, callout));
  }
  remove(name) {
    return this.edit((css) => removeCallout(css, name));
  }
  /** Returns false, after telling the user, if the file could not be saved. */
  async edit(change) {
    try {
      if (!await this.adapter.exists(this.path)) {
        await this.createFile("");
        await this.enableSnippet();
      }
      this.callouts = parseCallouts(await this.adapter.process(this.path, change));
      return true;
    } catch (error) {
      console.error("CalloutX: could not save callouts", error);
      new import_obsidian5.Notice("CalloutX could not save your callouts.");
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
};

// src/main.js
var CalloutXPlugin = class extends import_obsidian6.Plugin {
  async onload() {
    this.store = new CalloutStore(this.app, this.manifest.dir);
    this.addSettingTab(new CalloutIconsSettingTab(this.app, this, this.store));
    this.addCommand({
      id: "show-callout-icons",
      name: "Show callout icons",
      callback: async () => {
        await this.store.refresh();
        new CalloutIconsModal(this.app, this.store.callouts).open();
      }
    });
    try {
      await this.store.load();
    } catch (error) {
      console.error("CalloutX: could not load callouts", error);
      new import_obsidian6.Notice("CalloutX could not read your callouts.");
    }
  }
};
module.exports = module.exports.default;
