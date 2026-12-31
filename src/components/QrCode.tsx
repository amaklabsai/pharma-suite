'use client';

import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import { DownloadSimple } from '@phosphor-icons/react';
import { cx } from './ui';

const DARK = '#15181e';
/** Scanners need this much white around the code, counted in its own squares. */
const BORDER = 4;

export function save(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
}

/** The code as one SVG path. Null when the text is too long for any code. */
function draw(text: string) {
  try {
    // At level Q a quarter of it can be worn or covered and it still scans, which a sign on a counter needs.
    const { size, data } = QRCode.create(text, { errorCorrectionLevel: 'Q' }).modules;
    let path = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const from = x;
        while (x < size && data[y * size + x]) x++;
        if (x > from) path += `M${from} ${y}h${x - from}v1h${from - x}z`;
      }
    }
    return { size, path };
  } catch {
    return null;
  }
}

/** Drawn with the page and not after it, so a sign printed at once is never missing its code. */
export function QrCode({ value, className, downloads = false }: { value: string; className?: string; downloads?: boolean }) {
  const target = value.trim();
  const code = useMemo(() => (target ? draw(target) : null), [target]);

  const downloadPng = async () =>
    save(await QRCode.toDataURL(target, { errorCorrectionLevel: 'Q', color: { dark: DARK, light: '#ffffff' }, width: 1024, margin: BORDER }), 'counter-qr.png');
  const downloadSvg = () => {
    if (!code) return;
    const side = code.size + BORDER * 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="${-BORDER} ${-BORDER} ${side} ${side}" shape-rendering="crispEdges"><path fill="#ffffff" d="M${-BORDER} ${-BORDER}h${side}v${side}h${-side}z"/><path fill="${DARK}" d="${code.path}"/></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    save(url, 'counter-qr.svg');
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className={cx('aspect-square', className)}>
        {code ? (
          <svg role="img" aria-label={`QR code that opens ${target}`} viewBox={`0 0 ${code.size} ${code.size}`} shapeRendering="crispEdges" className="block size-full">
            <path fill={DARK} d={code.path} />
          </svg>
        ) : (
          <div className="flex size-full items-center justify-center rounded-control bg-tint p-4 text-center text-[0.9375rem] text-muted">
            {target ? 'This address is too long for a QR code.' : 'Add a website address to make the QR code.'}
          </div>
        )}
      </div>
      {downloads && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn btn-soft btn-sm" onClick={downloadPng} disabled={!code}>
            <DownloadSimple size={18} aria-hidden="true" /> PNG
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={downloadSvg} disabled={!code}>
            <DownloadSimple size={18} aria-hidden="true" /> SVG for printing
          </button>
        </div>
      )}
    </div>
  );
}
