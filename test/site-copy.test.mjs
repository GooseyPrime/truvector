import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import redirects from '../redirects.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const expectedRedirects = {
  '/lineage': '/science',
  '/roadmap': '/'
};

function text(path) {
  return readFileSync(join(root, path), 'utf8');
}

function check(name, cond, detail = '') {
  if (!cond) {
    console.error(`FAIL  ${name}${detail ? '  — ' + detail : ''}`);
    failures++;
  } else {
    console.log(`PASS  ${name}`);
  }
}

let failures = 0;

const footer = text('src/components/Footer.astro');
check(
  'footer uses the new tagline and science link',
  footer.includes('Check before you act.') &&
    footer.includes('href="/science">The science</a>') &&
    !footer.includes('The parent is authoritative.')
);
check(
  'footer links include use cases and not lineage',
  footer.includes('href="/use-cases">Use cases</a>') &&
    !footer.includes('href="/lineage">Lineage</a>') &&
    !footer.includes('href="/roadmap">Roadmap</a>')
);

const nav = text('src/components/Nav.astro');
const astroConfig = text('astro.config.mjs');
check(
  'primary nav includes use cases and science links',
  nav.includes("{ label: 'Use cases', href: '/use-cases' }") &&
    nav.includes("{ label: 'The science', href: '/science' }") &&
    !nav.includes("{ label: 'Lineage',    href: '/lineage' }") &&
    !nav.includes("{ label: 'Roadmap',    href: '/roadmap' }")
);

const home = text('src/pages/index.astro');
check(
  'homepage uses the new hero and three questions',
  home.includes('Your AI is about to act on something it read. TruVector checks it first.') &&
    home.includes('Three questions before every action.') &&
    home.includes('Where did this come from?') &&
    home.includes('Are these really separate sources?') &&
    home.includes('Do the sources agree?')
);
check(
  'homepage removes retired status-table era disclaimers',
  !home.includes('HRA is not a probability that a claim is true.') &&
    !home.includes('This is a research signal about how support moves over time. It is not a claim that information obeys conservation laws.') &&
    !home.includes('Capability table')
);
check(
  'homepage keeps the company section',
  home.includes('Built by an engineer who measured things for a living.') &&
    home.includes('U.S. Patent 11,949,124.')
);

