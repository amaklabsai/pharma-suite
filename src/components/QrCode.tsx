'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { DownloadSimple } from '@phosphor-icons/react';
import { cx } from './ui';

const COLOR = { dark: '#15181e', light: '#ffffff' };

export function save(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
}

export function QrCode({ value, className, downloads = false }: { value: string; className?: string; downloads?: boolean }) {
  const [svg, setSvg] = useState('');
  const [error, setError] = useState(false);
  const target = value.trim();

  useEffect(() => {
    let active = true;
    if (!target) {
      setSvg('');
      return;
    }
    QRCode.toString(target, { type: 'svg', margin: 0, color: COLOR })
      .then((markup) => {
        if (!active) return;
        setSvg(markup);
        setError(false);
      })
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, [target]);

  const downloadPng = async () => save(await QRCode.toDataURL(target, { width: 1024, margin: 2, color: COLOR }), 'counter-qr.png');
  const downloadSvg = () => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    save(url, 'counter-qr.svg');
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className={cx('aspect-square', className)}>
        {svg && !error ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt={`QR code that opens ${target}`} className="size-full" />
        ) : (
          <div className="flex size-full items-center justify-center rounded-control bg-tint p-4 text-center text-[0.9375rem] text-muted">
            {error ? 'This address is too long for a QR code.' : target ? '' : 'Add a website address to make the QR code.'}
          </div>
        )}
      </div>
      {downloads && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn btn-soft btn-sm" onClick={downloadPng} disabled={!svg}>
            <DownloadSimple size={18} aria-hidden="true" /> PNG
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={downloadSvg} disabled={!svg}>
            <DownloadSimple size={18} aria-hidden="true" /> SVG for printing
          </button>
        </div>
      )}
    </div>
  );
}
