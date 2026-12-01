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

// Mermaid: render only once reveal has laid out the slides (hidden slides have
// no size, which breaks diagram layout), and signal completion for PDF export.
mermaid.initialize({ startOnLoad: false, securityLevel: "loose" });
window.mermaidReady = false;
reveal.on("ready", async () => {
  try {
    await mermaid.run({ querySelector: "pre.mermaid" });
  } catch (e) {
    console.error("Mermaid rendering failed", e);
  } finally {
    window.mermaidReady = true;
  }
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
