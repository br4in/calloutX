// Reads and edits callout rules in a stylesheet. Everything else in the file
// is left exactly as it was.

const CALLOUT_SELECTOR = /^\.callout\[\s*data-callout\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'\]]+))\s*\]$/;

/** Same transformation Obsidian applies to the type in `> [!type]`. */
export function normalizeName(name) {
    return name.trim().toLowerCase().replace(/\s+/g, '-');
}

/** Returns an error message, or null if the normalized name can be used. */
export function nameError(name) {
    if (!name) return 'Enter a name.';
    if (/["\\[\]|]/.test(name)) return 'The name can\'t contain " \\ [ ] or |.';
    return null;
}

/** Converts `1, 2, 3`, the format used before Obsidian 1.13, to a hex color. */
export function upgradeColor(color) {
    const match = /^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/.exec(color.trim());
    if (!match) return color;
    const channels = match.slice(1).map(Number);
    if (channels.some(channel => channel > 255)) return color;
    return '#' + channels.map(channel => channel.toString(16).padStart(2, '0')).join('');
}

function endOfString(css, start) {
    for (let i = start + 1; i < css.length; i++) {
        if (css[i] === '\\') i++;
        else if (css[i] === css[start] || css[i] === '\n') return i;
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
        if (char === '/' && css[i + 1] === '*') {
            const end = css.indexOf('*/', i + 2);
            if (end === -1) break;
            i = end + 1;
        } else if (char === '"' || char === '\'') {
            i = endOfString(css, i);
        } else if (char === '{') {
            if (depth === 0) open = i;
            depth++;
        } else if (char === '}') {
            if (depth > 0) depth--;
            if (depth === 0) {
                if (start !== -1 && open > start) rules.push({ start, open, end: i + 1 });
                start = -1;
                open = -1;
            }
        } else if (depth === 0) {
            if (char === ';') start = -1;
            else if (start === -1 && /\S/.test(char)) start = i;
        }
    }
    return rules;
}

function findDeclaration(css, rule, property) {
    const body = css.slice(rule.open + 1, rule.end - 1)
        .replace(/\/\*[\s\S]*?\*\//g, comment => ' '.repeat(comment.length));
    const match = [...body.matchAll(new RegExp(`(${property}\\s*:\\s*)([^;]*)`, 'g'))].pop();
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
        const color = findDeclaration(css, rule, '--callout-color');
        const icon = findDeclaration(css, rule, '--callout-icon');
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
    return edits
        .sort((a, b) => b.start - a.start)
        .reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), css);
}

const selectorFor = name => `.callout[data-callout="${name}"]`;

/** Lists the callouts in the file. If a name is repeated, the last one wins, as in CSS. */
export function parseCallouts(css) {
    const callouts = new Map();
    for (const { name, color, icon } of calloutRules(css)) {
        callouts.set(name, { name, color: color.value, icon: icon.value });
    }
    return [...callouts.values()];
}

export function addCallout(css, { name, color, icon }) {
    const before = css.trimEnd();
    return `${before}${before ? '\n\n' : ''}${selectorFor(name)} {\n    --callout-color: ${color};\n    --callout-icon: ${icon};\n}\n`;
}

export function updateCallout(css, oldName, { name, color, icon }) {
    const rules = calloutRules(css).filter(rule => rule.name === oldName);
    if (rules.length === 0) return addCallout(css, { name, color, icon });
    return applyEdits(css, rules.flatMap(rule => [
        ...(name === oldName ? [] : [{ ...rule.selector, text: selectorFor(name) }]),
        { ...rule.color, text: color },
        { ...rule.icon, text: icon }
    ]));
}

export function removeCallout(css, name) {
    return applyEdits(css, calloutRules(css)
        .filter(rule => rule.name === name)
        .map(rule => ({
            start: rule.start,
            end: rule.end + /^\s*/.exec(css.slice(rule.end))[0].length,
            text: ''
        })));
}

/** Fixes names and colors that current versions of Obsidian ignore. */
export function upgradeCallouts(css) {
    const rules = calloutRules(css);
    const names = new Set(rules.map(rule => rule.name));
    return applyEdits(css, rules.flatMap(rule => {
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
