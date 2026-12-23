import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "../../../components/Footer";
import { SponsorFeedCard } from "../../../components/PartnerDispatch";

export const metadata: Metadata = {
  title: "Freefall Install Guide · Reveal Future Today",
  description:
    "How to download and install Freefall, the free open-source alternative to OpenAI Skydive — official download links only, requirements, first run, and the safety warnings to read first.",
  alternates: { canonical: "/guides/freefall" },
};

const RELEASES = "https://github.com/walidboulanouar/freefall/releases";
const REPO = "https://github.com/walidboulanouar/freefall";


const TECHARTICLE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "Freefall: the free alternative to OpenAI Skydive — install guide",
  url: "https://www.revealFutureToday.com/guides/freefall",
  dateModified: "2026-12-23",
  author: { "@type": "Organization", name: "Reveal Future Today" },
  publisher: { "@type": "Organization", name: "Reveal Future Today" },
};

const BREADCRUMB_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.revealFutureToday.com/" },
    { "@type": "ListItem", position: 2, name: "Guides", item: "https://www.revealFutureToday.com/guides" },
    { "@type": "ListItem", position: 3, name: "Freefall Install Guide", item: "https://www.revealFutureToday.com/guides/freefall" },
  ],
};

export default function FreefallGuidePage() {
  return (
    <div className="app">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(TECHARTICLE_JSON_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_JSON_LD) }}
      />
      <main className="guide" id="main-content">
        <p className="guide-kicker">FREE · OPEN SOURCE · MIT LICENSE</p>
        <h1 className="guide-title">Freefall: the free alternative to OpenAI Skydive</h1>
        <p className="guide-meta">Updated Dec 2026 · Tested on Freefall v0.3.0</p>
        <p className="guide-lede">
          Freefall is an open-source desktop agent by Walid Boulanouar — the project describes itself as
          &ldquo;The #1 open-source alternative to OpenAI Skydive. Talk, it clicks.&rdquo; You give it a voice or
          text instruction and it operates your real apps with the mouse and keyboard, using an AI model you
          choose. The software costs $0. This guide walks you through the official download, the install, and a
          safe first run.
        </p>

        <div className="guide-downloads">
          <a className="guide-btn guide-btn-primary" href={RELEASES} target="_blank" rel="noopener">
            Download Freefall v0.3.0 — official releases ↗
          </a>
          <a className="guide-btn" href={REPO} target="_blank" rel="noopener">
            View the source on GitHub ↗
          </a>
        </div>
        <p className="guide-note">
          macOS: <span className="guide-mono">Freefall-macOS.dmg</span> · Windows (preview):{" "}
          <span className="guide-mono">Freefall-windows-x64.msi</span> · Linux (preview):{" "}
          <span className="guide-mono">Freefall-linux-x86_64.AppImage</span>
        </p>

        <section className="guide-warning" aria-label="Read this warning first">
          <h2>Read this warning first</h2>
          <p>
            Freefall takes real control of your mouse and keyboard and acts inside your real apps and files. In
            the project&rsquo;s own published benchmark, one tested model — a cheap Gemini planner —{" "}
            <strong>deleted a file without asking</strong> when given an ambiguous instruction. That happened in
            the project&rsquo;s own test, and the project itself reports it.
          </p>
          <ul>
            <li>
              <strong>Only download from the official places:</strong> the GitHub releases page linked above,{" "}
              <span className="guide-mono">freefall.run</span>, or the one-line installer below. Fake Freefall
              download sites and look-alike repositories have already been used to spread malware. Check every
              download against the release&rsquo;s <span className="guide-mono">SHA256SUMS</span> file.
            </li>
            <li>Install it on a machine, or at least a user account, that you can afford to experiment on.</li>
            <li>
              Keep the built-in safety gate on. It asks for confirmation before sending, deleting, paying, or
              entering a password — but it is a safeguard, not a guarantee.
            </li>
            <li>Start in dry-run mode, which plans actions and clicks nothing, until you trust how it behaves.</li>
          </ul>
        </section>

        <SponsorFeedCard placement="freefall" />

        <section className="guide-sec">
          <h2>Requirements</h2>
          <ul>
            <li>
              <strong>Mac (the real platform):</strong> macOS 14 or later on Apple silicon. Intel Macs are not
              supported.
            </li>
            <li>
              <strong>Windows and Linux:</strong> preview builds only — an unsigned Windows MSI and a Linux
              AppImage.
            </li>
            <li>
              <strong>An AI model to drive it:</strong> an API key for a hosted provider, a ChatGPT plan (via the
              Codex CLI sign-in route, no API key needed), or a model running locally on your own machine.
            </li>
            <li>
              <strong>Cost:</strong> the software itself is free (MIT license, $0). Running it on a hosted model
              costs whatever that provider charges — in the project&rsquo;s own small fixture tests, cheap hosted
              planners cost roughly $0.001–0.002 per task. A local model makes the running cost $0.
            </li>
          </ul>
        </section>

        <section className="guide-sec">
          <h2>Install — three ways, all official</h2>
          <h3>1. One line in Terminal (macOS, easiest)</h3>
          <p>
            It checks the download against the release&rsquo;s <span className="guide-mono">SHA256SUMS</span>{" "}
            before it installs anything, needs no sudo, and skips the first-open step below:
          </p>
          <pre className="guide-code">curl -fsSL https://walidboulanouar.github.io/freefall/install.sh | sh</pre>
          <h3>2. The DMG</h3>
          <ol>
            <li>
              Download <span className="guide-mono">Freefall-macOS.dmg</span> from the{" "}
              <a href={RELEASES} target="_blank" rel="noopener">
                official releases page
              </a>{" "}
              — the app and its brain in one file, no Python or command line tools needed.
            </li>
            <li>Drag Freefall to Applications and open it once.</li>
            <li>
              The app is not signed with an Apple Developer ID yet, so macOS will say it cannot check it. Open{" "}
              <strong>System Settings → Privacy &amp; Security</strong> and click <strong>Open Anyway</strong>{" "}
              (on macOS 14 you can instead right-click the app and choose Open). Once is enough.
            </li>
          </ol>
          <h3>3. From source</h3>
          <p>
            Needs the Command Line Tools (<span className="guide-mono">xcode-select --install</span>, no Xcode)
            and Python 3.11+ or uv:
          </p>
          <pre className="guide-code">
            git clone https://github.com/walidboulanouar/freefall &amp;&amp; cd freefall{"\n"}make app{"\n"}open
            app/build/Freefall.app
          </pre>
        </section>

        <section className="guide-sec">
          <h2>macOS permissions</h2>
          <p>
            Expect macOS to ask for <strong>Accessibility</strong> and <strong>Screen Recording</strong>{" "}
            permission for Freefall. This is unavoidable for any app of this kind — without Accessibility it
            cannot click or type, and without Screen Recording it cannot see your screen. Grant them only to the
            Freefall app itself, and only if you are comfortable with the warning at the top of this guide.
          </p>
        </section>

        <section className="guide-sec">
          <h2>Connecting a model</h2>
          <p>
            Freefall works with any model, picked with a single <span className="guide-mono">vendor:model</span>{" "}
            string. Supported routes:
          </p>
          <ul>
            <li>OpenAI</li>
            <li>Anthropic (Claude)</li>
            <li>Google Gemini</li>
            <li>OpenRouter</li>
            <li>
              Local models — Ollama, LM Studio, or vLLM running on your own machine (running cost $0)
            </li>
            <li>Your ChatGPT plan — through the Codex CLI you are already signed in with; no API key needed</li>
          </ul>
          <p>
            On cost: in the project&rsquo;s own fixture benchmark (small test tasks, self-measured, 15 Dec 2026),
            the best planners succeeded on 87% of tasks at an estimated $0.0012–$0.0013 per task. Those are the
            project&rsquo;s own numbers on its own small tests — a guide to scale, not a promise.
          </p>
        </section>

        <section className="guide-sec">
          <h2>First run</h2>
          <p>Freefall has four modes:</p>
          <ul>
            <li>
              <strong>Dry-run</strong> — plans the steps and shows what it would do, clicks nothing.{" "}
              <strong>Start here.</strong>
            </li>
            <li>
              <strong>Background</strong> — acts inside another app while your own pointer stays where it is.
            </li>
            <li>
              <strong>Drive</strong> — acts directly.
            </li>
            <li>
              <strong>Guide</strong> — explains and points, never acts.
            </li>
          </ul>
          <p>
            Safest first task: use dry-run mode and give it something harmless and easy to check — for example,
            asking it to find or search for something on screen. Watch the plan it produces before you ever let
            it act for real.
          </p>
          <p>
            <strong>How the safety gate behaves:</strong> before Freefall sends a message, deletes anything, pays
            for anything, or enters a password, it stops and asks you first. Pressing <strong>Esc twice</strong>{" "}
            stops everything immediately, and touching your mouse or keyboard pauses it. Keep the gate on.
          </p>
        </section>

        <section className="guide-sec">
          <h2>Troubleshooting</h2>
          <p>
            If something does not work, the project&rsquo;s{" "}
            <a href={REPO} target="_blank" rel="noopener">
              GitHub issues page
            </a>{" "}
            (linked from the repo) is the place the project itself points users to.
          </p>
        </section>

        <section className="guide-sec guide-sources">
          <h2>Sources</h2>
          <ul>
            <li>
              Repo:{" "}
              <a href={REPO} target="_blank" rel="noopener">
                github.com/walidboulanouar/freefall
              </a>
            </li>
            <li>
              Official downloads:{" "}
              <a href={RELEASES} target="_blank" rel="noopener">
                github.com/walidboulanouar/freefall/releases
              </a>
            </li>
            <li>
              Project site:{" "}
              <a href="https://freefall.run" target="_blank" rel="noopener">
                freefall.run
              </a>
            </li>
            <li>License: MIT · Version this guide is based on: 0.3.0 (17 Dec 2026)</li>
          </ul>
          <p className="guide-note">
            This is an independent guide by Reveal Future Today. Freefall is a third-party open-source project by
            Walid Boulanouar; download it only from the official sources above.
          </p>
        </section>

        <section className="guide-tools" aria-label="Try the tools">
          <h2>Try the tools</h2>
          <div className="guide-tools-links">
            <Link href="/can-i-run-it">
              Can I Run It? — check whether an open-weight model fits your GPU →
            </Link>
            <Link href="/sandbox">
              Trend Extrapolation Sandbox — fit a curve and project it forward →
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
