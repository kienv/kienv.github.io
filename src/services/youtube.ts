const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export function parseYoutubeVideoId(input: string): string | null {
  const value = input.trim();
  if (VIDEO_ID_PATTERN.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    try {
      url = new URL(`https://${value}`);
    } catch {
      return null;
    }
  }

  if (!['https:', 'http:'].includes(url.protocol) || !YOUTUBE_HOSTS.has(url.hostname)) {
    return null;
  }

  const pathParts = url.pathname.split('/').filter(Boolean);
  const videoId = url.hostname.endsWith('youtu.be')
    ? pathParts[0]
    : pathParts[0] === 'watch'
      ? url.searchParams.get('v')
      : ['embed', 'shorts', 'live'].includes(pathParts[0] || '')
        ? pathParts[1]
        : null;

  return videoId && VIDEO_ID_PATTERN.test(videoId) ? videoId : null;
}

export function createYoutubeEmbedHtml(videoId: string): string {
  if (!VIDEO_ID_PATTERN.test(videoId)) {
    throw new Error('Invalid YouTube video ID.');
  }

  return `<iframe title="YouTube video" width="100%" height="315" src="https://www.youtube-nocookie.com/embed/${videoId}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
}
