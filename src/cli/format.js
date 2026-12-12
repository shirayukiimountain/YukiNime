import pc from 'picocolors';

const JSON_TOKEN_REGEX =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}\[\],:])/g;

export function highlightJson(data) {
  const raw = JSON.stringify(data, null, 2);

  return raw.replace(JSON_TOKEN_REGEX, (token) => {
    if (token.startsWith('"')) {
      if (token.endsWith(':')) {
        const key = token.slice(0, -1);
        return `${pc.cyan(key)}${pc.dim(':')}`;
      }
      return pc.green(token);
    }
    if (token === 'true' || token === 'false') {
      return pc.magenta(token);
    }
    if (token === 'null') {
      return pc.dim(pc.italic(token));
    }
    if (/^[{}\[\],:]$/.test(token)) {
      return pc.dim(token);
    }
    return pc.yellow(token);
  });
}

export const HOME_SECTION_OPTIONS = [
  { value: 'all', label: 'Semua Bagian Home', hint: 'Hero + Ongoing + Finished + Movies + Top Season' },
  { value: 'hero', label: 'Hero Slider', hint: 'Anime unggulan di banner utama' },
  { value: 'ongoing', label: 'Sedang Tayang', hint: 'Rilisan episode terbaru di beranda' },
  { value: 'finished', label: 'Selesai Tayang', hint: 'Anime tamat terbaru' },
  { value: 'movies', label: 'Film Layar Lebar', hint: 'Anime movie terbaru' },
  { value: 'top_season', label: 'Top Musim Ini', hint: 'Paling banyak dilihat musim ini' },
];

export const CATALOG_KIND_OPTIONS = [
  { value: 'ongoing', label: 'Sedang Tayang', hint: '/quick/ongoing' },
  { value: 'finished', label: 'Selesai Tayang', hint: '/quick/finished' },
  { value: 'upcoming', label: 'Segera Tayang', hint: '/quick/upcoming' },
  { value: 'movie', label: 'Film Layar Lebar', hint: '/quick/movie' },
  { value: 'donghua', label: 'Donghua', hint: '/quick/donghua' },
  { value: 'all', label: 'Semua Anime', hint: '/anime' },
];

export const ORDER_OPTIONS = [
  { value: 'updated', label: 'Terupdate', hint: 'Update episode terbaru' },
  { value: 'latest', label: 'Terbaru', hint: 'Rilisan terbaru' },
  { value: 'popular', label: 'Teratas', hint: 'Skor tertinggi' },
  { value: 'most_viewed', label: 'Terpopuler', hint: 'Paling banyak ditonton' },
  { value: 'ascending', label: 'A–Z', hint: 'Urut abjad naik' },
  { value: 'descending', label: 'Z–A', hint: 'Urut abjad turun' },
  { value: 'oldest', label: 'Terlama', hint: 'Rilisan terlama' },
];

export const SCHEDULE_DAY_OPTIONS = [
  { value: 'all', label: 'Semua Hari' },
  { value: 'monday', label: 'Senin' },
  { value: 'tuesday', label: 'Selasa' },
  { value: 'wednesday', label: 'Rabu' },
  { value: 'thursday', label: 'Kamis' },
  { value: 'friday', label: 'Jumat' },
  { value: 'saturday', label: 'Sabtu' },
  { value: 'sunday', label: 'Minggu' },
  { value: 'random', label: 'Tidak Tentu' },
];
