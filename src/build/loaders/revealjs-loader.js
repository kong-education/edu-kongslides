const fs = require("fs");
const path = require("path");
const { marked } = require("marked");
const Prism = require("prismjs");
require("prismjs/components/")();
const { PART_SEPARATOR } = require("./json-parts-loader");

const SVG_SRC_PLACEHOLDER =
  /<div\s+data-svg-src="([^"]+)"\s*>\s*<\/div>/g;

/**
 * Replaces <div data-svg-src="path/to/snippet.html"></div> placeholders with
 * the content of the referenced snippet file (path relative to baseDir).
 * @param {string} markdown
 * @param {string} baseDir
 * @param {(file: string) => void} [onDependency]
 */
function inlineSvgSnippets(markdown, baseDir, onDependency) {
  return markdown.replace(SVG_SRC_PLACEHOLDER, (_match, src) => {
    const file = path.resolve(baseDir, src);
    if (onDependency) onDependency(file);
    return fs.readFileSync(file, "utf8").trim();
  });
}

/** @type {import("webpack").LoaderDefinitionFunction<{ materialVersion: string }, {}>} */
module.exports = function (content) {
  const options = this.getOptions();
  content = inlineSvgSnippets(content, this.context, (file) =>
    this.addDependency(file)
  );
  return content
    .split(PART_SEPARATOR)
    .map((part, index) =>
      slidify(part, {
        verticalSeparator: "^\r?\n\r?\n\r?\n",
        notesSeparator: "^Notes :",
        chapterIndex: index,
        materialVersion: options.materialVersion,
      })
    )
    .join("\n");
};

/*
 * MUST CODE BELOW IS TAKEN FROM REVEAL.JS' MARKDOWN PLUGIN
 * See https://github.com/hakimel/reveal.js/blob/3.8.0/plugin/markdown/markdown.js
 *
 * --- LICENCE ---
 * Copyright (C) 2019 Hakim El Hattab, http://hakim.se, and reveal.js contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 * --- END OF LICENCE ---
 *
 * It does contain some modification.
 */

var DEFAULT_SLIDE_SEPARATOR = "^\r?\n---\r?\n$",
  DEFAULT_NOTES_SEPARATOR = "notes?:",
  DEFAULT_ELEMENT_ATTRIBUTES_SEPARATOR = "\\.element\\s*?(.+?)$",
  DEFAULT_SLIDE_ATTRIBUTES_SEPARATOR = "\\.slide:\\s*?(\\S.+?)$";

var SCRIPT_START_PLACEHOLDER = "__SCRIPT_START__",
  SCRIPT_END_PLACEHOLDER = "__SCRIPT_END__";

function slidify(markdown, options) {
  options = getSlidifyOptions(options);

  var separatorRegex = new RegExp(
      options.separator +
        (options.verticalSeparator ? "|" + options.verticalSeparator : ""),
      "mg"
    ),
    horizontalSeparatorRegex = new RegExp(options.separator);

  var matches,
    lastIndex = 0,
    isHorizontal,
    wasHorizontal = true,
    content,
    sectionStack = [];

  // iterate until all blocks between separators are stacked up
  while ((matches = separatorRegex.exec(markdown))) {
    notes = null;

    // determine direction (horizontal by default)
    isHorizontal = horizontalSeparatorRegex.test(matches[0]);

    if (!isHorizontal && wasHorizontal) {
      // create vertical stack
      sectionStack.push([]);
    }

    // pluck slide content from markdown input
    content = markdown.substring(lastIndex, matches.index);

    if (isHorizontal && wasHorizontal) {
      // add to horizontal stack
      sectionStack.push(content);
    } else {
      // add to vertical stack
      sectionStack[sectionStack.length - 1].push(content);
    }

    lastIndex = separatorRegex.lastIndex;
    wasHorizontal = isHorizontal;
  }

  // add the remaining slide
  (wasHorizontal ? sectionStack : sectionStack[sectionStack.length - 1]).push(
    markdown.substring(lastIndex)
  );

  var markdownSections = "";

  // flatten the hierarchical stack, and insert <section data-markdown> tags
  for (var i = 0, len = sectionStack.length; i < len; i++) {
    // vertical
    if (sectionStack[i] instanceof Array) {
      markdownSections += "<section " + options.attributes + ">";

      sectionStack[i].forEach(function (child, slideIndex) {
        const classes = getEmbeddedClasses(child);
        markdownSections += `
          <section ${classes}>
            ${createMarkdownSlide(child, options)}
            ${footer({
              chapterIndex: options.chapterIndex,
              slideIndex: slideIndex,
              materialVersion: options.materialVersion,
            })}
          </section>
        `;
      });

      markdownSections += "</section>";
    } else {
      const classes = getEmbeddedClasses(sectionStack[i]);
      markdownSections += `
        <section ${options.attributes} ${classes}>
          ${createMarkdownSlide(sectionStack[i], options)}
          ${footer({
            chapterIndex: options.chapterIndex,
            materialVersion: options.materialVersion,
          })}
        </section>
      `;
    }
  }

  // Support for the <!-- .element: --> syntax from Reveal (see https://revealjs.com/markdown/#element-attributes)
  markdownSections = handleDotElementRevealSyntax(markdownSections);

  return markdownSections;
}

