import { useEffect, useState } from 'react';
import shayanAvatarImg from '../assets/shayan_avatar.png';
import { PROFILE_DATA } from '../data/portfolioData';

interface AvatarImageProps {
  src?: string;
  initials?: string;
  handle?: string;
  className?: string;
  alt?: string;
}

export function AvatarImage({
  src,
  initials = PROFILE_DATA.initials,
  handle = PROFILE_DATA.githubHandle,
  className = 'h-full w-full object-contain',
  alt = 'Shayan Khan Profile Avatar',
}: AvatarImageProps) {
  const [failed, setFailed] = useState(false);

  const trimmed = src?.trim() || '';
  const isDefaultOrLegacy =
    !trimmed ||
    trimmed === '/src/assets/shayan_avatar.png' ||
    trimmed.startsWith('https://lh3.googleusercontent.com/aida/');

  const resolvedSrc = isDefaultOrLegacy ? shayanAvatarImg : trimmed;

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center bg-gradient-to-br from-primary-container via-surface-card to-surface-elevated text-primary select-none`}
        role="img"
        aria-label={alt}
      >
        <span className="font-headline text-3xl font-bold tracking-tight">{initials}</span>
        <span className="mt-1 font-body text-label-sm text-text-secondary">@{handle}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
