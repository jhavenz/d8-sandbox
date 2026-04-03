import { useRef, useState, useCallback, useEffect } from 'react';

interface DemoVideoProps {
  title: string;
  description: string;
  src?: string;
  poster?: string;
  aspectRatio?: string;
  width?: number;
  height?: number;
}

function placeholderUrl(width: number, height: number, label: string) {
  const text = encodeURIComponent(label.slice(0, 60));
  return `https://placehold.co/${width}x${height}/0A0E14/58A6FF?font=source-code-pro&text=${text}`;
}

function IconPlay() {
  return <svg viewBox="0 0 16 16" width="14" height="14"><polygon points="3,1 3,15 14,8" fill="currentColor" /></svg>;
}

function IconPause() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14">
      <rect x="3" y="2" width="4" height="12" fill="currentColor" />
      <rect x="9" y="2" width="4" height="12" fill="currentColor" />
    </svg>
  );
}

function IconEnterFullscreen() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14">
      <path d="M2 2h4v1.5H3.5V6H2V2zm8 0h4v4h-1.5V3.5H10V2zM2 10h1.5v2.5H6V14H2v-4zm10 2.5V10h1.5v4h-4v-1.5H12z" fill="currentColor" />
    </svg>
  );
}

function IconExitFullscreen() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14">
      <path d="M5.5 2H4v1.5h2V2h-.5zm5 0H9v1.5h2V2h-.5zM2 5.5V4h1.5v2H2v-.5zm9 0V4h1.5v2H11v-.5zM5.5 14H4v-1.5h2V14h-.5zm5 0H9v-1.5h2V14h-.5zM2 10.5V9h1.5v2H2v-.5zm9 0V9h1.5v2H11v-.5z" fill="currentColor" />
    </svg>
  );
}

export function DemoVideo({
  title,
  description,
  src,
  poster,
  aspectRatio = '16/9',
  width = 960,
  height = 540,
}: DemoVideoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function onFSChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', onFSChange);
    return () => document.removeEventListener('fullscreenchange', onFSChange);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setPlaying(true);
      setShowOverlay(false);
    } else {
      v.pause();
      setPlaying(false);
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (v) setCurrentTime(v.currentTime);
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    const v = videoRef.current;
    if (v) setDuration(v.duration);
  }, []);

  const handleEnded = useCallback(() => {
    setPlaying(false);
    setShowOverlay(true);
  }, []);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    v.currentTime = pct * duration;
  }, [duration]);

  const handleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el.requestFullscreen();
    }
  }, []);

  function formatTime(s: number) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  const controls = (
    <div className="da-video__controls">
      {src ? (
        <button className="da-video__control-btn" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <IconPause /> : <IconPlay />}
        </button>
      ) : (
        <button className="da-video__control-btn" aria-label="Play" disabled>
          <IconPlay />
        </button>
      )}
      <span className="da-video__time">{formatTime(currentTime)}</span>
      <div className="da-video__progress" onClick={src ? handleSeek : undefined}>
        <div
          className="da-video__progress-bar"
          style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }}
        />
      </div>
      <button className="da-video__control-btn" onClick={src ? handleFullscreen : undefined} aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} disabled={!src}>
        {isFullscreen ? <IconExitFullscreen /> : <IconEnterFullscreen />}
      </button>
    </div>
  );

  if (!src) {
    return (
      <div ref={containerRef} className="da-video" style={{ aspectRatio }} title={description}>
        <div className="da-video__header">
          <span className="da-terminal__dot da-terminal__dot--red" />
          <span className="da-terminal__dot da-terminal__dot--yellow" />
          <span className="da-terminal__dot da-terminal__dot--green" />
          <span className="da-video__header-title">{title}</span>
        </div>
        <div className="da-video__placeholder">
          <img
            src={poster || placeholderUrl(width, height, title)}
            alt={title}
            className="da-video__poster"
          />
          <div className="da-video__play-overlay" title={description}>
            <svg className="da-video__play-icon" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="38" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.6" />
              <polygon points="32,24 32,56 58,40" fill="currentColor" opacity="0.8" />
            </svg>
          </div>
          <div className="da-video__caption">{description}</div>
        </div>
        {controls}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="da-video" style={{ aspectRatio }}>
      <div className="da-video__header">
        <span className="da-terminal__dot da-terminal__dot--red" />
        <span className="da-terminal__dot da-terminal__dot--yellow" />
        <span className="da-terminal__dot da-terminal__dot--green" />
        <span className="da-video__header-title">{title}</span>
      </div>
      <div className="da-video__frame" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          preload="metadata"
          muted
          playsInline
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
        />
        {showOverlay && (
          <div className="da-video__play-overlay">
            <svg className="da-video__play-icon" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="38" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.6" />
              <polygon points="32,24 32,56 58,40" fill="currentColor" opacity="0.8" />
            </svg>
          </div>
        )}
      </div>
      {controls}
    </div>
  );
}
