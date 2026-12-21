import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode } from 'lucide-react';
import { triggerFileDownload } from '../storage/localDb';

interface QrCodeCardProps {
  title: string;
  subtitle: string;
  codeString: string;
  jsonContent: string;
  filename: string;
}

export const QrCodeCard: React.FC<QrCodeCardProps> = ({
  title,
  subtitle,
  codeString,
  jsonContent,
  filename,
}) => {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // If payload exceeds standard QR capacity (~1800 chars), encode a compact pointer
  // while keeping the full SABI-PACK / SABI-DONE string copyable and downloadable.
  const qrTarget =
    codeString.length <= 1850
      ? codeString
      : JSON.stringify({
          app: 'SabiSTEM',
          file: filename,
          checksum: codeString.split(':')[1] ?? 'pack',
          note: 'Share via Nearby Share / Bluetooth / USB',
        });

  useEffect(() => {
    let active = true;
    QRCode.toString(qrTarget, {
      type: 'svg',
      errorCorrectionLevel: 'L',
      margin: 1,
      width: 190,
      color: { dark: '#064E3B', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (active) setSvgMarkup(svg);
      })
      .catch(() => {
        if (active) setSvgMarkup('');
      });
    return () => {
      active = false;
    };
  }, [qrTarget]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeString);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-950">
            <QrCode className="h-4 w-4 text-emerald-700" />
            <span>{title}</span>
          </div>
          <p className="text-xs text-stone-600">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            triggerFileDownload(filename, jsonContent, 'application/json')
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
        >
          <Download className="h-3.5 w-3.5" /> {filename}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-[190px_1fr] sm:items-center">
        <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-white p-2.5">
          {svgMarkup ? (
            <div
              className="h-44 w-44 [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center text-xs text-stone-400">
              Generating QR...
            </div>
          )}
          <span className="mt-1 text-[10px] font-medium text-stone-500">
            {codeString.length <= 1850
              ? 'Full Offline Payload QR'
              : 'Manifest QR (Use .json / Code)'}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-700">
              Offline Sync Code ({codeString.slice(0, 9)})
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy Code
                </>
              )}
            </button>
          </div>
          <textarea
            readOnly
            rows={4}
            value={codeString}
            className="w-full rounded-xl border border-stone-300 bg-white p-2.5 font-mono text-[11px] text-stone-700"
          />
          <p className="text-[11px] text-stone-600">
            Zero internet required: Students scan the QR, paste this code, or receive{' '}
            <code>{filename}</code> via Bluetooth / Nearby Share / USB OTG.
          </p>
        </div>
      </div>
    </div>
  );
};
