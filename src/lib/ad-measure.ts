import { APP_URL, BUSINESS } from './business';

/**
 * Tells Meta when its ads bring someone who starts a pharmacy. Nothing loads, and nothing is sent, unless the person came from
 * Facebook or Instagram and said yes. Use it only on our own pages: a pharmacy's page promises its customers no trackers.
 */

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue: unknown[][]; push: Fbq; loaded: boolean; version: string; disablePushState: boolean };
type MetaWindow = Window & { fbq?: Fbq; _fbq?: Fbq };

const KEY = 'dawaready:meta-ads';
/** Meta's own cookies last as long. After that we ask again. */
export const ANSWER_DAYS = 90;

/** Off until there is a dataset ID, and off on every address but the real one. */
const isOn = () => BUSINESS.metaPixel !== '' && window.location.origin === APP_URL;

export function getAnswer(): 'yes' | 'no' | null {
  try {
    const [answer, at] = (window.localStorage.getItem(KEY) ?? '').split(' ');
    const fresh = Date.now() - Number(at) < ANSWER_DAYS * 86_400_000;
    return fresh && (answer === 'yes' || answer === 'no') ? answer : null;
  } catch {
    return null;
  }
}

/** False when the browser would not keep it. */
export function saveAnswer(answer: 'yes' | 'no'): boolean {
  try {
    window.localStorage.setItem(KEY, `${answer} ${Date.now()}`);
    return true;
  } catch {
    return false;
  }
}

/** Meta adds fbclid to links in its apps. The other is for links you write yourself: ?utm_source=meta */
export function shouldAsk() {
  const from = new URLSearchParams(window.location.search);
  const fromMeta = from.has('fbclid') || /^(meta|facebook|fb|instagram|ig)$/i.test(from.get('utm_source') ?? '');
  return isOn() && fromMeta && getAnswer() === null;
}

/** Loads Meta's script if the person agreed. */
export function loadMeta(): Fbq | null {
  if (!isOn() || getAnswer() !== 'yes') return null;
  const w = window as MetaWindow;
  if (w.fbq) return w.fbq;

  // Calls wait in a queue until the script is here.
  const fbq = ((...args: unknown[]) => (fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args))) as Fbq;
  Object.assign(fbq, { queue: [], push: fbq, loaded: true, version: '2.0' });
  // Left alone, the script reports every later page and button press, in the dashboard too. Both must be set before it starts.
  fbq.disablePushState = true;
  fbq('set', 'autoConfig', false, BUSINESS.metaPixel);
  fbq('init', BUSINESS.metaPixel);
  w.fbq = w._fbq = fbq;

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.append(script);
  return fbq;
}

/** Send no details with either: not the pharmacy's name, its address or anyone's email. */
export const reportVisit = () => loadMeta()?.('track', 'PageView');
export const reportStart = () => loadMeta()?.('track', 'Lead');

/** Stops it at once and removes what Meta's script kept in this browser. */
export function stopMeta() {
  (window as MetaWindow).fbq?.('consent', 'revoke');
  for (const name of ['_fbp', '_fbc'])
    for (const domain of ['', `; domain=.${window.location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
}
