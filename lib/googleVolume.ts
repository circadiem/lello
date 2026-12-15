export interface GoogleIndustryId {
  type?: string;
  identifier?: string;
}

export interface GoogleVolumeInfo {
  title?: string;
  authors?: string[];
  pageCount?: number;
  ratingsCount?: number;
  averageRating?: number;
  imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  industryIdentifiers?: GoogleIndustryId[];
}

export interface GoogleVolume {
  id?: string;
  volumeInfo?: GoogleVolumeInfo;
}

export interface GoogleVolumesResponse {
  items?: GoogleVolume[];
}

export function isbnFromVolume(info: GoogleVolumeInfo | undefined): string | null {
  const ids = info?.industryIdentifiers ?? [];
  return (
    ids.find((id) => id.type === 'ISBN_13')?.identifier ||
    ids.find((id) => id.type === 'ISBN_10')?.identifier ||
    null
  );
}
