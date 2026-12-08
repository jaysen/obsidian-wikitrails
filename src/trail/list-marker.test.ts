import { describe, expect, it } from 'vitest';
import { listMarkerLength, startsWithLink } from './list-marker';

describe('startsWithLink', () => {
	it.each([
		'- ',
		'* ',
		'+ ',
		'1. ',
		'12) ',
		'- [ ] ',
		'- [x] ',
		'\t- ',
		'-\t',
	])('accepts the marker %j', (prefix) => {
		expect(startsWithLink(prefix)).toBe(true);
	});

	it.each([
		['text before the link', '- Read '],
		['bold', '- **'],
		['embed', '- !'],
		['no space after the marker', '-'],
		['no marker', ''],
		['heading', '# '],
	])('rejects %s', (_name, prefix) => {
		expect(startsWithLink(prefix)).toBe(false);
	});
});

describe('listMarkerLength', () => {
	it('includes the task box', () => {
		expect(listMarkerLength('- [ ] [[Wikipedia]]')).toBe(6);
	});
	it('is null for a paragraph', () => {
		expect(listMarkerLength('Where to go')).toBeNull();
	});
});
