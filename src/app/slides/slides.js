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
import "./kong.css"; // must load after reveal.css and the other theme css

// custom code to disable copy-to-clipboard functionality
document.querySelectorAll('pre code.language-shell').forEach((block) => {
  const sibling = block.closest('pre')
  if (sibling) {
    sibling.dataset.cc = "false";
  }
});

// Mermaid is themed per slide, at render time. Dark slides (theme-dark)
// get a light edge/arrow palette so connectors stay visible on the navy background;
// light slides keep Mermaid's default look untouched. The slide markdown is never
// modified: the choice is made here and passed to Mermaid as an init directive on the
// diagram text just before it renders (themeMermaidSource, called from renderMermaidDiagrams).
const MERMAID_DARK_VARS = {
  // Node boxes keep Mermaid's default look...
  primaryColor: "#ECECFF",
  primaryBorderColor: "#9370DB",
  primaryTextColor: "#131300",
  // ...while connectors, arrowheads and free text read on a dark background.
  lineColor: "#c8d0c8",
  textColor: "#e8eee8",
  // Sequence diagrams: message lines/arrowheads and lifelines (edge labels keep
  // Mermaid's light chip, which already reads on dark).
  signalColor: "#c8d0c8",
  signalTextColor: "#e8eee8",
  actorLineColor: "#c8d0c8",
};

