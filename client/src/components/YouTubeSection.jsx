import { useState } from 'react';
import { Youtube, Play, ExternalLink, Factory, ShieldCheck, PackageCheck } from 'lucide-react';
import { useFetch } from './UI';
import { useApp } from '../context/AppContext';
import { extractYouTubeId, getYouTubeEmbedUrl, getYouTubeThumbUrl } from '../utils/youtube';

export function YouTubeSection({ homePageData = null }) {
    const { settings } = useApp();
    // Fetch only if parent didn't pass homePageData
    const { data: fetchedHome } = useFetch(homePageData && !Array.isArray(homePageData) ? null : '/pages/home', null);
    const sourceData = (homePageData && !Array.isArray(homePageData) ? homePageData : null) || fetchedHome;
    const [playingId, setPlayingId] = useState('');

    let videos = [];
    let channelUrl = settings?.youtube || 'https://www.youtube.com/@vijaywoollenwork';
    let heading = 'Watch Our Factory & Product Videos on YouTube';
    let subtitle = 'See our Ludhiana knitting machines, wholesale school sweater & blazer manufacturing, quality checks, and pan-India dispatch in action.';

    if (sourceData?.body) {
        try {
            const parsed = typeof sourceData.body === 'string' ? JSON.parse(sourceData.body) : sourceData.body;
            if (Array.isArray(parsed.youtubeVideos)) {
                videos = parsed.youtubeVideos.filter(v => extractYouTubeId(v.url || v.videoId));
            }
            if (parsed.youtubeChannelUrl) channelUrl = parsed.youtubeChannelUrl;
            if (parsed.youtubeHeading) heading = parsed.youtubeHeading;
            if (parsed.youtubeSubtitle) subtitle = parsed.youtubeSubtitle;
        } catch {
            // keep defaults
        }
    }

    return (
        <section id="youtube-videos" className="section" style={{ background: '#0f172a', color: '#ffffff', padding: '64px 0' }}>
            <div className="container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginBottom: '36px' }}>
                    <div style={{ maxWidth: '700px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(239, 68, 68, 0.16)', border: '1px solid rgba(239, 68, 68, 0.45)', color: '#fca5a5', padding: '5px 12px', borderRadius: '50px', fontSize: '12px', fontWeight: '700', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                            <Youtube size={15} /> Vijay Woollen Works Official YouTube
                        </span>
                        <h2 style={{ fontSize: 'clamp(26px, 3vw, 34px)', fontWeight: '800', color: '#ffffff', marginTop: '10px', marginBottom: '8px' }}>
                            {heading}
                        </h2>
                        <p style={{ color: '#cbd5e1', fontSize: '15px', margin: 0, lineHeight: '1.6' }}>
                            {subtitle}
                        </p>
                    </div>

                    <a
                        href={channelUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: '#dc2626',
                            color: '#ffffff',
                            padding: '12px 20px',
                            borderRadius: '8px',
                            fontWeight: '700',
                            fontSize: '14px',
                            textDecoration: 'none',
                            boxShadow: '0 4px 16px rgba(220, 38, 38, 0.35)'
                        }}
                    >
                        <Youtube size={18} /> Visit YouTube Channel <ExternalLink size={15} />
                    </a>
                </div>

                {videos.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: '24px' }}>
                        {videos.map((v, idx) => {
                            const vid = extractYouTubeId(v.url || v.videoId);
                            const isPlaying = playingId === `${vid}_${idx}`;
                            const thumb = getYouTubeThumbUrl(vid);
                            const embedUrl = getYouTubeEmbedUrl(vid);

                            return (
                                <div
                                    key={`${vid}_${idx}`}
                                    style={{
                                        background: '#1e293b',
                                        borderRadius: '14px',
                                        overflow: 'hidden',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        boxShadow: '0 10px 30px rgba(0,0,0,0.35)'
                                    }}
                                >
                                    <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#020617' }}>
                                        {isPlaying ? (
                                            <iframe
                                                src={embedUrl}
                                                title={v.title || 'Vijay Woollen Works YouTube Video'}
                                                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                allowFullScreen
                                            />
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setPlayingId(`${vid}_${idx}`)}
                                                aria-label={`Play ${v.title || 'YouTube Video'}`}
                                                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none', padding: 0, cursor: 'pointer', background: '#020617' }}
                                            >
                                                <img
                                                    src={thumb}
                                                    alt={v.title || 'Vijay Woollen Works Video'}
                                                    loading="lazy"
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }}
                                                />
                                                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(15,23,42,0.75) 0%, rgba(15,23,42,0.2) 60%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(220, 38, 38, 0.95)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 25px rgba(220, 38, 38, 0.5)' }}>
                                                        <Play size={28} fill="#ffffff" style={{ marginLeft: '3px' }} />
                                                    </div>
                                                </div>
                                                {v.category && (
                                                    <span style={{ position: 'absolute', top: '12px', left: '12px', background: 'rgba(15,23,42,0.85)', color: '#fbbf24', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '700' }}>
                                                        {v.category}
                                                    </span>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                    <div style={{ padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                                        <div>
                                            <strong style={{ display: 'block', fontSize: '15px', color: '#ffffff', lineHeight: '1.35' }}>
                                                {v.title || 'Vijay Woollen Works Factory Showcase'}
                                            </strong>
                                            <small style={{ color: '#94a3b8', fontSize: '12px' }}>
                                                {v.description || 'Ludhiana Manufacturing & Wholesale Showcase'}
                                            </small>
                                        </div>
                                        <a
                                            href={`https://www.youtube.com/watch?v=${vid}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            title="Open on YouTube"
                                            style={{ color: '#fca5a5', flexShrink: 0 }}
                                        >
                                            <ExternalLink size={17} />
                                        </a>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
                        {[
                            {
                                icon: Factory,
                                tag: 'FACTORY TOUR',
                                title: 'Ludhiana Knitting Unit & Production Line',
                                desc: 'Watch automated flat-knitting machines, linking & finishing for bulk school sweater orders.'
                            },
                            {
                                icon: ShieldCheck,
                                tag: 'QUALITY CHECK',
                                title: 'Fabric Testing & Custom Crest Embroidery',
                                desc: 'Inspect our anti-pilling acrylic-wool yarn grades, double rib cuffs & computerized monogram embroidery.'
                            },
                            {
                                icon: PackageCheck,
                                tag: 'WHOLESALE DISPATCH',
                                title: 'Custom Packaging & Pan-India Dispatch',
                                desc: 'See our private-label woven neck labels, hang tags, poly-bag packing & railway/cargo dispatch across India.'
                            }
                        ].map((card, i) => (
                            <a
                                key={i}
                                href={channelUrl}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                    background: 'rgba(30, 41, 59, 0.85)',
                                    border: '1px solid rgba(255, 255, 255, 0.12)',
                                    borderRadius: '14px',
                                    padding: '24px',
                                    textDecoration: 'none',
                                    color: '#ffffff',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '12px',
                                    transition: 'transform 0.2s ease'
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ background: 'rgba(220, 38, 38, 0.2)', color: '#fca5a5', padding: '4px 10px', borderRadius: '50px', fontSize: '11px', fontWeight: '700' }}>
                                        {card.tag}
                                    </span>
                                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#dc2626', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Play size={16} fill="#ffffff" style={{ marginLeft: '2px' }} />
                                    </div>
                                </div>
                                <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#ffffff', margin: '4px 0 0' }}>{card.title}</h3>
                                <p style={{ fontSize: '13.5px', color: '#cbd5e1', lineHeight: '1.6', margin: 0, flex: 1 }}>{card.desc}</p>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#fbbf24', fontSize: '13px', fontWeight: '700', marginTop: '6px' }}>
                                    Watch on @vijaywoollenwork <ExternalLink size={14} />
                                </span>
                            </a>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
