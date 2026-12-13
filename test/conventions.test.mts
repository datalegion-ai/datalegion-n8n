import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
	duplicateTestBodies,
	sharedProblems,
	silentTests,
	swallowingTests,
} from './_conventions.mts';

// Test conventions (`_conventions.mts`, kept byte-identical to the shared copy): every test can
// fail, none swallows an error, none repeats another's body.
const root = fileURLToPath(new URL('..', import.meta.url));

describe('test conventions', () => {
	it('every test can fail', () => {
		expect(silentTests(root)).toEqual([]);
	});

	it('no test swallows an error', () => {
		expect(swallowingTests(root)).toEqual([]);
	});

	it('no two tests share a body', () => {
		expect(duplicateTestBodies(root)).toEqual([]);
	});

	it('holds the shared conventions on security checks, keys, comments and JSON', () => {
		expect(sharedProblems(root)).toEqual([]);
	});

	it('the vendored copy carries the shared header', () => {
		const header = readFileSync(new URL('./_conventions.mts', import.meta.url), 'utf8').split(
			'\n',
		)[0];
		expect(header).toBe(
			'// Vendored from the shared test conventions. Do not edit: re-copy it; the upgrade sweep diffs it.',
		);
	});
});
