import { CAT_EYES, CAT_HEAD } from '@/features/portal/lib/cat-paths';
import type { InviteDetails } from '../model/invitation';
import { drawQr } from '../model/qr';

export const PAPERS = [
  {
    name: { en: 'Poppy', zh: '虞美人' },
    ground: '#e93629',
    paper: '#fff1cb',
    ink: '#54121f',
    accent: '#ff9eb2',
    trim: '#ec3729',
  },
  {
    name: { en: 'Twilight', zh: '暮蓝' },
    ground: '#b59cfb',
    paper: '#222373',
    ink: '#fff4d8',
    accent: '#fbd34b',
    trim: '#b59cfb',
  },
  {
    name: { en: 'Marigold', zh: '金盏花' },
    ground: '#ffab16',
    paper: '#fff8e1',
    ink: '#20205c',
    accent: '#4872f5',
    trim: '#e06419',
  },
  {
    name: { en: 'Garden', zh: '花园' },
    ground: '#1b7056',
    paper: '#d9efae',
    ink: '#123f32',
    accent: '#fb8297',
    trim: '#1b7056',
  },
] as const;

type Context = CanvasRenderingContext2D;
type Paper = (typeof PAPERS)[number];
const SANS = '"Geist Variable", "PingFang SC", system-ui, sans-serif';
const SERIF = '"Instrument Serif", "Songti SC", "Noto Serif CJK SC", Georgia, serif';

