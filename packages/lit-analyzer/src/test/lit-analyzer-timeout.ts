import { DefaultLitAnalyzerContext } from "../lib/analyze/default-lit-analyzer-context.js";
import { LitAnalyzer } from "../lib/analyze/lit-analyzer.js";
import { makeConfig } from "../lib/analyze/lit-analyzer-config.js";
import { compileFiles } from "./helpers/compile-files.js";
import { getCurrentTsModule, tsTest } from "./helpers/ts-test.js";

tsTest("getDiagnosticsInFile returns partial diagnostics instead of throwing when the timeout is exceeded", t => {
	const { program, sourceFile } = compileFiles('html`<input @change="${123}" />`');

	const context = new DefaultLitAnalyzerContext({
		ts: getCurrentTsModule(),
		getProgram(): typeof program {
			return program;
		},
		getProject(): any {
			return {
				getCancellationToken() {
					return { isCancellationRequested: () => false };
				}
			};
		}
	});
	context.updateConfig(makeConfig({}));

	const analyzer = new LitAnalyzer(context);

	const realNow = Date.now;
	const base = realNow();
	let calls = 0;
	Date.now = () => (++calls === 1 ? base : base + 8000);

	try {
		const diagnostics = analyzer.getDiagnosticsInFile(sourceFile);
		t.true(Array.isArray(diagnostics));
		t.true(context.isCancellationRequested);
	} finally {
		Date.now = realNow;
	}
});
