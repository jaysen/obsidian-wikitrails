import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, normalizeSettings } from './settings';

describe('normalizeSettings', () => {
	it('gives the defaults when nothing is saved', () => {
		expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
		expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS);
	});

	it('keeps valid saved values', () => {
		const display = { nodeSize: 'large', nodeContextSize: 'small', contextSize: 'small', style: 'cards', focus: false };
		expect(normalizeSettings({ display }).display).toEqual(display);
	});

	it('replaces invalid values with their defaults, one at a time', () => {
		const settings = normalizeSettings({ display: { nodeSize: 'huge', style: 'cards', focus: 'yes' } });
		expect(settings.display).toEqual({ ...DEFAULT_SETTINGS.display, style: 'cards' });
	});

	it('returns a fresh object, so changing it leaves the defaults alone', () => {
		normalizeSettings(undefined).display.focus = false;
		expect(DEFAULT_SETTINGS.display.focus).toBe(true);
	});
});
