import QRCode from 'qrcode';

/**
 * Generates an in-memory PNG QR code buffer encoding the full private tracking URL.
 * Never writes files to Render's ephemeral disk.
 *
 * @param {string} trackingUrl
 * @param {number} [size=320]
 * @returns {Promise<Buffer>}
 */
export async function generateQrPngBuffer(trackingUrl, size = 320) {
  const clamped = Math.min(1024, Math.max(128, Number(size) || 320));
  return QRCode.toBuffer(trackingUrl, {
    type: 'png',
    width: clamped,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#056839',
      light: '#ffffff',
    },
  });
}
