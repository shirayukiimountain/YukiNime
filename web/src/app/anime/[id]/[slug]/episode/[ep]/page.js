import { getEpisodeData, getAnimeDetailData } from '@/lib/scraper';
import WatchShell from '@/components/WatchShell';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id, slug, ep } = await params;
  try {
    const res = await getEpisodeData({ id, slug, episode: ep });
    return { title: res.data?.title || `Episode ${ep}` };
  } catch {
    return { title: `Episode ${ep}` };
  }
}

export default async function EpisodeWatchPage({ params }) {
  const { id, slug, ep } = await params;
  const [epRes, animeRes] = await Promise.all([
    getEpisodeData({ id, slug, episode: ep }),
    getAnimeDetailData({ id, slug }).catch(() => null),
  ]);

  const episode = epRes.data;
  const anime = animeRes?.data || null;
  const allEpisodes =
    anime?.episodes?.length > episode.episodes.length ? anime.episodes : episode.episodes;

  const currentIdx = allEpisodes.findIndex((e) => e.episode_number === Number(ep));
  const prevEp = currentIdx > 0 ? allEpisodes[currentIdx - 1] : episode.prev_episode;
  const nextEp =
    currentIdx >= 0 && currentIdx < allEpisodes.length - 1
      ? allEpisodes[currentIdx + 1]
      : episode.next_episode;

  return (
    <WatchShell
      animeId={id}
      slug={slug}
      ep={ep}
      episode={episode}
      anime={anime}
      allEpisodes={allEpisodes}
      prevEp={prevEp}
      nextEp={nextEp}
    />
  );
}