function handleDotElementRevealSyntax(markdownSections) {
  return markdownSections.replace(
    /(?<comment><!--\s*\.element:?(?<injectedAttrs>["\w \t=:;%-]+)-->\s*?)<(?<targetTagName>[\w\-]+)/g,
    "$<comment><$<targetTagName> $<injectedAttrs>"
  );
}

function footer({ chapterIndex, slideIndex, materialVersion }) {
  return `
    <footer class="copyright">&copy; Copyright ${new Date().getFullYear()} Kong. All rights reserved</footer>
    <footer class="slide-number">${slideNumber(
      chapterIndex,
      slideIndex
    )}</footer>
    <footer class="version">${materialVersion}</footer>
  `;
}

function slideNumber(chapterIndex, slideIndex) {
  if (chapterIndex === 0) return "";
  if (slideIndex === undefined) return "";
  if (slideIndex === 0) return chapterIndex;
  return `${chapterIndex} - ${slideIndex}`;
}

function getEmbeddedClasses(
  markdown,
  separator = DEFAULT_SLIDE_ATTRIBUTES_SEPARATOR
) {
  const result = {};
  var mardownClassesInElementsRegex = new RegExp(separator, "mg");
  var mardownClassRegex = new RegExp('([^"= ]+?)="([^"=]+?)"', "mg");
  var nodeValue = markdown;
  if ((matches = mardownClassesInElementsRegex.exec(nodeValue))) {
    var classes = matches[1];
    nodeValue =
      nodeValue.substring(0, matches.index) +
      nodeValue.substring(mardownClassesInElementsRegex.lastIndex);
    while ((matchesClass = mardownClassRegex.exec(classes))) {
      result[matchesClass[1]] = matchesClass[2];
    }
  }
  const resultStr = Object.entries(result)
    .map(([a, b]) => `${a}="${b}"`)
    .join(" ");
  return resultStr;
}

function createMarkdownSlide(content, options) {
  options = getSlidifyOptions(options);

  var notesMatch = content.split(new RegExp(options.notesSeparator, "mgi"));

  if (notesMatch.length === 2) {
    content =
      notesMatch[0] +
      '<aside class="notes">' +
      marked.parse(notesMatch[1].trim()) +
      "</aside>";
  }

  marked.use({
    renderer: {
      html(_html) {
        return _html.replace(
          /^(\s*<[^>]+>)(.*)(<\/[^>]+>\s*)$/ims,
          function (match, opening, inner, closing) {
            return opening + marked.parseInline(inner) + closing;
          }
        );
      },
    },
    highlight(code, lang) {
      if (lang === "mermaid") return escapeHtml(code);
      const prismLang = Prism.languages[lang] || Prism.languages.clike;
      return Prism.highlight(code, prismLang);
    },
    headerIds: false,
  });
  content = marked(content);

  // render ```mermaid fences as <pre class="mermaid"> for the client-side mermaid runtime
  content = convertMermaidBlocks(content);

  // prevent script tags in plain markdown
  content = content.replace(/<script>/g, SCRIPT_START_PLACEHOLDER);
  content = content.replace(/<\/script>/g, SCRIPT_END_PLACEHOLDER);

  return content;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function convertMermaidBlocks(html) {
  return html.replace(
    /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
    '<pre class="mermaid">$1</pre>'
  );
}

function getSlidifyOptions(options) {
  options = options || {};
  options.separator = options.separator || DEFAULT_SLIDE_SEPARATOR;
  options.notesSeparator = options.notesSeparator || DEFAULT_NOTES_SEPARATOR;
  options.attributes = options.attributes || "";

  return options;
}

module.exports.handleDotElementRevealSyntax = handleDotElementRevealSyntax;
module.exports.inlineSvgSnippets = inlineSvgSnippets;
module.exports.convertMermaidBlocks = convertMermaidBlocks;
