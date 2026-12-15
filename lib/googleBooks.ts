import { isbnFromVolume, type GoogleVolumesResponse } from '@/lib/googleVolume';

export interface GoogleBook {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  pageCount: number;
  isbn?: string;
}

export const searchBooks = async (query: string): Promise<GoogleBook[]> => {
  if (!query.trim()) return [];

  try {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5`);

    if (!res.ok) {
      throw new Error('Failed to fetch from Google Books');
    }

    const data = (await res.json()) as GoogleVolumesResponse;
    if (!data.items) return [];

    return data.items.map((item) => {
      const info = item.volumeInfo;
      return {
        id: item.id || 'unknown',
        title: info?.title || 'Untitled',
        author: info?.authors ? info.authors.join(', ') : 'Unknown Author',
        coverUrl: info?.imageLinks?.thumbnail?.replace('http:', 'https:') || null,
        pageCount: info?.pageCount || 0,
        isbn: isbnFromVolume(info) || 'N/A',
      };
    });
  } catch (error) {
    console.error('Google Books Search Error:', error);
    return [];
  }
};
  