function decodeImage(value) {
  if (typeof value !== 'string') throw new Error('图片格式无法读取');
  const image = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!image || image[2].length > 300_000 || image[2].length % 4) throw new Error('请重新选择 JPG、PNG 或 WebP 图片');
  const [, mime, encoded] = image;
  const bytes = Buffer.from(encoded, 'base64');
  const valid = mime === 'image/jpeg' ? bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')) && bytes.subarray(-2).equals(Buffer.from('ffd9', 'hex'))
    : mime === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) throw new Error('图片文件无法读取');
  return { mime, bytes };
}

module.exports = { decodeImage };
