import { describe, expect, it } from 'vitest';
import { createYoutubeEmbedHtml, parseYoutubeVideoId } from '@/services/youtube';

describe('YouTube embed helpers', () => {
  it.each([
    ['abcdefghijk', 'abcdefghijk'],
    ['https://youtu.be/abcdefghijk?t=30', 'abcdefghijk'],
    ['https://www.youtube.com/watch?v=abcdefghijk', 'abcdefghijk'],
    ['youtube.com/shorts/abcdefghijk', 'abcdefghijk'],
    ['https://www.youtube-nocookie.com/embed/abcdefghijk', 'abcdefghijk'],
  ])('extracts video ID from %s', (input, expected) => {
    expect(parseYoutubeVideoId(input)).toBe(expected);
  });

  it.each([
    'https://example.com/abcdefghijk',
    'https://youtube.com.evil.example/watch?v=abcdefghijk',
    'https://youtube.com/watch?v=invalid',
    '<iframe src="javascript:alert(1)">',
  ])('rejects invalid YouTube input %s', (input) => {
    expect(parseYoutubeVideoId(input)).toBeNull();
  });

  it('creates only a validated youtube-nocookie iframe', () => {
    expect(createYoutubeEmbedHtml('abcdefghijk')).toContain(
      'https://www.youtube-nocookie.com/embed/abcdefghijk',
    );
    expect(() => createYoutubeEmbedHtml('"><script>')).toThrow('Invalid YouTube video ID.');
  });
});
