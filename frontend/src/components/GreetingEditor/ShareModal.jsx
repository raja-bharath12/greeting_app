import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Copy, Check, ExternalLink, Share2, X, Mail, Download, Send, Sparkles, Lock, Unlock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { wishoraApi } from '../../services/api';
import DownloadKeepsakeModal from './DownloadKeepsakeModal';

export default function ShareModal({ greeting, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [passwordProtected, setPasswordProtected] = useState(Boolean(greeting?.sharedLink?.passwordProtected));
  const [pwdFormOpen, setPwdFormOpen] = useState(false);
  const [pwdDraft, setPwdDraft] = useState('');
  const [pwdShow, setPwdShow] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const slug = greeting?.sharedLink?.slug;
  const shareUrl = slug ? `${window.location.origin}/g/${slug}` : window.location.origin;
  const ogShareUrl = slug ? `${window.location.origin}/share/${slug}` : shareUrl;
  const previewCardUrl = slug ? `/api/public/greetings/${slug}/preview-card.png` : null;
  const inviteText = `Hey ${greeting.recipientName}, I crafted a special ${greeting.occasionName || 'celebration'} greeting just for you! Open your surprise here: ${shareUrl}`;
  const socialInviteText = `Hey ${greeting.recipientName}, I crafted a special ${greeting.occasionName || 'celebration'} greeting just for you! Open your surprise here: ${ogShareUrl}`;

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, { width: 240, margin: 2 }).then(setQrDataUrl).catch(() => {});
  }, [shareUrl]);

  const copyLink = async (urlToCopy = shareUrl) => {
    await navigator.clipboard.writeText(urlToCopy);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyInvite = async () => {
    await navigator.clipboard.writeText(inviteText);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const nativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `Surprise for ${greeting.recipientName}`,
        text: inviteText,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `greeting-qr-${slug || 'link'}.png`;
    a.click();
  };

  const saveLinkPassword = async (enable) => {
    if (!greeting?.id) return;
    if (enable && !pwdDraft.trim()) {
      setPwdErr('Please enter a password to enable protection.');
      return;
    }
    setPwdBusy(true);
    setPwdErr('');
    setPwdMsg('');
    try {
      const updated = await wishoraApi.updateLinkPassword(greeting.id, {
        enabled: enable,
        password: enable ? pwdDraft.trim() : '',
      });
      setPasswordProtected(Boolean(updated?.sharedLink?.passwordProtected));
      setPwdFormOpen(false);
      setPwdDraft('');
      setPwdMsg(enable ? 'Password enabled — passcode required to open this link.' : 'Password disabled — link is now open.');
    } catch (err) {
      setPwdErr(err?.response?.data?.message || 'Could not update link password.');
    } finally {
      setPwdBusy(false);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(socialInviteText)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(ogShareUrl)}&text=${encodeURIComponent(
    `A ${greeting.occasionName || 'special'} surprise for ${greeting.recipientName}!`
  )}`;
  const emailUrl = `mailto:?subject=${encodeURIComponent(
    `A ${greeting.occasionName || 'Special'} Surprise for ${greeting.recipientName}`
  )}&body=${encodeURIComponent(inviteText)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl border border-white/15 bg-slate-950 p-4 sm:p-6 text-white shadow-2xl space-y-4 my-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
            Live & Ready to Send!
          </span>
          <h3 className="mt-2 font-serif text-2xl font-bold">Send to {greeting.recipientName}</h3>
          <p className="mt-1 text-xs text-slate-400">
            Anyone with this link can unwrap the full experience instantly — no account required.
          </p>
        </div>

        {/* Dynamic Open Graph Social Card Preview */}
        {previewCardUrl && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                <Sparkles className="h-3 w-3" /> Social Link Preview Card (PNG)
              </span>
              <button
                type="button"
                onClick={() => copyLink(ogShareUrl)}
                className="text-[10px] underline hover:text-amber-300"
              >
                Copy Rich OG Link (/share/{slug})
              </button>
            </div>
            <img
              src={previewCardUrl}
              alt="Social share preview"
              className="w-full rounded-xl border border-white/10 aspect-[1200/630] object-cover"
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-12 items-center">
          {qrDataUrl && (
            <div className="sm:col-span-5 flex flex-col items-center gap-1.5">
              <div className="rounded-2xl bg-white p-2.5">
                <img src={qrDataUrl} alt="Greeting QR Code" className="h-32 w-32" />
              </div>
              <button
                type="button"
                onClick={downloadQr}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-amber-300"
              >
                <Download className="h-3.5 w-3.5" /> Download QR
              </button>
            </div>
          )}

          <div className={qrDataUrl ? 'sm:col-span-7 space-y-2.5' : 'sm:col-span-12 space-y-2.5'}>
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 p-2">
              <input
                readOnly
                value={shareUrl}
                onClick={(e) => e.target.select()}
                className="flex-1 bg-transparent px-2 text-xs text-amber-200 focus:outline-none min-w-0"
              />
              <button
                type="button"
                onClick={() => copyLink(shareUrl)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 shrink-0"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink ? 'Copied' : 'Copy'}
              </button>
            </div>

            <button
              type="button"
              onClick={copyInvite}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedInvite ? 'Copied Invite + Link!' : 'Copy Ready-to-Send Invite'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Share2 className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Send className="h-3.5 w-3.5" /> Telegram
              </a>
              <a
                href={emailUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold hover:bg-white/10"
              >
                <Mail className="h-3.5 w-3.5" /> Email
              </a>
              <Link
                to={`/g/${slug}`}
                target="_blank"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-slate-950 px-3 py-2 text-xs font-bold hover:opacity-90"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open Link
              </Link>
            </div>

            {typeof navigator !== 'undefined' && navigator.share && (
              <button
                type="button"
                onClick={nativeShare}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 py-2 text-xs font-bold text-white shadow-glow"
              >
                <Share2 className="h-3.5 w-3.5" /> Share via Device Apps
              </button>
            )}

            {greeting?.id && (
              <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {passwordProtected ? (
                      <Lock className="h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-emerald-300" />
                    )}
                    {passwordProtected ? 'Password Protected' : 'Link Password: Off'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {passwordProtected && !pwdFormOpen && (
                      <button
                        type="button"
                        disabled={pwdBusy}
                        onClick={() => {
                          setPwdErr('');
                          setPwdMsg('');
                          setPwdFormOpen(true);
                        }}
                        className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/10"
                      >
                        Change
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={pwdBusy}
                      onClick={() => {
                        setPwdErr('');
                        setPwdMsg('');
                        if (passwordProtected) {
                          saveLinkPassword(false);
                        } else {
                          setPwdFormOpen((o) => !o);
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                        passwordProtected
                          ? 'bg-amber-400 text-slate-950 hover:opacity-90'
                          : 'border border-amber-400/50 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25'
                      }`}
                    >
                      {pwdBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                      {passwordProtected ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>

                {pwdFormOpen && (
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <input
                        type={pwdShow ? 'text' : 'password'}
                        value={pwdDraft}
                        onChange={(e) => setPwdDraft(e.target.value)}
                        placeholder="Set link password"
                        className="w-full rounded-lg border border-amber-400/40 bg-black/40 px-2.5 py-1.5 pr-8 text-xs text-white focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => setPwdShow((s) => !s)}
                        aria-label={pwdShow ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-300"
                      >
                        {pwdShow ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={pwdBusy}
                      onClick={() => saveLinkPassword(true)}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:opacity-90 disabled:opacity-50"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPwdFormOpen(false);
                        setPwdDraft('');
                        setPwdErr('');
                      }}
                      className="rounded-lg border border-white/15 px-2 py-1.5 text-[11px] text-slate-300 hover:bg-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {pwdErr && <p className="text-[11px] text-rose-300">{pwdErr}</p>}
                {pwdMsg && <p className="text-[11px] text-emerald-300">{pwdMsg}</p>}
              </div>
            )}

            <button
              type="button"
              onClick={() => setDownloadOpen(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-400/20"
            >
              <Download className="h-3.5 w-3.5" /> Download Offline Keepsake (.html / .mp4 / .pdf / .png)
            </button>
          </div>
        </div>
      </div>

      <DownloadKeepsakeModal
        open={downloadOpen}
        onClose={() => setDownloadOpen(false)}
        greeting={greeting}
        preferOwnerEndpoint
      />
    </div>
  );
}
