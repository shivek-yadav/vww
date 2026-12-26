/** Admin media controllers with magic-byte file verification & cloud object storage (ImageKit). */
import ImageKit from 'imagekit';
import { wrap, ensure } from '../../lib/utils.js';
import { log } from '../../services/audit.service.js';

function hasValidMagicBytes(buf, mimetype) {
    if (!Buffer.isBuffer(buf) || buf.length < 4) return false;
    if (mimetype === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (mimetype === 'image/png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    if (mimetype === 'image/webp') return buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    if (mimetype === 'image/avif') return buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp';
    if (mimetype === 'application/pdf') return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    return false;
}

export const post_upload = wrap(async (req, res) => {
    ensure(req.file, 400, 'File is required');
    ensure(req.file.size > 0 && req.file.size <= 5 * 1024 * 1024, 400, 'File size must be between 1 byte and 5 MB');
    ensure(hasValidMagicBytes(req.file.buffer, req.file.mimetype), 400, 'Invalid file signature — uploaded content does not match declared file type');
    ensure(process.env.IMAGEKIT_PUBLIC_KEY && process.env.IMAGEKIT_PRIVATE_KEY && process.env.IMAGEKIT_URL_ENDPOINT, 503, 'ImageKit is not configured. Add keys to server/.env');
    const imagekit = new ImageKit({ publicKey: process.env.IMAGEKIT_PUBLIC_KEY, privateKey: process.env.IMAGEKIT_PRIVATE_KEY, urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT });
    const result = await imagekit.upload({ file: req.file.buffer, fileName: `vww-${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '')}`, folder: '/vww/uploads', useUniqueFileName: true });
    await log(req, 'upload', 'image', result.fileId);
    res.status(201).json({ data: { url: result.url, fileId: result.fileId, name: result.name } });
});
