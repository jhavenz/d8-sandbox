import { useEffect, useRef, useState } from 'react';

interface DemoVideoProps {
  title: string;
  description: string;
  // Base path without extension. Both `${src}.webm` and `${src}.mp4` must exist.
  src?: string;
  poster?: string;
  aspectRatio?: string;
  width?: number;
  height?: number;
  muted?: boolean;
}

function placeholderUrl(width: number, height: number, label: string) {
  const text = encodeURIComponent(label.slice(0, 60));
  return `https://placehold.co/${width}x${height}/0A0E14/58A6FF?font=source-code-pro&text=${text}`;
}

export function DemoVideo({
  title,
  description,
  src,
  poster,
  aspectRatio = '16/9',
  width = 960,
  height = 540,
  muted = true,
}: DemoVideoProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (!src) return;
    const el = frameRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const alreadyInView =
      rect.top < window.innerHeight + 200 && rect.bottom > -200;
    if (alreadyInView) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px 200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);

  if (!src) {
    return (
      <div className="da-video" title={description}>
        <div className="da-video__header">
          <span className="da-terminal__dot da-terminal__dot--red" />
          <span className="da-terminal__dot da-terminal__dot--yellow" />
          <span className="da-terminal__dot da-terminal__dot--green" />
          <span className="da-video__header-title">{title}</span>
        </div>
        <div className="da-video__placeholder" style={{ aspectRatio }}>
          <img
            src={poster || placeholderUrl(width, height, title)}
            alt={title}
            className="da-video__poster"
          />
          <div className="da-video__caption">{description}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="da-video">
      <div className="da-video__header">
        <span className="da-terminal__dot da-terminal__dot--red" />
        <span className="da-terminal__dot da-terminal__dot--yellow" />
        <span className="da-terminal__dot da-terminal__dot--green" />
        <span className="da-video__header-title">{title}</span>
      </div>
      <div
        ref={frameRef}
        className="da-video__frame"
        style={{ aspectRatio }}
      >
        {shouldLoad ? (
          <video
            poster={poster}
            preload="none"
            muted={muted}
            playsInline
            controls
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            <source src={`${src}.webm`} type="video/webm" />
            <source src={`${src}.mp4`} type="video/mp4" />
          </video>
        ) : poster ? (
          <img
            src={poster}
            alt={title}
            style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', background: 'var(--da-bg, #0D1117)' }} />
        )}
      </div>
    </div>
  );
}
