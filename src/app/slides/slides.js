import reveal from "reveal.js/dist/reveal.js";
import revealPluginNotes from "reveal.js/plugin/notes/notes.js";
import revealPluginZoom from "reveal.js/plugin/zoom/zoom.js";
import revealPluginMathJax from "reveal.js/plugin/math/math.js";
import mermaid from "mermaid";
import CopyCode from "reveal.js-copycode";

import 'reveal.js-copycode/plugin/copycode/copycode.css';
import "reveal.js/dist/reveal.css";
import "prismjs/themes/prism.css";
import "./slides.css";
import "training-material/Slides/resources/custom.css";

// custom code to disable copy-to-clipboard functionality
document.querySelectorAll('pre code.language-shell').forEach((block) => {
  const sibling = block.closest('pre')
  if (sibling) {
    sibling.dataset.cc = "false";
  }
});

const initReveal = () =>
  reveal.initialize({
    controls: true,
    progress: true,
    history: true,
    center: false,
    transition: "fade", // default/cube/page/concave/zoom/linear/fade/none
    backgroundTransition: "fade",
    slideNumber: false,
    mouseWheel: true,
    keyboard: {
      37: function leftArrow() {
        if (isRemoteMode()) Reveal.prev();
        else Reveal.left();
      },
      38: function upArrow() {
        if (isRemoteMode()) Reveal.prev();
        else Reveal.up();
      },
      39: function rightArrow() {
        if (isRemoteMode()) Reveal.next();
        else Reveal.right();
      },
      40: function downArrow() {
        if (isRemoteMode()) Reveal.next();
        else Reveal.down();
      },
      82: function rKey() {
        toggleRemoteMode();
      },
    },
    margin: 0,
    width: SLIDE_WIDTH,
    height: SLIDE_HEIGHT,
    plugins: [revealPluginMathJax, revealPluginNotes, revealPluginZoom],
    math: {
      tex2jax: { inlineMath: [["\\(", "\\)"]] },
    },
  });

// Mermaid: render every diagram BEFORE reveal starts. reveal hides all but the
// current slide (display:none), and mermaid measures text to size a diagram, so
// rendering in place yields blank diagrams ("translate(undefined, NaN)").
// mermaid.render() draws into its own visible, detached container instead.
mermaid.initialize({ startOnLoad: false, securityLevel: "loose" });
window.mermaidReady = false;

async function renderMermaidDiagrams() {
  const blocks = [...document.querySelectorAll("pre.mermaid")];
  for (const [i, el] of blocks.entries()) {
    try {
      const { svg, bindFunctions } = await mermaid.render(
        `mermaid-diagram-${i}`,
        el.textContent
      );
      el.innerHTML = svg;
      if (bindFunctions) bindFunctions(el);
    } catch (e) {
      console.error("Mermaid rendering failed", e);
    }
  }
}

renderMermaidDiagrams().finally(() => {
  window.mermaidReady = true;
  initReveal();
});

function hasRemoteQueryParameter() {
  return window.location.search.match(/[?&]remote[&]?/i);
}

function isRemoteMode() {
  return Reveal.isOverview() ? false : hasRemoteQueryParameter();
}

function enableRemoteMode() {
  window.location.search += window.location.search.match(/[?]/)
    ? "&remote"
    : "?remote";
}

function disableRemoteMode() {
  window.location.search = window.location.search
    .replace(/[?]remote[&]/i, "?")
    .replace(/[?]remote/i, "")
    .replace(/[&]remote[&]/i, "&")
    .replace(/[&]remote$/i, "");
}

function toggleRemoteMode() {
  if (hasRemoteQueryParameter()) disableRemoteMode();
  else enableRemoteMode();
}
