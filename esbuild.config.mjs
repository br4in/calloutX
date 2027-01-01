import { build } from 'esbuild';

await build({
    entryPoints: ['src/main.js'],
    outfile: 'main.js',
    bundle: true,
    external: ['obsidian'],
    format: 'cjs',
    target: 'es2021',
    loader: { '.css': 'text' },
    footer: { js: 'module.exports = module.exports.default;' },
    logLevel: 'info'
});
