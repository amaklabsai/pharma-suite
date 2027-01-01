import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Free FSDA website and counter QR for UP pharmacies | DawaReady';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  const items = [
    'Form 20 / 21 Drug Licence & Premises',
    'Registered Pharmacist (Plain ID Display)',
    'Weekly Stock CSV + Bilingual Counter QR',
  ];

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          backgroundColor: '#0b4fd6',
          backgroundImage: 'linear-gradient(135deg, #0b4fd6 0%, #1351d8 60%, #093da6 100%)',
          color: '#ffffff',
          padding: '56px 64px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
              borderRadius: '999px',
              padding: '10px 22px',
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '-0.02em',
            }}
          >
            DawaReady
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: 'rgba(255, 255, 255, 0.88)' }}>
            Uttar Pradesh Retail &amp; Hospital Pharmacies
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 58,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              maxWidth: '980px',
            }}
          >
            Free FSDA Website &amp; Counter QR for UP Pharmacies
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
            {items.map((label) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: 28, color: 'rgba(255, 255, 255, 0.94)' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '999px',
                    backgroundColor: '#ffffff',
                    color: '#0b4fd6',
                    fontSize: 20,
                    fontWeight: 800,
                  }}
                >
                  ✓
                </div>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255, 255, 255, 0.22)',
            paddingTop: '22px',
            fontSize: 24,
            color: 'rgba(255, 255, 255, 0.9)',
          }}
        >
          <span>dawaready.com/free-fsda-website</span>
          <span style={{ fontWeight: 700, color: '#ffffff' }}>Starter Plan ₹0 • Zero Trackers</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
