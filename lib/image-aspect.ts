import fs from 'node:fs';
import path from 'node:path';

/**
 * Width / height of a cover image, so a frame can take the picture's own
 * proportions instead of cropping it. Substack names its uploads
 * `…_1250x500.gif`; files under /public are measured from their header.
 * Returns undefined when the size can't be told.
 */
export function imageAspect(src: string): number | undefined {
  const named = /_(\d+)x(\d+)\.[a-z]+(?:$|\?)/i.exec(src);
  if (named) return ratio(Number(named[1]), Number(named[2]));
  if (!src.startsWith('/')) return undefined;
  try {
    return measure(fs.readFileSync(path.join(process.cwd(), 'public', src)));
  } catch {
    return undefined;
  }
}

function ratio(w: number, h: number): number | undefined {
  return w > 0 && h > 0 ? w / h : undefined;
}

function measure(buf: Buffer): number | undefined {
  // PNG: IHDR holds width and height right after the signature.
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return ratio(buf.readUInt32BE(16), buf.readUInt32BE(20));
  }
  // GIF: logical screen size follows the six-byte signature.
  if (buf.length > 10 && buf.toString('ascii', 0, 3) === 'GIF') {
    return ratio(buf.readUInt16LE(6), buf.readUInt16LE(8));
  }
  // JPEG: walk the segments to the start-of-frame marker.
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return undefined;
      const marker = buf[i + 1];
      const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isFrame) return ratio(buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5));
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return undefined;
}
