import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import GreetingExperiencePlayer from '../../components/Animations/GreetingExperiencePlayer';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';

export default function PreviewPage() {
  const { draft } = useGreetingDraft();
  const previewGreeting = {
    ...draft,
    musicAudioUrl: draft.customMusicUrl || draft.musicAudioUrl,
    musicTitle: draft.customMusicUrl ? (draft.customMusicTitle || 'Custom Soundtrack') : draft.musicTitle,
    themeConfigJson: draft.customThemeConfigJson || draft.themeConfigJson,
  };

  return (
    <div className="wishora-shell py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/customize" className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Editor
        </Link>
        <span className="text-xs text-slate-400">Draft Preview Mode</span>
      </div>
      <GreetingExperiencePlayer greeting={previewGreeting} />
    </div>
  );
}
