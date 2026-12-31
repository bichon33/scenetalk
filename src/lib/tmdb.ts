export type MovieLookupResult = {
  title: string;
  director: string;
  genre: string;
  overviewCast: string;
  posterUrl: string;
};

type TmdbSearchResult = { id: number; title: string };
type TmdbCrewMember = { job: string; name: string };
type TmdbCastMember = { name: string };
type TmdbGenre = { name: string };
type TmdbMovieDetails = {
  overview: string;
  poster_path: string | null;
  genres: TmdbGenre[];
  credits?: { crew: TmdbCrewMember[]; cast: TmdbCastMember[] };
};

const TMDB_BASE = "https://api.themoviedb.org/3";
const POSTER_BASE = "https://image.tmdb.org/t/p/w342";

/**
 * Best-effort TMDB lookup by title. Returns an empty-ish result (just the
 * title the user typed) instead of throwing whenever the key is missing,
 * the search comes up empty, or the request fails — the room should
 * always get created either way.
 */
export async function lookupMovie(title: string): Promise<MovieLookupResult> {
  const fallback: MovieLookupResult = { title, director: "", genre: "", overviewCast: "", posterUrl: "" };

  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey || !title.trim()) return fallback;

  try {
    const searchUrl = `${TMDB_BASE}/search/movie?api_key=${apiKey}&language=ko-KR&query=${encodeURIComponent(title)}`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) return fallback;
    const searchData = await searchRes.json();
    const first = (searchData?.results as TmdbSearchResult[] | undefined)?.[0];
    if (!first) return fallback;

    const detailsUrl = `${TMDB_BASE}/movie/${first.id}?api_key=${apiKey}&language=ko-KR&append_to_response=credits`;
    const detailsRes = await fetch(detailsUrl);
    if (!detailsRes.ok) return { ...fallback, title: first.title };
    const details: TmdbMovieDetails = await detailsRes.json();

    const director = details.credits?.crew.find((c) => c.job === "Director")?.name ?? "";
    const genre = details.genres.map((g) => g.name).join(" · ");
    const castNames = details.credits?.cast.slice(0, 5).map((c) => c.name) ?? [];
    const overviewCast = [details.overview, castNames.length ? `출연: ${castNames.join(", ")}` : ""]
      .filter(Boolean)
      .join("\n");
    const posterUrl = details.poster_path ? `${POSTER_BASE}${details.poster_path}` : "";

    return { title: first.title, director, genre, overviewCast, posterUrl };
  } catch {
    return fallback;
  }
}