function luminance(color) {
  const hex = color.trim().match(/^#([0-9a-f]{6})$/i);
  const rgb = hex
    ? [0, 2, 4].map((i) => parseInt(hex[1].substr(i, 2), 16))
    : (color.match(/\d+(\.\d+)?/g) || [255, 255, 255]).slice(0, 3).map(Number);
  const [r, g, b] = rgb.map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isDarkSlide(el) {
  const section = el.closest("section");
  const cls = section ? section.className : "";
  if (/theme-dark/.test(cls)) return true;
  if (/theme-(electric|bay|white)/.test(cls)) return false;
  // No theme class: judge by the --bg the slide would get (the stylesheet default is light).
  const bg = getComputedStyle(section || el).getPropertyValue("--bg");
  return bg ? luminance(bg) < 0.4 : false;
}

function themeMermaidSource(el, source) {
  if (!isDarkSlide(el)) return source;
  // A diagram that sets its own config (init directive or frontmatter) keeps it.
  if (/^(---|%%\{)/.test(source)) return source;
  const init = JSON.stringify({ theme: "base", themeVariables: MERMAID_DARK_VARS });
  return `%%{init: ${init}}%%\n${source}`;
}

// Kong brand chrome: default theme class, logo and registration marks on every slide.
// Must run before reveal.initialize. Add class="no-chrome" to a slide to skip the logo.
(function addKongChrome() {
  const W = 1920, H = 1080, m = 40;
  const c = (x, y) => `M${x - 14} ${y}H${x + 14}M${x} ${y - 14}V${y + 14}`;
  const tSide = (x, y, d) => `M${x} ${y - 14}V${y + 14}M${x} ${y}H${x + d * 24}`;
  const marks = [
    c(m, m), c(W - m, m), c(m, H - m), c(W - m, H - m),
    `M${W / 2 - 14} ${m}H${W / 2 + 14}M${W / 2} ${m}V${m + 24}`,
    `M${W / 2 - 14} ${H - m}H${W / 2 + 14}M${W / 2} ${H - m}V${H - m - 24}`,
    tSide(m, H / 2, 1), tSide(W - m, H / 2, -1),
  ].join("");
  // Light-template frame (lines + crosses at a 67px inset) and footer text.
  const f = 67, fx = W - f, fyb = H - f - 1;
  const cr = (x, y) => `M${x - 12} ${y}H${x + 12}M${x} ${y - 12}V${y + 12}`;
  const frame =
    `<svg class="kong-frame" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">` +
    `<path d="M${f} -3000V${H + 3000}M${fx} -3000V${H + 3000}M-3000 ${f}H${W + 3000}M-3000 ${fyb}H${W + 3000}"/>` +
    `<path class="cross" d="${[cr(f, f), cr(fx, f), cr(f, fyb), cr(fx, fyb)].join("")}"/>` +
    `<path class="tk" d="M1367 67V346M67 346H${W + 3000}M-3000 346H67"/>` +
    `<path class="tl" d="M70 207H1103M70 649H1103M-3000 895H1103M1103 68V1012M393 895V1012M398 68V207"/>` +
    `<path class="tl cross" d="${[cr(398, 68), cr(398, 207), cr(1103, 68), cr(1103, 207), cr(1103, 649), cr(70, 895), cr(393, 895), cr(1103, 895), cr(393, 1012), cr(1103, 1012)].join("")}"/></svg>` +
    '<div class="kong-wordmark"><svg viewBox="0 0 1786 666" preserveAspectRatio="none"><text x="-45" y="548" font-size="790" textLength="1866" lengthAdjust="spacingAndGlyphs">Kong</text></svg></div><div class="kong-title-logo"><svg viewBox="0 0 153 137"><use href="#kong-logo"/></svg>Kong</div>' +
    '<div class="kong-footer"><span class="k-tag">AI CONNECTIVITY</span><span>© Kong Inc.</span><span class="k-conf">CONFIDENTIAL</span></div>';

  const chrome =
    '<div class="kong-chrome" aria-hidden="true">' +
    '<svg class="kong-logo"><use href="#kong-logo"/></svg>' +
    `<svg class="kong-marks" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${marks}"/></svg>` +
    frame +
    "</div>";

  const leaves = [...document.querySelectorAll(".reveal .slides section")].filter((x) => !x.querySelector("section"));
  const firstSlide = leaves[0];
  const lastSlide = leaves[leaves.length - 1];
  document.querySelectorAll(".reveal .slides section").forEach((s) => {
    if (s.querySelector("section")) return; // vertical stack parent
    let theme = (s.className.match(/theme-(dark|electric|bay|white)/) || [])[0];
    if (!theme) {
      theme = "theme-white";
      s.classList.add(theme);
    }
    if (!s.hasAttribute("data-state")) s.setAttribute("data-state", theme);
    // Position decides the bookends: the first slide is always the title slide (3D spiral art)
    // and the last is always the thank-you slide (3D torus), unless the slide names its own
    // layout-*. Other chapter slides marked class="page-title" get the section look.
    if (!/\blayout-/.test(s.className)) {
      if (s === firstSlide) s.classList.add("layout-title");
      else if (s === lastSlide) s.classList.add("layout-thanks");
      else if (s.classList.contains("page-title")) s.classList.add("layout-section");
    }
    if (s.classList.contains("layout-title")) {
      // Panel height and title font size are fixed in CSS, whatever the title length.
      const h2 = s.querySelector("h2");
      if (h2 && !h2.querySelector(".k-lime")) {
        h2.innerHTML = h2.textContent.trim().replace(/^(\S+)/, '<span class="k-lime">$1</span>');
      }
      const meta = s.querySelector("p.meta");
      if (meta && !meta.querySelector(".m-date")) {
        const [d, ...r] = meta.textContent.split("|");
        meta.innerHTML = `<span class="m-date">${d.trim()}</span><span class="m-spk">${r.join("|").trim()}</span>`;
      }
    }
    if (!s.classList.contains("no-chrome")) s.insertAdjacentHTML("afterbegin", chrome);
  });
})();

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
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const blocks = [...document.querySelectorAll("pre.mermaid")];
  for (const [i, el] of blocks.entries()) {
    try {
      // Measure inside an off-screen copy of the slide context (.reveal + theme
      // class) so label text is sized with the Kong fonts/styles it will display with.
      const section = el.closest("section");
      const stage = document.createElement("div");
      stage.className = "reveal";
      stage.style.cssText =
        "position:absolute;left:-10000px;top:0;visibility:hidden;width:1200px;height:auto;";
      stage.innerHTML = `<section class="${section ? section.className : ""}"><div class="mermaid"></div></section>`;
      document.body.appendChild(stage);
      let rendered;
      try {
        rendered = await mermaid.render(
          `mermaid-diagram-${i}`,
          themeMermaidSource(el, el.textContent.trim()),
          stage.querySelector(".mermaid")
        );
      } finally {
        stage.remove();
      }
      const { svg, bindFunctions } = rendered;
      // Swap the <pre> for a <div class="mermaid">: the Kong theme styles <pre> as a
      // dark, fixed-height code box, which clips diagrams.
      const div = document.createElement("div");
      div.className = "mermaid";
      div.innerHTML = svg;
      el.replaceWith(div);
      if (bindFunctions) bindFunctions(div);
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
