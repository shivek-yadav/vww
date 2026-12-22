/**
 * Extracts a 11-character YouTube Video ID from watch, share, shorts, live, or embed URLs.
 */
export function extractYouTubeId(input) {
    const raw = String(input || '').trim();
    if (!raw) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;

    const patterns = [
        /(?:youtube\.com\/watch\?(?:.*&)?v=)([a-zA-Z0-9_-]{11})/i,
        /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
        /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/i,
        /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/i,
        /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/i
    ];

    for (const re of patterns) {
        const match = raw.match(re);
        if (match?.[1]) return match[1];
    }
    return '';
}

export function getYouTubeEmbedUrl(input) {
    const id = extractYouTubeId(input);
    return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1` : '';
}

export function getYouTubeThumbUrl(input) {
    const id = extractYouTubeId(input);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
}