const arithmetic = text('src/components/Arithmetic.astro');
check(
  'homepage carries the interactive arithmetic section',
  home.includes("import Arithmetic from '../components/Arithmetic.astro';") &&
    home.includes('<Arithmetic />') &&
    arithmetic.includes('Move the numbers yourself.') &&
    arithmetic.includes('data-widget={name}') &&
    ['embedding', 'dial', 'detector', 'chart', 'firewall', 'consensus', 'alignment', 'reading'].every((n) => arithmetic.includes(`name: '${n}'`))
);
const count = (needle) => arithmetic.split(needle).length - 1;
check(
  'each paper-derived panel states its formula with its working-paper section',
  // 03, 05, 06 → WP-02 §3; 01, 02 → WP-01 §2; 04 → WP-01 §3. Panel 07 is the engine's own use of the angle and cites no paper.
  count('WP-02 \u00A73') === 3 && count('WP-01 \u00A72') === 2 && count('WP-01 \u00A73') === 1,
  `WP-02 §3 ×${count('WP-02 \u00A73')}, WP-01 §2 ×${count('WP-01 \u00A72')}, WP-01 §3 ×${count('WP-01 \u00A73')}`
);
check(
  'every panel is rendered by the server before any script runs',
  (arithmetic.match(/class="lw lw-static"/g) || []).length === 3 && // three render loops, one per group
    arithmetic.includes('id="lab-copy"') &&
    (arithmetic.match(/reading: '/g) || []).length === 8
);
check(
  'arithmetic section publishes no figure in currency',
  !/[$€£]\s?\d/.test(arithmetic) && !/\b\d[\d,]*\s?(dollars|euros|pounds)\b/i.test(arithmetic)
);
check(
  'every research direction carries the result that would disprove it',
  (arithmetic.match(/class="rail__note"/g) || []).length === 10 &&
    (arithmetic.match(/It would be disproved/g) || []).length === 10
);
check(
  'arithmetic section keeps to the site vocabulary and publishes no stage',
  !/\b(claims?|evidence|evidentiary|assertions?|witness|arbitration|lineage|sufficiency)\b/i.test(arithmetic) &&
    !/\b(roadmap|beta|pilot|coming soon|in development|not yet built|phase \d)\b/i.test(arithmetic)
);

const technology = text('src/pages/technology.astro');
check('technology separates action reading from subject checks',
  technology.includes('Separate action readings') && technology.includes('action subject score') &&
  technology.includes('In words:') && technology.includes('WP-02 §7') && !technology.includes('confidence_interval'));
check('publications route provides current documents',
  text('src/pages/publications.astro').includes('/working-papers/WP-02.pdf') &&
  text('src/pages/publications.astro').includes('/working-papers/WP-02.pdf') &&
  !text('src/pages/publications.astro').includes('.docx'));

const investors = text('src/pages/investors.astro');
check(
  'investor page uses the new fundraising position',
  investors.includes('Self-funded so far. Raising a pre-seed round.') &&
    !investors.includes('pre-revenue') &&
    !investors.includes('sole proprietor') &&
    !investors.includes('public GitHub')
);

const useCasesPath = join(root, 'src/pages/use-cases.astro');
const hasUseCases = existsSync(useCasesPath);
check('use-cases page exists', hasUseCases);
const useCases = hasUseCases ? readFileSync(useCasesPath, 'utf8') : '';
check(
  'use-cases page includes the six current public use cases',
  [
    'Customer service AI',
    'Purchasing agents',
    'AI research and report writers',
    'Tools that react to news',
    'Publishing and outreach agents',
    'Record-keeping agents'
  ].every((label) => useCases.includes(label))
);
check(
  'use-cases page avoids excluded examples',
  !useCases.includes('emergency-room triage') &&
    !useCases.includes('CAC') &&
    !useCases.includes('customer logos') &&
    !useCases.includes('production-proven')
);

const sciencePath = join(root, 'src/pages/science.astro');
const hasScience = existsSync(sciencePath);
check('science page exists', hasScience);
const science = hasScience ? readFileSync(sciencePath, 'utf8') : '';
check('science separates subject similarity and directional interpretation',
  science.includes('a high cosine therefore does not establish agreement') &&
  science.includes('58') && science.includes('does not estimate deployment accuracy') &&
  science.includes('https://www.lanevector.com/research'));

check(
  'science route migration is documented in astro config',
  JSON.stringify(redirects) === JSON.stringify(expectedRedirects) &&
    astroConfig.includes("import redirects from './redirects.mjs';") &&
    /redirects:\s*redirects/.test(astroConfig)
);

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

// TV-QA-002: single shared support address definition, rendered in footer and home #contact
const srcFiles = walkFiles(join(root, 'src'));
const supportMatches = [];
for (const file of srcFiles) {
  const content = readFileSync(file, 'utf8');
  const hits = content.match(/support@intellmeai\.com/g);
  if (hits) supportMatches.push({ file: file.slice(root.length + 1).replace(/\\/g, '/'), count: hits.length });
}
const totalSupportDefs = supportMatches.reduce((sum, m) => sum + m.count, 0);
check(
  'support@intellmeai.com appears in src/ in exactly one shared definition',
  totalSupportDefs === 1 && supportMatches[0].file === 'src/lib/site-config.ts',
  JSON.stringify(supportMatches)
);

const siteConfig = text('src/lib/site-config.ts');
check(
  'site-config defines support mailto, solution mailto, and support prompt',
  siteConfig.includes("SUPPORT_EMAIL = 'support@intellmeai.com'") &&
    siteConfig.includes('SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`') &&
    siteConfig.includes('SOLUTION_CONTACT_MAILTO = `${SUPPORT_MAILTO}?subject=TruVector%20solution`') &&
    siteConfig.includes('what you were checking, what you expected, and what happened')
);
check(
  'footer includes shared support address, prompt, brandon@, security@, and Cookie preferences',
  footer.includes("from '../lib/site-config'") &&
    footer.includes('<a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>') &&
    footer.includes('{SUPPORT_INCLUDE_NOTE}') &&
    footer.includes('mailto:brandon@intellmeai.com') &&
    footer.includes('mailto:security@intellmeai.com') &&
    footer.includes('data-open-consent') &&
    footer.includes('Cookie preferences')
);
check(
  'home #contact includes shared support address and prompt while keeping Request materials and brandon@',
  home.includes("from '../lib/site-config'") &&
    home.includes('<a class="btn btn--secondary" href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>') &&
    home.includes('{SUPPORT_INCLUDE_NOTE}') &&
    home.includes('href="/investors#request">Request materials</a>') &&
    home.includes('mailto:brandon@intellmeai.com')
);

// TV-QA-001: Discuss a solution points to product contact, never /investors#request
const publications = text('src/pages/publications.astro');
for (const [label, body] of [
  ['technology', technology],
  ['science', science],
  ['publications', publications]
]) {
  check(
    `${label} "Discuss a solution" points to SOLUTION_CONTACT_MAILTO and not /investors#request`,
    body.includes("from '../lib/site-config'") &&
      body.includes('href={SOLUTION_CONTACT_MAILTO}>Discuss a solution</a>') &&
      !body.includes('href="/investors#request">Discuss a solution</a>')
  );
}

// TV-QA-005: PDF links are button-style, new tab with rel="noopener", and all five PDFs exist
const expectedPdfs = [
  'WP-01.pdf',
  'WP-02.pdf',
  'WP-03.pdf',
  'WP-04.pdf',
  'Validation-framework.pdf'
];
check(
  'all five working-paper PDFs exist in public/working-papers/',
  expectedPdfs.every((file) => existsSync(join(root, 'public/working-papers', file)))
);
const pubPdfTags = publications.match(/<a\b[^>]*href="\/working-papers\/[^"]+\.pdf"[^>]*>Read [^<]+ PDF<\/a>/g) || [];
check(
  'publications upgrades all five "Read ... PDF" links to button-style new-tab links with larger-screen note',
  pubPdfTags.length === 5 &&
    pubPdfTags.every(
      (tag) =>
        tag.includes('class="btn ') &&
        tag.includes('target="_blank"') &&
        tag.includes('rel="noopener"')
    ) &&
    publications.includes('reads best on a larger screen'),
  `found ${pubPdfTags.length} PDF buttons`
);

// TV-QA-003 + TV-QA-012: strict opt-in analytics, safe localStorage, zero inline gtag in HTML
const baseLayout = text('src/layouts/Base.astro');
const analyticsJs = text('public/analytics.js');
check(
  'layout and pages do not inline googletagmanager or gtag',
  !baseLayout.includes('googletagmanager.com') &&
    !baseLayout.includes('gtag(') &&
    srcFiles
      .filter((f) => f.endsWith('.astro'))
      .every((f) => {
        const s = readFileSync(f, 'utf8');
        return !s.includes('googletagmanager.com') && !s.includes('gtag(');
      })
);
check(
  'analytics.js wraps localStorage in try/catch, states default plainly, and keeps ad consent denied',
  analyticsJs.includes('function getStorage()') &&
    analyticsJs.includes('Measurement is off until you allow it.') &&
    analyticsJs.includes('Decline keeps Google Analytics off.') &&
    analyticsJs.includes("ad_storage: 'denied'") &&
    analyticsJs.includes("ad_user_data: 'denied'") &&
    analyticsJs.includes("ad_personalization: 'denied'") &&
    !analyticsJs.includes("region: EEA")
);

function runAnalyticsHarness({ initialStorage = {}, throwOnStorageGetter = false } = {}) {
  const store = new Map(Object.entries(initialStorage));
  const headScripts = [];
  const docListeners = new Map();
  const winListeners = new Map();
  let barNode = null;
  const cookiesSet = [];

  const body = {
    style: { paddingBottom: '' },
    appendChild(node) {
      barNode = node;
      return node;
    }
  };
  const head = {
    appendChild(node) {
      headScripts.push(node);
      return node;
    }
  };
  const documentMock = {
    readyState: 'complete',
    body,
    head,
    get cookie() {
      return '_ga=GA1.1.12345; _gid=GA1.1.67890';
    },
    set cookie(val) {
      cookiesSet.push(val);
    },
    createElement(tag) {
      const attrs = {};
      const listeners = {};
      const el = {
        tagName: tag.toUpperCase(),
        id: '',
        innerHTML: '',
        offsetHeight: 84,
        setAttribute(k, v) { attrs[k] = v; },
        getAttribute(k) { return attrs[k] ?? null; },
        addEventListener(type, fn) { listeners[type] = fn; },
        remove() { if (barNode === el) barNode = null; },
        querySelector() { return { focus() {} }; },
        _listeners: listeners
      };
      return el;
    },
    getElementById(id) {
      if (barNode && barNode.id === id) return barNode;
      return headScripts.find((s) => s.id === id) || null;
    },
    addEventListener(type, fn) {
      docListeners.set(type, fn);
    }
  };

  const windowMock = {
    location: { hostname: 'truvector.science' },
    addEventListener(type, fn) {
      winListeners.set(type, fn);
    }
  };
  if (throwOnStorageGetter) {
    Object.defineProperty(windowMock, 'localStorage', {
      get() {
        throw new Error('SecurityError: storage blocked');
      }
    });
  } else {
    windowMock.localStorage = {
      getItem(k) { return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { store.set(k, String(v)); }
    };
  }

  const sandbox = {
    window: windowMock,
    document: documentMock,
    Date
  };
  vm.runInNewContext(analyticsJs, sandbox, { filename: 'public/analytics.js' });

  function clickConsent(choice) {
    if (!barNode || !barNode._listeners.click) throw new Error('consent bar not open');
    barNode._listeners.click({
      target: {
        closest(sel) {
          if (sel === '[data-consent]') return { getAttribute: () => choice };
          return null;
        }
      }
    });
  }

  function clickOpenPreferences() {
    const fn = docListeners.get('click');
    if (!fn) throw new Error('document click listener missing');
    fn({
      preventDefault() {},
      target: {
        closest(sel) {
          if (sel === '[data-open-consent]') return {};
          return null;
        }
      }
    });
  }

  return {
    windowMock,
    headScripts,
    store,
    cookiesSet,
    getBar: () => barNode,
    body,
    clickConsent,
    clickOpenPreferences
  };
}

// 1) Fresh visitor: no script, no gtag, bar shown, body padded
{
  const h = runAnalyticsHarness();
  check(
    'fresh visitor loads zero Google scripts and defines no gtag before consent',
    h.headScripts.length === 0 &&
      h.windowMock.gtag === undefined &&
      h.getBar() !== null &&
      h.body.style.paddingBottom === '84px'
  );
  // Decline stores denied, removes bar, loads nothing
  h.clickConsent('denied');
  check(
    'choosing Decline stores denied, loads zero scripts, and removes the bar',
    h.store.get('intellme.consent') === 'denied' &&
      h.headScripts.length === 0 &&
      h.windowMock.gtag === undefined &&
      h.getBar() === null &&
      h.body.style.paddingBottom === ''
  );
}

// 2) Reload after Decline: no bar, no script
{
  const h = runAnalyticsHarness({ initialStorage: { 'intellme.consent': 'denied' } });
  check(
    'revisit after Decline stays quiet with no bar and zero Google scripts',
    h.headScripts.length === 0 && h.windowMock.gtag === undefined && h.getBar() === null
  );
  // Reopen preferences, then Allow -> loads GA with denied ad consent defaults
  h.clickOpenPreferences();
  check(
    'Cookie preferences reopens the bar showing current Declined setting',
    h.getBar() !== null && h.getBar().innerHTML.includes('Current setting: Declined.')
  );
  h.clickConsent('granted');
  const dataLayerCalls = Array.from(h.windowMock.dataLayer || []).map((a) => Array.from(a));
  const consentDefault = dataLayerCalls.find((c) => c[0] === 'consent' && c[1] === 'default');
  check(
    'choosing Allow loads gtag script with denied ad_* defaults and granted analytics_storage',
    h.headScripts.length === 1 &&
      h.headScripts[0].src === 'https://www.googletagmanager.com/gtag/js?id=G-V8HDM5XF8J' &&
      consentDefault &&
      consentDefault[2].ad_storage === 'denied' &&
      consentDefault[2].ad_user_data === 'denied' &&
      consentDefault[2].ad_personalization === 'denied' &&
      consentDefault[2].analytics_storage === 'granted'
  );
  // Reopen preferences and switch back to Decline -> disables GA and clears _ga cookies
  h.clickOpenPreferences();
  check(
    'reopening after Allow shows current Allowed setting',
    h.getBar() !== null && h.getBar().innerHTML.includes('Current setting: Allowed.')
  );
  h.clickConsent('denied');
  check(
    'switching from Allow to Decline sets ga-disable flag and clears _ga cookies',
    h.windowMock['ga-disable-G-V8HDM5XF8J'] === true &&
      h.cookiesSet.some((c) => c.startsWith('_ga=;'))
  );
}

// 3) Reload after Allow: loads GA immediately without showing bar
{
  const h = runAnalyticsHarness({ initialStorage: { 'intellme.consent': 'granted' } });
  check(
    'revisit after Allow loads GA and keeps the bar closed',
    h.headScripts.length === 1 && h.getBar() === null
  );
}

// 4) Throwing localStorage getter does not crash and loads zero scripts
{
  const h = runAnalyticsHarness({ throwOnStorageGetter: true });
  check(
    'blocked localStorage getter does not throw, shows bar, and loads zero scripts',
    h.headScripts.length === 0 && h.windowMock.gtag === undefined && h.getBar() !== null
  );
}

// 5) If dist/ has been built, verify no built HTML file inlines googletagmanager or gtag
const distDir = join(root, 'dist');
if (existsSync(distDir)) {
  const htmlFiles = walkFiles(distDir).filter((f) => f.endsWith('.html'));
  const offenders = htmlFiles.filter((f) => {
    const html = readFileSync(f, 'utf8');
    return html.includes('googletagmanager.com') || html.includes('gtag(');
  });
  check(
    'built HTML files in dist/ contain no inline googletagmanager or gtag loader',
    htmlFiles.length > 0 && offenders.length === 0,
    offenders.join(', ')
  );
}

if (failures) process.exit(1);
