import WillowPlayer from '../components/players/WillowPlayer';
import { usePageScope } from '../hooks/usePageScope';
import { useSeo } from '../hooks/useSeo';

export default function WillowPage() {
  usePageScope('page-willow-body', 'Willow Cricket Live HD Stream | PlayUp');
  useSeo({
    title: 'Willow Cricket Live HD Stream | PlayUp',
    description:
      'Watch official Willow Cricket 1, 2 & 3 live HD streams and international cricket tournaments online on PlayUp.',
    canonicalPath: '/cricket/willow',
  });
  return (
    <div className="page-willow">
      <WillowPlayer />
    </div>
  );
}
