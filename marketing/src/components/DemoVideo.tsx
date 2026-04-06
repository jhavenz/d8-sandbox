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
      <div className="da-video__frame" style={{ aspectRatio }}>
        <video
          src={src}
          poster={poster}
          preload="metadata"
          muted
          playsInline
          controls
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>
    </div>
  );
}