function rosette(
  ctx: Context,
  x: number,
  y: number,
  radius: number,
  palette: Paper,
  petals: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = palette.accent;
  for (let i = 0; i < petals; i++) {
    ctx.rotate((Math.PI * 2) / petals);
    ctx.beginPath();
    ctx.ellipse(radius * 0.53, 0, radius * 0.47, (radius * 1.35) / petals, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = palette.ink;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sparkle(ctx: Context, x: number, y: number, radius: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  ctx.fillStyle = color;
  ctx.fill(new Path2D('M0 -1 Q.07 -.08 .84 0 Q.07 .08 0 1 Q-.07 .08 -.84 0 Q-.07 -.08 0 -1'));
  ctx.restore();
}

function stationery(ctx: Context, p: Paper) {
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = p.paper;
  ctx.beginPath();
  ctx.roundRect(60, 60, 960, 1230, 58);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const x = 100 + i * 80;
    for (const y of [76, 1274]) {
      ctx.moveTo(x + 46, y);
      ctx.arc(x, y, 46, 0, Math.PI * 2);
    }
  }
  for (let i = 0; i < 15; i++) {
    const y = 115 + i * 80;
    for (const x of [76, 1004]) {
      ctx.moveTo(x + 46, y);
      ctx.arc(x, y, 46, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  const stars = p === PAPERS[1];
  if (stars) {
    sparkle(ctx, 166, 182, 104, p.accent);
    sparkle(ctx, 920, 170, 98, p.accent);
  } else {
    rosette(ctx, 170, 175, 92, p, p === PAPERS[2] ? 14 : 8);
    rosette(ctx, 910, 175, 92, p, p === PAPERS[2] ? 14 : 8);
  }
  sparkle(ctx, 307, 229, 33, p.trim);
  sparkle(ctx, 776, 128, 33, p.trim);
  sparkle(ctx, 728, 208, 16, p.ink);
  sparkle(ctx, 348, 128, 13, p.ink);
  ctx.save();
  ctx.translate(540, 169);
  ctx.rotate(-0.11);
  ctx.scale(1.64, 1.64);
  ctx.translate(-50, -50);
  ctx.fillStyle = p.ink;
  ctx.fill(new Path2D(CAT_HEAD));
  ctx.fillStyle = p.paper;
  ctx.fill(new Path2D(CAT_EYES));
  ctx.restore();
  ctx.strokeStyle = p.ink;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(69, 910);
  ctx.lineTo(1011, 910);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.ground;
  for (const x of [32, 1048]) {
    ctx.beginPath();
    ctx.arc(x, 910, 32, 0, Math.PI * 2);
    ctx.fill();
  }
}

function headline(ctx: Context, title: string, ink: string) {
  const value = title.trim().replace(/\s+/g, ' ');
  const wide = /[\u3040-\u9fff\uac00-\ud7af]/.test(value);
  const words = wide ? Array.from(value) : value.split(' ');
  const font = (size: number, italic = false) =>
    wide ? `680 ${size}px ${SANS}` : `${italic ? 'italic ' : ''}${size}px ${SERIF}`;
  const lineWidth = 878;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  let size = wide ? 131 : 190;
  let lines: string[] = [];
  for (; size >= 42; size -= 3) {
    ctx.font = font(size);
    let line = '';
    lines = [];
    for (const word of words) {
      const next = line && !wide ? line + ' ' + word : line + word;
      if (line && ctx.measureText(next).width > lineWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    if (
      lines.length * size * (wide ? 1.18 : 1.01) <= 345 &&
      lines.every((s) => ctx.measureText(s).width <= lineWidth)
    )
      break;
  }
  if (size < 42) {
    const chars = Array.from(value);
    const perLine = Math.ceil(chars.length / 5);
    size = 56;
    lines = [];
    for (let i = 0; i < chars.length; i += perLine)
      lines.push(chars.slice(i, i + perLine).join(''));
  }
  const step = size * (wide ? 1.16 : 0.99);
  lines.forEach((line, i) => {
    ctx.font = font(size, lines.length > 1 && i === lines.length - 1);
    ctx.fillText(line, 540, 518 + (i - (lines.length - 1) / 2) * step, lineWidth);
  });
}

function label(
  ctx: Context,
  value: string,
  y: number,
  size: number,
  color: string,
  weight = 620,
  width = 840
) {
  ctx.font = `${weight} ${size}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(value, 540, y, width);
}

export async function drawInvitation(
  canvas: HTMLCanvasElement,
  invitation: InviteDetails,
  p: Paper
) {
  await Promise.allSettled([
    document.fonts.load(`400 144px ${SERIF}`),
    document.fonts.load(`italic 144px ${SERIF}`),
    document.fonts.load(`650 48px ${SANS}`),
  ]);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  canvas.width = 1080;
  canvas.height = 1350;
  const { locale, title, when, venue, published, url } = invitation;
  const zh = locale === 'zh';
  const action = published
    ? zh
      ? '查看计划'
      : 'Open the plan'
    : zh
      ? '一起选地点'
      : 'Pick a place together';
  stationery(ctx, p);
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '5px';
  label(ctx, zh ? '邀请你来' : "YOU'RE INVITED", 306, 30, p.ink, 660);
  ctx.letterSpacing = '0px';
  headline(ctx, title, p.ink);
  const time = when ? `${when.date}  ·  ${when.time}` : zh ? '时间待定' : 'Time to be decided';
  label(ctx, time, venue ? 732 : 772, 51, p.ink, 620);
  if (venue) {
    label(ctx, venue.name, 796, 46, p.ink, 700);
    label(ctx, venue.address, 851, 32, p.ink, 480);
  } else {
    sparkle(ctx, 504, 853, 15, p.trim);
    sparkle(ctx, 540, 853, 20, p.trim);
    sparkle(ctx, 576, 853, 15, p.trim);
  }
  drawQr(ctx, url, 92, 934, 328);
  ctx.textAlign = 'left';
  ctx.fillStyle = p.ink;
  ctx.font = `720 63px ${SANS}`;
  ctx.letterSpacing = '-3px';
  ctx.fillText('where2meet', 456, 1023, 535);
  ctx.letterSpacing = '0px';
  ctx.font = `580 42px ${SANS}`;
  ctx.fillText(action, 456, 1106, 530);
  ctx.font = `470 31px ${SANS}`;
  ctx.fillText(url.replace(/^https?:\/\/(www\.)?/, ''), 456, 1177, 532);
}

// The browser can defer canvas.toBlob until it gets idle time. For our fixed-size
// card, encode once and use the same PNG for preview, download and sharing.
export function postcardPng(canvas: Pick<HTMLCanvasElement, 'toDataURL'>) {
  const src = canvas.toDataURL('image/png');
  const encoded = src.split(',', 2)[1];
  if (!encoded) throw new Error('No PNG');
  const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
  const file = new File([bytes], 'where2meet.png', { type: 'image/png' });
  return { src, file };
}
