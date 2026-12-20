import { useEffect, useState } from 'react';
import { Calendar, CalendarPlus, Check, MapPin, Users } from 'lucide-react';
import confetti from 'canvas-confetti';
import { downloadCalendarIcs } from '../../utils/themeUtils';
import { wishoraApi } from '../../services/api';
import { playSparkleChime } from '../../utils/soundEffects';

export default function EventRsvpCard({
  eventConfig,
  greeting,
  safePalette,
  accent,
  defaultGuestName = '',
}) {
  const [rsvps, setRsvps] = useState(() => greeting.rsvps || []);
  const [guestName, setGuestName] = useState(defaultGuestName || greeting.recipientName || '');
  const [attending, setAttending] = useState('YES');
  const [guestCount, setGuestCount] = useState(1);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    if (defaultGuestName) {
      setGuestName(defaultGuestName);
    }
  }, [defaultGuestName]);

  if (!eventConfig || (!eventConfig.rsvpEnabled && !eventConfig.venueName && !eventConfig.eventDate)) {
    return null;
  }

  const handleRsvp = async (e) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    if (!greeting.slug) {
      setRsvps((prev) => [
        { id: Date.now(), guestName: guestName.trim(), attending, guestCount: Number(guestCount) || 1, note },
        ...prev,
      ]);
      setSubmittedMsg('Preview RSVP recorded!');
      playSparkleChime(1);
      return;
    }

    setSubmitting(true);
    try {
      const saved = await wishoraApi.submitRsvp(greeting.slug, {
        guestName: guestName.trim(),
        attending,
        guestCount: Number(guestCount) || 1,
        note: note.trim() || null,
      });
      setRsvps((prev) => [saved, ...prev]);
      setNote('');
      setSubmittedMsg(`RSVP confirmed for ${saved.guestName}!`);
      if (attending === 'YES') {
        playSparkleChime(1);
        confetti({ particleCount: 45, spread: 70, origin: { y: 0.7 }, colors: [accent, '#ffffff'] });
      }
    } catch {
      setSubmittedMsg('Could not submit RSVP right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalConfirmedGuests = rsvps
    .filter((r) => r.attending === 'YES')
    .reduce((acc, r) => acc + (r.guestCount || 1), 0);

  return (
    <div
      className="mx-auto max-w-xl rounded-2xl border p-5 text-left font-sans backdrop-blur-[2px] space-y-4"
      style={{
        background: safePalette.safeSurface,
        borderColor: safePalette.safeBorder,
        color: safePalette.primaryText,
        textShadow: safePalette.textShadow,
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: accent }}>
            Celebration Details & RSVP
          </p>
          <h3 className="mt-1 text-lg font-bold">
            {eventConfig.eventTitle || `${greeting.occasionName} Celebration`}
          </h3>
        </div>
        {eventConfig.eventDate && (
          <button
            type="button"
            onClick={() =>
              downloadCalendarIcs({
                title: eventConfig.eventTitle || `${greeting.occasionName} — ${greeting.recipientName}`,
                description: greeting.message,
                startIso: eventConfig.eventDate,
                location: [eventConfig.venueName, eventConfig.venueAddress].filter(Boolean).join(', '),
                url: window.location.href,
              })
            }
            className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-semibold hover:opacity-85"
            style={{ borderColor: `${accent}66`, color: accent }}
          >
            <CalendarPlus className="h-3.5 w-3.5" /> Add to Calendar
          </button>
        )}
      </div>

      <div className="grid gap-2 text-xs opacity-90 sm:grid-cols-2">
        {eventConfig.eventDate && (
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0" style={{ color: accent }} />
            <span>{new Date(eventConfig.eventDate).toLocaleString()}</span>
          </div>
        )}
        {(eventConfig.venueName || eventConfig.venueAddress) && (
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5" style={{ color: accent }} />
            <div>
              {eventConfig.venueName && <p className="font-semibold">{eventConfig.venueName}</p>}
              {eventConfig.venueAddress && <p className="opacity-75">{eventConfig.venueAddress}</p>}
              {eventConfig.mapUrl && (
                <a
                  href={eventConfig.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold"
                  style={{ color: accent }}
                >
                  Open in Maps
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {eventConfig.rsvpEnabled && (
        <form onSubmit={handleRsvp} className="space-y-2.5 border-t border-white/10 pt-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Will you attend?</span>
            <span className="inline-flex items-center gap-1 opacity-80">
              <Users className="h-3.5 w-3.5" style={{ color: accent }} /> {totalConfirmedGuests} confirmed
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your Name"
              className={`rounded-xl border px-3 py-2 text-xs ${
                safePalette.lightBg ? 'border-slate-300 bg-white text-slate-900' : 'border-white/15 bg-white/10 text-white'
              }`}
            />
            <select
              value={attending}
              onChange={(e) => setAttending(e.target.value)}
              className={`rounded-xl border px-3 py-2 text-xs ${
                safePalette.lightBg ? 'border-slate-300 bg-white text-slate-900' : 'border-white/15 bg-slate-900 text-white'
              }`}
            >
              <option value="YES">Joyfully Attending</option>
              <option value="MAYBE">Maybe / Tentative</option>
              <option value="NO">Sending Love from Afar</option>
            </select>
            <input
              type="number"
              min="1"
              max="25"
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              placeholder="Guests"
              className={`rounded-xl border px-3 py-2 text-xs ${
                safePalette.lightBg ? 'border-slate-300 bg-white text-slate-900' : 'border-white/15 bg-white/10 text-white'
              }`}
            />
          </div>

          <div className="flex gap-2">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Dietary note or wishes for the hosts..."
              className={`flex-1 rounded-xl border px-3 py-2 text-xs ${
                safePalette.lightBg ? 'border-slate-300 bg-white text-slate-900' : 'border-white/15 bg-white/10 text-white'
              }`}
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold text-slate-950"
              style={{ background: accent }}
            >
              <Check className="h-3.5 w-3.5" /> RSVP
            </button>
          </div>
          {submittedMsg && (
            <p className="text-xs font-semibold" style={{ color: accent }}>
              {submittedMsg}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
