import qrcode from 'qrcode-generator';

export const QUIET_MODULES = 4;

export function invitationQr(url: string) {
  const symbol = qrcode(0, 'Q');
  symbol.addData(url, 'Byte');
  symbol.make();
  return symbol;
}

export function drawQr(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  width: number
) {
  const symbol = invitationQr(url);
  const cells = symbol.getModuleCount();
  const unit = Math.floor(width / (cells + QUIET_MODULES * 2));
  const margin = Math.floor((width - cells * unit) / 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x, y, width, width);
  ctx.fillStyle = '#101014';
  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      if (symbol.isDark(row, column)) {
        ctx.fillRect(x + margin + column * unit, y + margin + row * unit, unit, unit);
      }
    }
  }
}
