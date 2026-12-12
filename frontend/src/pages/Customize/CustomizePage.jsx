import { useSearchParams } from 'react-router-dom';
import GreetingEditor from '../../components/GreetingEditor/GreetingEditor';

export default function CustomizePage() {
  const [searchParams] = useSearchParams();
  const isFinalStep = Number(searchParams.get('step') || '1') === 7;

  return (
    <div
      className={`wishora-shell ${
        isFinalStep ? 'py-6 sm:py-8 lg:py-10' : 'py-4 md:py-3'
      }`}
    >
      <GreetingEditor />
    </div>
  );
}
