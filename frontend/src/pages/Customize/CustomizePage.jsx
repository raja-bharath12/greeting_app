import GreetingEditor from '../../components/GreetingEditor/GreetingEditor';

export default function CustomizePage() {
  return (
    <div className="wishora-shell py-6 sm:py-8 lg:py-10">
      <div className="mb-6 sm:mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">
            Advanced Theme & Greeting Studio
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">
            Design & Personalise Your Experience
          </h1>
        </div>
      </div>
      <GreetingEditor />
    </div>
  );
}
