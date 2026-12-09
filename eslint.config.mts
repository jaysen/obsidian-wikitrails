import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

/** commands/ only registers commands; nothing else imports from it. */
const NO_COMMANDS = {
	group: ['**/commands', '**/commands/*'],
	message: 'commands/ only registers commands. Put the action in ui/ and call it from there.',
};

export default defineConfig(
	globalIgnores([
		'node_modules',
		'dist',
		'esbuild.config.mjs',
		'version-bump.mjs',
		'versions.json',
		'main.js',
		'wikitrails-test-vault',
		'package.json',
		'package-lock.json',
		'tsconfig.json',
	]),
	{
		languageOptions: {
			globals: {
				...globals.browser,
			},
			parserOptions: {
				projectService: {
					allowDefaultProject: ['eslint.config.mts', 'manifest.json'],
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
	{
		// Only commands/ and main.ts call into commands/: actions live in ui/, so nothing imports back.
		files: ['src/ui/**/*.ts', 'src/settings.ts'],
		rules: {
			'@typescript-eslint/no-restricted-imports': ['error', { patterns: [NO_COMMANDS] }],
		},
	},
	{
		// src/trail/ is pure logic, unit-tested without Obsidian. Type-only imports are fine.
		files: ['src/trail/**/*.ts'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: 'obsidian',
							message: 'src/trail/ must stay pure. Use `import type`, or move this code to ui/.',
							allowTypeImports: true,
						},
					],
					patterns: [NO_COMMANDS],
				},
			],
		},
	},
	{
		// Tests and their fixtures run in Node, never in Obsidian.
		files: ['src/**/*.test.ts', 'src/**/testing/**/*.ts'],
		rules: {
			'obsidianmd/no-nodejs-modules': 'off',
		},
	},
);
