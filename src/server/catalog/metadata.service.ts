import "server-only";
import { GOOGLE_SHEETS_DEFAULTS, normalizeSearchText } from "@/shared/contracts";

export interface ItunesSongCandidate {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  trackTimeMillis?: number;
  kind?: string;
}

export interface EnrichedSongMetadata {
  providerId: string;
  title: string;
  artists: string[];
  artistDisplay: string;
  album: string | null;
  artworkUrl: string | null;
  durationSeconds: number | null;
  confidence: number;
}

interface MetadataCacheEntry {
  value: EnrichedSongMetadata | null;
  expiresAtMs: number;
}

const metadataCache = new Map<string, MetadataCacheEntry>();

function stripParentheticals(value: string): string {
  return value.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
}

function getBigrams(str: string): Set<string> {
  const s = str.replace(/\s+/g, "");
  const result = new Set<string>();
  if (s.length < 2) {
    if (s.length === 1) result.add(s);
    return result;
  }
  for (let i = 0; i < s.length - 1; i += 1) {
    result.add(s.slice(i, i + 2));
  }
  return result;
}

export function stringSimilarity(a: string, b: string): number {
  const normA = normalizeSearchText(a).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const normB = normalizeSearchText(b).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  if (normA.includes(normB) || normB.includes(normA)) {
    const shorter = Math.min(normA.length, normB.length);
    const longer = Math.max(normA.length, normB.length);
    return Math.max(0.76, shorter / longer);
  }

  const bigramsA = getBigrams(normA);
  const bigramsB = getBigrams(normB);
  let intersection = 0;
  for (const bg of bigramsA) {
    if (bigramsB.has(bg)) intersection += 1;
  }
  const dice = (2 * intersection) / (bigramsA.size + bigramsB.size || 1);

  const tokensA = new Set(normA.split(" "));
  const tokensB = new Set(normB.split(" "));
  let tokenMatches = 0;
  for (const tok of tokensA) {
    if (tokensB.has(tok)) tokenMatches += 1;
  }
  const tokenJaccard = tokenMatches / (new Set([...tokensA, ...tokensB]).size || 1);

  return Math.max(dice, tokenJaccard * 0.95);
}

export function scoreMetadataCandidate(
  query: { title: string; artists: string[] },
  candidate: ItunesSongCandidate,
): number {
  if (!candidate.trackName || !candidate.artistName) return 0;

  const titleRawSim = stringSimilarity(query.title, candidate.trackName);
  const titleBaseSim = stringSimilarity(
    stripParentheticals(query.title),
    stripParentheticals(candidate.trackName),
  );
  // Handle bilingual titles like "무제(無題) (Untitled, 2014)" matching "Untitled, 2014"
  let titleParenSim = 0;
  const parenMatches = query.title.matchAll(/\(([^)]{4,})\)/g);
  for (const m of parenMatches) {
    titleParenSim = Math.max(titleParenSim, stringSimilarity(m[1], candidate.trackName));
  }
  const titleScore = Math.max(titleRawSim, titleBaseSim, titleParenSim);

  // Reject weak title matches immediately
  if (titleScore < 0.72) return 0;

  if (query.artists.length === 0) {
    // Do not auto-accept ambiguous title-only queries
    return 0;
  }

  const candidateArtistNorm = normalizeSearchText(candidate.artistName);
  const artistScores = query.artists.map((artist) => {
    const full = stringSimilarity(artist, candidate.artistName ?? "");
    const compactMatch =
      candidateArtistNorm.replace(/\s+/g, "").includes(
        normalizeSearchText(artist).replace(/\s+/g, ""),
      )
        ? 0.92
        : 0;
    return Math.max(full, compactMatch);
  });

  const bestArtistScore = Math.max(...artistScores);
  if (bestArtistScore < 0.62) return 0;

  // Prefer original recordings over remixes/radio mixes/live versions unless the query asks for one
  const queryNorm = normalizeSearchText(query.title);
  const candidateNorm = normalizeSearchText(candidate.trackName);
  const versionPenaltyTerms = ["remix", "live", "acoustic", "radio mix", "karaoke", "instrumental", "slowed", "sped up"];
  let versionPenalty = 0;
  for (const term of versionPenaltyTerms) {
    if (candidateNorm.includes(term) && !queryNorm.includes(term)) {
      versionPenalty = 0.08;
      break;
    }
  }

  return Math.max(0, titleScore * 0.6 + bestArtistScore * 0.4 - versionPenalty);
}

