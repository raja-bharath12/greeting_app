import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CalendarPlus, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { wishoraApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';
import { downloadCalendarIcs } from '../../utils/themeUtils';

function computeLocalCountdown(dateStr, remindDaysBefore) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { daysUntil: 999, reminderActive: false };

  let next = new Date(today.getFullYear(), parsed.getMonth(), parsed.getDate());
  if (next < today) {
    next = new Date(today.getFullYear() + 1, parsed.getMonth(), parsed.getDate());
  }
  const daysUntil = Math.round((next - today) / 86400000);
  return { daysUntil, reminderActive: daysUntil <= (Number(remindDaysBefore) || 3) };
}

export default function RemindersPage() {
  const { user } = useAuth();
  const { updateDraft } = useGreetingDraft();
  const navigate = useNavigate();

  const [occasions, setOccasions] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    personName: '',
    relationship: 'Best Friend',
    occasionName: 'Birthday',
    celebrationDate: '',
    remindDaysBefore: 3,
    notes: '',
  });

  const loadItems = async () => {
    setLoading(true);
    if (user) {
      try {
        const res = await wishoraApi.getReminders();
        setItems(res);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const raw = JSON.parse(localStorage.getItem('wishora_local_reminders') || '[]');
      const computed = (Array.isArray(raw) ? raw : [])
        .map((r) => ({ ...r, ...computeLocalCountdown(r.celebrationDate, r.remindDaysBefore) }))
        .sort((a, b) => a.daysUntil - b.daysUntil);
      setItems(computed);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    wishoraApi.getOccasions().then(setOccasions).catch(() => {});
  }, []);

  useEffect(() => {
    loadItems();
  }, [user]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.personName.trim() || !form.celebrationDate) return;

    if (user) {
      await wishoraApi.createReminder({
        ...form,
        remindDaysBefore: Number(form.remindDaysBefore) || 3,
      });
      setForm({ ...form, personName: '', notes: '' });
      loadItems();
      return;
    }

    const existing = JSON.parse(localStorage.getItem('wishora_local_reminders') || '[]');
    const created = {
      id: Date.now(),
      ...form,
      remindDaysBefore: Number(form.remindDaysBefore) || 3,
    };
    localStorage.setItem('wishora_local_reminders', JSON.stringify([...existing, created]));
    setForm({ ...form, personName: '', notes: '' });
    loadItems();
  };

  const handleDelete = async (id) => {
    if (user) {
      await wishoraApi.deleteReminder(id);
      loadItems();
      return;
    }
    const existing = JSON.parse(localStorage.getItem('wishora_local_reminders') || '[]');
    localStorage.setItem(
      'wishora_local_reminders',
      JSON.stringify(existing.filter((x) => x.id !== id))
    );
    loadItems();
  };

  const craftGreetingFor = async (item) => {
    const matchedOcc = occasions.find(
      (o) => o.name.toLowerCase() === item.occasionName.toLowerCase()
    );
    let themePatch = {};
    if (matchedOcc) {
      try {
        const themes = await wishoraApi.getThemes({ occasionId: matchedOcc.id });
        if (themes.length > 0) {
          themePatch = {
            occasionId: matchedOcc.id,
            occasionSlug: matchedOcc.slug,
            occasionName: matchedOcc.name,
            themeId: themes[0].id,
            themeName: themes[0].name,
            themeConfigJson: themes[0].configJson,
            customThemeConfigJson: '',
          };
        }
      } catch {
        // ignore
      }
    }

    updateDraft({
      id: null,
      ...themePatch,
      occasionName: matchedOcc?.name || item.occasionName,
      recipientName: item.personName,
      relationship: item.relationship || 'Loved One',
      message: '',
    });
    navigate('/customize');
  };

  const activeAlerts = items.filter((i) => i.reminderActive);

  return (
    <div className="wishora-shell py-8 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">
            Important Dates & Smart Reminders
          </p>
          <h1 className="mt-1 font-serif text-4xl font-bold">Never Miss a Special Milestone</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Save birthdays, anniversaries, and family dates — craft an AI-styled greeting link in one click when the date arrives.
          </p>
        </div>
      </div>

      {activeAlerts.length > 0 && (
        <div className="rounded-3xl border border-amber-400/40 bg-amber-400/10 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-400">
            <Bell className="h-4 w-4 animate-bounce" /> {activeAlerts.length} Upcoming Celebration(s) Ready to Prepare!
          </div>
          <div className="flex flex-wrap gap-2">
            {activeAlerts.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => craftGreetingFor(a)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:opacity-90"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {a.personName}&apos;s {a.occasionName} ({a.daysUntil === 0 ? 'Today!' : `in ${a.daysUntil}d`})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Add Important Date Form */}
        <form onSubmit={handleAdd} className="lg:col-span-4 glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold">Add Important Date</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Person&apos;s Name *</label>
            <input
              required
              value={form.personName}
              onChange={(e) => setForm({ ...form, personName: e.target.value })}
              placeholder="e.g., Amma, Priya, Rahul"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Occasion</label>
              <select
                value={form.occasionName}
                onChange={(e) => setForm({ ...form, occasionName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
              >
                {(occasions.length > 0 ? occasions.map((o) => o.name) : ['Birthday', 'Anniversary', 'Wedding', 'Diwali', 'Pongal']).map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Relationship</label>
              <input
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                placeholder="Mother, Friend..."
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Date *</label>
              <input
                required
                type="date"
                value={form.celebrationDate}
                onChange={(e) => setForm({ ...form, celebrationDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Remind Days Before</label>
              <input
                type="number"
                min="0"
                max="30"
                value={form.remindDaysBefore}
                onChange={(e) => setForm({ ...form, remindDaysBefore: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Gift / Message Idea Note</label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g., Include our 2022 trip photos"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-white/5 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-slate-950 hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> Save Celebration Date
          </button>
        </form>

        {/* Upcoming Dates List */}
        <div className="lg:col-span-8 space-y-4">
          {loading ? (
            <div className="h-48 animate-pulse rounded-3xl bg-white/5" />
          ) : items.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center space-y-2">
              <Sparkles className="mx-auto h-8 w-8 text-amber-400" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No celebration dates saved yet. Add your first birthday or anniversary on the left!
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <div key={item.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 font-semibold text-amber-400">
                        {item.occasionName}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          item.reminderActive
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        {item.daysUntil === 0 ? 'Today!' : `In ${item.daysUntil} days`}
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif text-xl font-bold">{item.personName}</h3>
                    <p className="text-xs text-slate-400">
                      {item.relationship ? `${item.relationship} • ` : ''}
                      {item.celebrationDate}
                    </p>
                    {item.notes && <p className="mt-2 text-xs opacity-80">{item.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => craftGreetingFor(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 dark:bg-white py-2 text-xs font-bold text-white dark:text-slate-950"
                    >
                      <Wand2 className="h-3.5 w-3.5" /> Craft Greeting
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCalendarIcs({
                          title: `${item.personName}'s ${item.occasionName}`,
                          description: item.notes || `Craft a greeting for ${item.personName}`,
                          startIso: `${item.celebrationDate}T09:00:00`,
                          url: `${window.location.origin}/customize`,
                        })
                      }
                      className="rounded-xl border border-white/15 p-2 text-amber-400 hover:bg-white/10"
                      title="Export .ics Calendar Reminder"
                    >
                      <CalendarPlus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded-xl border border-rose-500/30 p-2 text-rose-400 hover:bg-rose-500/10"
                      title="Remove reminder"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
