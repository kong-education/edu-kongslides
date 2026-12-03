const assert = require("node:assert");
const test = require("node:test");
const {
  handleDotElementRevealSyntax,
  convertMermaidBlocks,
  inlineSvgSnippets,
} = require("./revealjs-loader");

test("dot element reveal syntax handler supports original tag without attributes", () => {
  const actual = handleDotElementRevealSyntax(`
    <!-- .element: attr="value" -->
    <tag>
  `);
  const expected = /<tag\s+attr="value"\s*>/;
  assert.match(actual, expected);
});

test("dot element reveal syntax handler supports original tag with attributes", () => {
  const actual = handleDotElementRevealSyntax(`
    <!-- .element: attr1="value" -->
    <tag attr2="value" attr3="value">
  `);
  const expected = /<tag\s+attr1="value"\s+attr2="value"\s+attr3="value"\s*>/;
  assert.match(actual, expected);
});

test("dot element reveal syntax handler supports original self-closing tag without attributes", () => {
  const actual = handleDotElementRevealSyntax(`
    <!-- .element: attr="value" -->
    <tag/>
  `);
  const expected = /<tag\s+attr="value"\s*\/>/;
  assert.match(actual, expected);
});

test("dot element reveal syntax handler supports original self-closing tag with attributes", () => {
  const actual = handleDotElementRevealSyntax(`
    <!-- .element: attr1="value" -->
    <tag attr2="value"/>
  `);
  const expected = /<tag\s+attr1="value"\s+attr2="value"\s*\/>/;
  assert.match(actual, expected);
});

test("dot element reveal syntax handler supports original tag with an attribute value containing '/'", () => {
  const actual = handleDotElementRevealSyntax(`
    <!-- .element: attr1="value" -->
    <tag attr2="/">
  `);
  const expected = /<tag\s+attr1="value"\s+attr2="\/"\s*>/;
  assert.match(actual, expected);
});

test("dot element reveal syntax handler supports original tag with an attribute value containing '>'", () => {
  const actual = handleDotElementRevealSyntax(`
    <!-- .element: attr1="value" -->
    <tag attr2=">">
  `);
  const expected = /<tag\s+attr1="value"\s+attr2=">"\s*>/;
  assert.match(actual, expected);
});

test("inlineSvgSnippets replaces placeholder with snippet file content", () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "svg-"));
  fs.mkdirSync(path.join(dir, "graphics"));
  fs.mkdirSync(path.join(dir, "Slides"));
  fs.writeFileSync(path.join(dir, "graphics", "a.html"), "<svg><g/></svg>\n");
  const deps = [];
  const actual = inlineSvgSnippets(
    '## T\n\n<div data-svg-src="../graphics/a.html"></div>\n\nNotes :',
    path.join(dir, "Slides"),
    (f) => deps.push(f)
  );
  assert.strictEqual(actual, "## T\n\n<svg><g/></svg>\n\nNotes :");
  assert.deepStrictEqual(deps, [path.join(dir, "graphics", "a.html")]);
});

test("mermaid code blocks become pre.mermaid", () => {
  const actual = convertMermaidBlocks(
    '<pre><code class="language-mermaid">A --&gt; B</code></pre>'
  );
  assert.strictEqual(actual, '<pre class="mermaid">A --&gt; B</pre>');
});
