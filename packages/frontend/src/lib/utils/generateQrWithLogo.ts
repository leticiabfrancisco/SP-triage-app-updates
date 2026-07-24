import QRCode from 'qrcode';

const QR_SIZE = 300;
const LOGO_SIZE = Math.round(QR_SIZE * 0.2); // 60px — keeps QR scannable

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function generateQrWithLogo(url: string): Promise<string> {
  const canvas = document.createElement('canvas');
  await QRCode.toCanvas(canvas, url, { margin: 2, width: QR_SIZE });

  const logo = await loadImage('/planet-logo.svg');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const x = (canvas.width - LOGO_SIZE) / 2;
    const y = (canvas.height - LOGO_SIZE) / 2;

    // White backing square so logo is legible on the QR pattern
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 4, y - 4, LOGO_SIZE + 8, LOGO_SIZE + 8);
    ctx.drawImage(logo, x, y, LOGO_SIZE, LOGO_SIZE);
  }

  return canvas.toDataURL();
}
