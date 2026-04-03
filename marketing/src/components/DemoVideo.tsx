import { useRef, useState, useCallback } from 'react';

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

export function DemoVideo({
  title,
  description,
  src,
  poster,
  aspectRatio = '16/9',
  width = 960,
  height = 540,
}: DemoVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showOverlay, setShowOverlay] = useState(true);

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
    const v = videoRef.current;
    if (v?.requestFullscreen) v.requestFullscreen();
  }, []);

  function formatTime(s: number) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  if (!src) {
    return (
      <div className="da-video" style={{ aspectRatio }} title={description}>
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
        <div className="da-video__controls">
          <button className="da-video__control-btn" aria-label="Play">
            <svg viewBox="0 0 16 16" width="14" height="14"><polygon points="3,1 3,15 14,8" fill="currentColor" /></svg>
          </button>
          <span className="da-video__time">00:00</span>
          <div className="da-video__progress">
            <div className="da-video__progress-bar" />
          </div>
          <button className="da-video__control-btn" aria-label="Fullscreen">
            <svg viewBox="0 0 16 16" width="14" height="14">
              <path d="M2 2h4v1.5H3.5V6H2V2zm8 0h4v4h-1.5V3.5H10V2zM2 10h1.5v2.5H6V14H2v-4zm10 2.5V10h1.5v4h-4v-1.5H12z" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="da-video" style={{ aspectRatio }} title={description}>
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
      <div className="da-video__controls">
        <button className="da-video__control-btn" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? (
            <svg viewBox="0 0 16 16" width="14" height="14">
              <rect x="3" y="2" width="4" height="12" fill="currentColor" />
              <rect x="9" y="2" width="4" height="12" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="14" height="14"><polygon points="3,1 3,15 14,8" fill="currentColor" /></svg>
          )}
        </button>
        <span className="da-video__time">{formatTime(currentTime)}</span>
        <div className="da-video__progress" onClick={handleSeek}>
          <div
            className="da-video__progress-bar"
            style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }}
          />
        </div>
        <button className="da-video__control-btn" onClick={handleFullscreen} aria-label="Fullscreen">
          <svg viewBox="0 0 16 16" width="14" height="14">
            <path d="M2 2h4v1.5H3.5V6H2V2zm8 0h4v4h-1.5V3.5H10V2zM2 10h1.5v2.5H6V14H2v-4zm10 2.5V10h1.5v4h-4v-1.5H12z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
}
