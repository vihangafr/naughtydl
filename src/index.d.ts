export type SearchSite =
  | 'pornhub' | 'eporner' | 'redtube' | 'xhamster' | 'xnxx' | 'xvideos' | 'youporn' | 'nuvid' | 'sunporno';

export interface NetworkOptions {
  /** HTTP/SOCKS proxy URL. For search it only works with Pornhub. */
  proxy?: string;
  /** Path to a cookies.txt file. */
  cookies?: string;
}
export interface SearchResult { title: string; url: string; duration: string }
export interface SiteResults { site: SearchSite; results: SearchResult[]; error?: string }
export interface VideoInfo {
  id: string;
  title: string;
  url: string;
  site: string;
  /** Seconds. */
  duration: number | null;
  uploader: string | null;
  views: number | null;
  thumbnail: string | null;
  /** Available heights, highest first. */
  qualities: number[];
}

export const SITES: string[];
export const SEARCH_SITES: SearchSite[];
export class NaughtyDLError extends Error {}
export function search(query: string, options?: NetworkOptions & { site?: SearchSite; limit?: number }): Promise<SearchResult[]>;
export function searchAll(query: string, options?: NetworkOptions & { limit?: number }): Promise<SiteResults[]>;
export function info(url: string, options?: NetworkOptions): Promise<VideoInfo>;
export function download(url: string, options?: NetworkOptions & { dir?: string; quality?: number }): Promise<{ file: string }>;