export function upgradeItunesArtworkUrl(url100?: string): string | null {
  if (!url100 || !url100.startsWith("https://")) return null;
  return url100.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/i, "/600x600bb.$1");
}

function splitItunesArtists(artistName: string, submittedArtists: string[]): string[] {
  const fromProvider = artistName
    .split(/\s*(?:,|&|\bfeat\.?\b|\bft\.?\b)\s*/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !/^\d+\s*pictures?$/i.test(s));

  if (fromProvider.length > 0) return fromProvider;
  return submittedArtists;
}

export function selectBestItunesCandidate(
  query: { title: string; artists: string[] },
  candidates: ItunesSongCandidate[],
): EnrichedSongMetadata | null {
  let bestCandidate: ItunesSongCandidate | null = null;
  let bestScore = 0;

  for (const candidate of candidates) {
    if (candidate.kind && candidate.kind !== "song") continue;
    const score = scoreMetadataCandidate(query, candidate);
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }

  if (!bestCandidate || bestScore < 0.7 || !bestCandidate.trackId || !bestCandidate.trackName) {
    return null;
  }

  const artists = splitItunesArtists(bestCandidate.artistName ?? "", query.artists);
  const durationSeconds =
    typeof bestCandidate.trackTimeMillis === "number" && bestCandidate.trackTimeMillis > 0
      ? Math.round(bestCandidate.trackTimeMillis / 1000)
      : null;

  // STRICT LICENSING COMPLIANCE: NEVER copy bestCandidate.previewUrl into audioUrl!
  return {
    providerId: `itunes:${bestCandidate.trackId}`,
    title: bestCandidate.trackName.trim(),
    artists,
    artistDisplay: artists.join(", ") || bestCandidate.artistName || "Chưa rõ nghệ sĩ",
    album: bestCandidate.collectionName?.trim() || null,
    artworkUrl: upgradeItunesArtworkUrl(bestCandidate.artworkUrl100),
    durationSeconds,
    confidence: Number(bestScore.toFixed(3)),
  };
}

export function clearMetadataCache(): void {
  metadataCache.clear();
}

export async function lookupSongMetadata(params: {
  title: string;
  artists: string[];
  searchQuery: string;
  skipMetadataLookup?: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  nowMs?: number;
}): Promise<EnrichedSongMetadata | null> {
  if (params.skipMetadataLookup || params.artists.length === 0) {
    return null;
  }

  const cacheKey = normalizeSearchText(params.searchQuery);
  const nowMs = params.nowMs ?? Date.now();
  const cached = metadataCache.get(cacheKey);
  if (cached && cached.expiresAtMs > nowMs && !params.fetchImpl) {
    return cached.value;
  }

  const fetchImpl = params.fetchImpl ?? fetch;
  const timeoutMs = params.timeoutMs ?? GOOGLE_SHEETS_DEFAULTS.METADATA_TIMEOUT_MS;
  const url = new URL("https://itunes.apple.com/search");
  url.searchParams.set("term", params.searchQuery);
  url.searchParams.set("entity", "song");
  url.searchParams.set("country", "VN");
  url.searchParams.set("limit", "5");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url.toString(), {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return null;
    }

    const json = (await response.json()) as { results?: ItunesSongCandidate[] };
    const matched = selectBestItunesCandidate(
      { title: params.title, artists: params.artists },
      json.results ?? [],
    );

    if (!params.fetchImpl) {
      metadataCache.set(cacheKey, {
        value: matched,
        expiresAtMs: nowMs + GOOGLE_SHEETS_DEFAULTS.METADATA_CACHE_TTL_MS,
      });
    }

    return matched;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function enrichSongsWithBoundedConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  const runners = Array.from({ length: Math.min(Math.max(1, concurrency), items.length) }, async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx;
      nextIdx += 1;
      results[idx] = await worker(items[idx]);
    }
  });

  await Promise.all(runners);
  return results;
}
