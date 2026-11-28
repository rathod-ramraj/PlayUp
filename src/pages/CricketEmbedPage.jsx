import CookieShakaPlayer, { COOKIE_SHAKA_PRESETS } from '../components/players/CookieShakaPlayer';
import SonyLivEngPlayer from '../components/players/SonyLivEngPlayer';
import { usePageScope } from '../hooks/usePageScope';
import { useSeo } from '../hooks/useSeo';

const PAGE_TITLES = {
  eng: 'Star Sports 1 HD English',
  ssphd2: 'Star Sports 1 HD Hindi',
  sonyLivEng: 'Sony Liv English',
  sonyLivHin: 'Sony Sports Ten 3 Hindi',
  sonyLivtel: 'Sony Sports Ten 4 Telugu',
};

export default function CricketEmbedPage({ preset }) {
  const isSonyEng = preset === 'sonyLivEng';
  const variant = !isSonyEng && COOKIE_SHAKA_PRESETS[preset]?.variant === 'cyan' ? 'cyan' : 'red';
  const scopeBodyClass = variant === 'cyan' ? 'page-shaka-cyan-body' : 'page-shaka-red-body';
  const wrapperClass = variant === 'cyan' ? 'page-shaka-cyan' : 'page-shaka-red';
  const title = PAGE_TITLES[preset] || 'PlayUp Live';

  usePageScope(scopeBodyClass, title);
  useSeo({
    title: `${title} | PlayUp`,
    description: `Watch ${title} live sports stream in HD on PlayUp.`,
    canonicalPath: `/cricket/${preset}`,
    robots: 'noindex, follow',
  });

  return (
    <div className={wrapperClass}>
      {isSonyEng ? <SonyLivEngPlayer /> : <CookieShakaPlayer preset={preset} />}
    </div>
  );
}
