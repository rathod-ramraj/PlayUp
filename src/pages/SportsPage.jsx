import { useSearchParams } from 'react-router-dom';
import SportsChannelPlayer from '../components/players/SportsChannelPlayer';
import { usePageScope } from '../hooks/usePageScope';
import { useSeo } from '../hooks/useSeo';

export default function SportsPage() {
  const [searchParams] = useSearchParams();
  const chKey = searchParams.get('id') || 'directory';

  usePageScope('page-sports-body', 'Star Sports & Sony Sports HD Live Channels | PlayUp');
  useSeo({
    title: 'Star Sports & Sony Sports HD Live Channels | PlayUp',
    description:
      'Watch Star Sports 1 HD, Star Sports Hindi, and Sony Sports Ten HD 24/7 live channels online for free on PlayUp.',
    canonicalPath: '/cricket/sports',
  });
  return (
    <div className="page-sports">
      <SportsChannelPlayer key={chKey} />
    </div>
  );
}
