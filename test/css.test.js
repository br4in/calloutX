import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { addCallout, nameError, normalizeName, parseCallouts, removeCallout, updateCallout, upgradeCallouts } from '../src/css.js';

const BY_HAND = `@import url("x;y{.css");
/* .callout[data-callout="commented"] { --callout-color: 1, 2, 3; --callout-icon: x; } */
.callout[data-callout="ok"] {
  --callout-color: #010203; /* mine */
  --callout-icon: star;
  border-width: 4px;
}
@media print { .callout[data-callout="ok"] { --callout-color: red; --callout-icon: x; } }
.mine::before { content: "}"; color: red; }
`;
const NEW = { name: 'new', color: '#ffffff', icon: 'heart' };

test('names follow the same rules as Obsidian', () => {
    assert.equal(normalizeName('  My  Note '), 'my-note');
    assert.equal(normalizeName('注意'), '注意');
    assert.equal(nameError('my-note'), null);
    for (const name of ['', 'a"b', 'a]b', 'a|b', 'a\\b']) assert.ok(nameError(name), name);
});

test('only top-level callout rules are listed', () => {
    assert.deepEqual(parseCallouts(BY_HAND), [{ name: 'ok', color: '#010203', icon: 'star' }]);
});

test('adding and removing a callout gives back the original file', () => {
    const added = addCallout(BY_HAND, NEW);
    assert.ok(added.startsWith(BY_HAND));
    assert.deepEqual(parseCallouts(added)[1], NEW);
    assert.equal(removeCallout(added, 'new').trimEnd(), BY_HAND.trimEnd());
});

test('editing touches only the name, color and icon', () => {
    assert.equal(
        updateCallout(BY_HAND, 'ok', { name: '注意', color: '#ffffff', icon: 'heart' }),
        BY_HAND.replace('"ok"', '"注意"').replace('#010203', '#ffffff').replace('star', 'heart'));
});

test('editing a repeated callout changes every copy', () => {
    const twice = addCallout(addCallout('', NEW), { ...NEW, color: '#000000' });
    const updated = updateCallout(twice, 'new', { ...NEW, name: 'renamed' });
    assert.deepEqual(parseCallouts(updated), [{ ...NEW, name: 'renamed' }]);
    assert.equal(removeCallout(twice, 'new'), '');
});

test('colors and names from older versions are upgraded once', () => {
    const old = '.callout[data-callout="MyNote"] { --callout-color: 65, 201, 108; --callout-icon: star }';
    const upgraded = upgradeCallouts(old);
    assert.deepEqual(parseCallouts(upgraded), [{ name: 'mynote', color: '#41c96c', icon: 'star' }]);
    assert.equal(upgradeCallouts(upgraded), upgraded);
    assert.equal(upgradeCallouts(BY_HAND), BY_HAND);
});

test('an upgraded name never replaces an existing callout', () => {
    const css = addCallout(addCallout('', { ...NEW, name: 'New' }), NEW);
    assert.equal(upgradeCallouts(css), css);
});

test('the included callouts are all readable and up to date', async () => {
    const css = await readFile(new URL('../custom-callouts.css', import.meta.url), 'utf8');
    assert.equal(parseCallouts(css).length, css.match(/data-callout=/g).length);
    assert.equal(upgradeCallouts(css), css);
});
