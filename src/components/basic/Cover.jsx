import { useState } from 'react';
import '../../css/cover.css';

// Whether a cover can be shown: false when there is no URL or the image failed to load.
export function useCover(src) {
  const [failedSrc, setFailedSrc] = useState();
  return { missing: !src || failedSrc === src, onError: () => setFailedSrc(src) };
}

// A cover image, or a placeholder with the media type's icon when there is none.
const Cover = ({ src, alt, icon: Icon, className, cover }) => {
  if (cover.missing) {
    return (
      <div
        className={`cover-placeholder ${className}`}
        {...(alt ? { role: 'img', 'aria-label': `${alt} – brak okładki` } : { 'aria-hidden': true })}
      >
        {Icon && <Icon className="cover-placeholder-icon" aria-hidden="true" />}
      </div>
    );
  }
  return <img className={className} src={src} alt={alt} onError={cover.onError} />;
};

export default Cover;
