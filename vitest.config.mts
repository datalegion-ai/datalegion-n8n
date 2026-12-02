import { defineConfig } from 'vitest/config';

// The live tests read the API key through inject('apiKey'): n8n's linter bans `process` in any
// .ts file of a community node package, tests included, and this file is not .ts.
export default defineConfig({
	// n8n-workflow's CommonJS build, as n8n loads community nodes: its ESM build has extensionless
	// imports Node cannot load, and transforming it warns 100+ times a run on unpublished sourcemaps.
	resolve: { alias: [{ find: /^n8n-workflow$/, replacement: 'n8n-workflow/dist/cjs/index.js' }] },
	test: {
		provide: { apiKey: process.env.DATALEGION_API_KEY ?? '' },
		include: ['test/**/*.test.{ts,mjs,mts}'],
		// Catches a hang; the package test builds and packs the node,
		// which outlasts the 5s default on CI.
		testTimeout: 30_000,
	},
});

declare module 'vitest' {
	export interface ProvidedContext {
		apiKey: string;
	}
}
