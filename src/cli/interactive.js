import {
  intro,
  outro,
  select,
  text,
  spinner,
  note,
  log,
  isCancel,
  cancel,
} from '@clack/prompts';
import pc from 'picocolors';
import { CONFIG } from '../config.js';
import { scrapeHome } from '../scrapers/home.js';
import {
  scrapeCatalog,
  scrapeSearch,
  scrapeGenres,
  scrapeByGenre,
  scrapeSchedule,
} from '../scrapers/list.js';
import { scrapeAnimeDetail, scrapeEpisode } from '../scrapers/anime.js';
import {
  highlightJson,
  HOME_SECTION_OPTIONS,
  CATALOG_KIND_OPTIONS,
  ORDER_OPTIONS,
  SCHEDULE_DAY_OPTIONS,
} from './format.js';

function handleCancel(value) {
  if (isCancel(value)) {
    cancel('Sesi ditutup.');
    return true;
  }
  return false;
}

async function askRequiredText(message, placeholder) {
  const result = await text({
    message,
    placeholder,
    validate(val) {
      if (!(val ?? '').trim()) return 'Tidak boleh kosong.';
      return undefined;
    },
  });
  if (handleCancel(result)) return null;
  return String(result).trim();
}

async function askPageNumber(message, defaultPage = 1, maxPage = null) {
  const result = await text({
    message,
    placeholder: String(defaultPage),
    defaultValue: String(defaultPage),
    validate(val) {
      const raw = (val ?? '').trim();
      if (raw === '') return undefined;
      const parsed = Number.parseInt(raw, 10);
      if (!/^\d+$/.test(raw) || parsed < 1) return 'Masukkan angka bulat positif (>= 1).';
      if (maxPage && parsed > maxPage) return `Maksimal halaman adalah ${maxPage}.`;
      return undefined;
    },
  });
  if (handleCancel(result)) return null;
  const trimmed = String(result ?? '').trim();
  return trimmed === '' ? defaultPage : Number.parseInt(trimmed, 10);
}

async function runEpisodeFlow({ id, slug, episode, returnLabel = 'Kembali' }) {
  let currentEp = episode;

  while (true) {
    const spin = spinner();
    spin.start(`Mengambil episode ${pc.cyan(`${slug} #${currentEp}`)}...`);
    let result;
    try {
      result = await scrapeEpisode({ id, slug, episode: currentEp });
      const d = result.data;
      spin.stop(
        `${pc.green('OK')} ${pc.bold(d.title || `Ep ${currentEp}`)} ${pc.dim(
          `• ${d.servers.length} server • ${d.episodes.length} ep`
        )}`
      );
    } catch (error) {
      spin.stop(pc.red('Gagal mengambil info episode'));
      log.error(error.message);
      return 'back';
    }

    console.log('');
    console.log(highlightJson(result));
    console.log('');

    const nav = [];
    if (result.data.next_episode) {
      nav.push({
        value: 'next',
        label: `Episode berikutnya (${result.data.next_episode.label})`,
      });
    }
    if (result.data.prev_episode) {
      nav.push({
        value: 'prev',
        label: `Episode sebelumnya (${result.data.prev_episode.label})`,
      });
    }
    nav.push({ value: 'back', label: returnLabel }, { value: 'quit', label: 'Keluar' });

    const action = await select({ message: 'Aksi episode', options: nav });
    if (handleCancel(action)) return 'cancelled';
    if (action === 'quit') return 'quit';
    if (action === 'back') return 'back';
    if (action === 'next') currentEp = result.data.next_episode.episode_number;
    if (action === 'prev') currentEp = result.data.prev_episode.episode_number;
  }
}

async function runAnimeDetailFlow({ initialRef = null, returnLabel = 'Kembali ke menu utama' } = {}) {
  let ref = initialRef;
  if (!ref) {
    ref = await askRequiredText(
      'Masukkan ID/slug atau URL anime',
      '5276/daxia-shou-mu-ren atau https://v20.kuramanime.ing/anime/...'
    );
    if (ref === null) return 'cancelled';
  }

  while (true) {
    const spin = spinner();
    spin.start(`Mengambil detail anime ${pc.cyan(String(ref))}...`);

    let result;
    try {
      result = await scrapeAnimeDetail(ref);
      const d = result.data;
      spin.stop(
        `${pc.green('OK')} ${pc.bold(d.title || String(ref))} ${pc.dim(
          `• ${d.type || '-'} • ${d.status || '-'} • ${d.episodes.length} ep`
        )}`
      );
    } catch (error) {
      spin.stop(pc.red('Gagal mengambil detail anime'));
      log.error(error.message);
      return 'back';
    }

    console.log('');
    console.log(highlightJson(result));
    console.log('');

    const nav = [];
    if (result.data.episodes.length > 0) {
      nav.push({
        value: 'episode',
        label: 'Buka info episode & daftar server',
        hint: `${result.data.episodes.length} episode tersedia`,
      });
    }
    nav.push(
      { value: 'other', label: 'Buka anime lain (ID/slug/URL)' },
      { value: 'back', label: returnLabel },
      { value: 'quit', label: 'Keluar' }
    );

    const action = await select({ message: 'Aksi detail anime', options: nav });
    if (handleCancel(action)) return 'cancelled';
    if (action === 'quit') return 'quit';
    if (action === 'back') return 'back';

    if (action === 'episode') {
      const eps = result.data.episodes.slice(-25).reverse();
      const picked = await select({
        message: 'Pilih episode (25 terbaru)',
        options: [
          ...eps.map((ep) => ({
            value: ep.episode_number,
            label: ep.label,
          })),
          { value: '__back__', label: '← Batal' },
        ],
      });
      if (handleCancel(picked)) return 'cancelled';
      if (picked !== '__back__') {
        const epStatus = await runEpisodeFlow({
          id: result.data.anime_id,
          slug: result.data.slug,
          episode: picked,
          returnLabel: `Kembali ke ${result.data.title}`,
        });
        if (epStatus === 'cancelled') return 'cancelled';
        if (epStatus === 'quit') return 'quit';
      }
      continue;
    }

    if (action === 'other') {
      const nextRef = await askRequiredText('Masukkan ID/slug atau URL anime', '5276/daxia-shou-mu-ren');
      if (nextRef === null) return 'cancelled';
      ref = nextRef;
    }
  }
}

async function runPaginatedFlow({
  stageLabel,
  getDescriptor,
  fetchPage,
  getExtraActions = () => [],
  onExtraAction = async () => null,
  initialPage = 1,
}) {
  let page = initialPage;

  while (true) {
    const descriptor = getDescriptor(page);
    const spin = spinner();
    spin.start(`Mengambil ${pc.cyan(stageLabel)} ${pc.dim(`(${descriptor})`)}...`);

    let result;
    try {
      result = await fetchPage(page);
      spin.stop(
        `${pc.green('OK')} ${pc.bold(result.meta.heading || stageLabel)} ${pc.dim(
          `• ${result.data.length} item • hal ${result.pagination.current_page}/${result.pagination.total_pages}`
        )}`
      );
    } catch (error) {
      spin.stop(pc.red(`Gagal mengambil ${stageLabel} hal ${page}`));
      log.error(error.message);
      return 'menu';
    }

    console.log('');
    console.log(highlightJson(result));
    console.log('');

    while (true) {
      const nav = [];
      if (result.data.length > 0) {
        nav.push({
          value: 'detail',
          label: 'Buka detail anime dari halaman ini',
          hint: `pilih dari ${result.data.length} anime`,
        });
      }
      if (result.pagination.has_next) {
        nav.push({
          value: 'next',
          label: 'Halaman berikutnya',
          hint: `→ hal ${result.pagination.current_page + 1}/${result.pagination.total_pages}`,
        });
      }
      if (result.pagination.has_prev) {
        nav.push({
          value: 'prev',
          label: 'Halaman sebelumnya',
          hint: `← hal ${result.pagination.current_page - 1}/${result.pagination.total_pages}`,
        });
      }
      if (result.pagination.total_pages > 1) {
        nav.push({
          value: 'jump',
          label: 'Lompat ke halaman tertentu',
          hint: `1..${result.pagination.total_pages}`,
        });
      }
      nav.push(...getExtraActions());
      nav.push({ value: 'menu', label: 'Kembali ke menu utama' }, { value: 'quit', label: 'Keluar' });

      const action = await select({ message: 'Navigasi', options: nav });
      if (handleCancel(action)) return 'cancelled';
      if (action === 'quit') return 'quit';
      if (action === 'menu') return 'menu';

      if (action === 'detail') {
        const picked = await select({
          message: `Pilih anime dari ${stageLabel} hal ${result.pagination.current_page}`,
          options: [
            ...result.data.map((a, idx) => ({
              value: `${a.anime_id}/${a.slug}`,
              label: `${idx + 1}. ${a.title}`,
              hint: [a.episode, a.rating ? `★ ${a.rating}` : null, a.type].filter(Boolean).join(' • '),
            })),
            { value: '__back__', label: '← Batal' },
          ],
        });
        if (handleCancel(picked)) return 'cancelled';
        if (picked !== '__back__') {
          const st = await runAnimeDetailFlow({
            initialRef: picked,
            returnLabel: `Kembali ke ${stageLabel} hal ${result.pagination.current_page}`,
          });
          if (st === 'cancelled') return 'cancelled';
          if (st === 'quit') return 'quit';
        }
        continue;
      }

      if (action === 'next') {
        page = result.pagination.current_page + 1;
        break;
      }
      if (action === 'prev') {
        page = Math.max(1, result.pagination.current_page - 1);
        break;
      }
      if (action === 'jump') {
        const target = await askPageNumber(
          `Lompat ke halaman (1-${result.pagination.total_pages})`,
          result.pagination.current_page,
          result.pagination.total_pages
        );
        if (target === null) return 'cancelled';
        page = target;
        break;
      }

      const extra = await onExtraAction(action);
      if (extra === 'cancelled') return 'cancelled';
      if (extra === 'reset') {
        page = 1;
        break;
      }
    }
  }
}

async function runHomeFlow() {
  let section = await select({
    message: 'Pilih bagian beranda',
    options: HOME_SECTION_OPTIONS,
  });
  if (handleCancel(section)) return 'cancelled';

  while (true) {
    const spin = spinner();
    spin.start(`Mengambil ${pc.cyan('home')} ${pc.dim(`(section=${section})`)}...`);
    let result;
    try {
      result = await scrapeHome({ section });
      const c = result.meta.counts;
      spin.stop(
        `${pc.green('OK')} ${pc.bold('Kuramanime Home')} ${pc.dim(
          `• hero=${c.hero} • ongoing=${c.ongoing} • finished=${c.finished} • movies=${c.movies} • top=${c.top_season}`
        )}`
      );
    } catch (error) {
      spin.stop(pc.red('Gagal mengambil beranda'));
      log.error(error.message);
      return 'menu';
    }

    console.log('');
    console.log(highlightJson(result));
    console.log('');

    const action = await select({
      message: 'Navigasi',
      options: [
        { value: 'section', label: 'Ganti bagian beranda', hint: `aktif: ${section}` },
        { value: 'refresh', label: 'Muat ulang' },
        { value: 'menu', label: 'Kembali ke menu utama' },
        { value: 'quit', label: 'Keluar' },
      ],
    });
    if (handleCancel(action)) return 'cancelled';
    if (action === 'quit') return 'quit';
    if (action === 'menu') return 'menu';
    if (action === 'section') {
      const next = await select({
        message: 'Pilih bagian beranda',
        options: HOME_SECTION_OPTIONS,
        initialValue: section,
      });
      if (handleCancel(next)) return 'cancelled';
      section = next;
    }
  }
}

async function runCatalogFlow() {
  let kind = await select({ message: 'Pilih katalog', options: CATALOG_KIND_OPTIONS });
  if (handleCancel(kind)) return 'cancelled';

  let orderBy = await select({ message: 'Urutkan berdasarkan', options: ORDER_OPTIONS });
  if (handleCancel(orderBy)) return 'cancelled';

  return runPaginatedFlow({
    stageLabel: kind,
    getDescriptor: (p) => `order=${orderBy}, page=${p}`,
    fetchPage: (p) => scrapeCatalog({ kind, orderBy, page: p }),
    getExtraActions: () => [
      { value: 'kind', label: 'Ganti katalog', hint: `aktif: ${kind}` },
      { value: 'order', label: 'Ganti urutan', hint: `aktif: ${orderBy}` },
    ],
    onExtraAction: async (action) => {
      if (action === 'kind') {
        const next = await select({
          message: 'Pilih katalog baru',
          options: CATALOG_KIND_OPTIONS,
          initialValue: kind,
        });
        if (handleCancel(next)) return 'cancelled';
        kind = next;
        return 'reset';
      }
      if (action === 'order') {
        const next = await select({
          message: 'Pilih urutan baru',
          options: ORDER_OPTIONS,
          initialValue: orderBy,
        });
        if (handleCancel(next)) return 'cancelled';
        orderBy = next;
        return 'reset';
      }
      return null;
    },
  });
}

async function runSearchFlow() {
  let query = await askRequiredText('Cari judul anime', 'naruto');
  if (query === null) return 'cancelled';
  let orderBy = await select({ message: 'Urutkan hasil', options: ORDER_OPTIONS });
  if (handleCancel(orderBy)) return 'cancelled';

  return runPaginatedFlow({
    stageLabel: 'search',
    getDescriptor: (p) => `q="${query}", order=${orderBy}, page=${p}`,
    fetchPage: (p) => scrapeSearch({ query, orderBy, page: p }),
    getExtraActions: () => [
      { value: 'query', label: 'Cari judul lain', hint: `aktif: "${query}"` },
      { value: 'order', label: 'Ganti urutan', hint: `aktif: ${orderBy}` },
    ],
    onExtraAction: async (action) => {
      if (action === 'query') {
        const next = await askRequiredText('Kata kunci baru', query);
        if (next === null) return 'cancelled';
        query = next;
        return 'reset';
      }
      if (action === 'order') {
        const next = await select({
          message: 'Pilih urutan baru',
          options: ORDER_OPTIONS,
          initialValue: orderBy,
        });
        if (handleCancel(next)) return 'cancelled';
        orderBy = next;
        return 'reset';
      }
      return null;
    },
  });
}

async function runGenreFlow() {
  const spin = spinner();
  spin.start('Mengambil daftar genre...');
  let genresRes;
  try {
    genresRes = await scrapeGenres();
    spin.stop(`${pc.green('OK')} ${genresRes.data.length} genre tersedia`);
  } catch (error) {
    spin.stop(pc.red('Gagal mengambil daftar genre'));
    log.error(error.message);
    return 'menu';
  }

  let slug = await select({
    message: 'Pilih genre',
    options: genresRes.data.map((g) => ({ value: g.slug, label: g.name, hint: g.slug })),
  });
  if (handleCancel(slug)) return 'cancelled';

  let orderBy = 'updated';
  return runPaginatedFlow({
    stageLabel: `genre:${slug}`,
    getDescriptor: (p) => `slug=${slug}, order=${orderBy}, page=${p}`,
    fetchPage: (p) => scrapeByGenre({ slug, orderBy, page: p }),
    getExtraActions: () => [
      { value: 'order', label: 'Ganti urutan', hint: `aktif: ${orderBy}` },
    ],
    onExtraAction: async (action) => {
      if (action !== 'order') return null;
      const next = await select({
        message: 'Pilih urutan baru',
        options: ORDER_OPTIONS,
        initialValue: orderBy,
      });
      if (handleCancel(next)) return 'cancelled';
      orderBy = next;
      return 'reset';
    },
  });
}

async function runScheduleFlow() {
  let day = await select({ message: 'Pilih hari rilis', options: SCHEDULE_DAY_OPTIONS });
  if (handleCancel(day)) return 'cancelled';

  return runPaginatedFlow({
    stageLabel: 'schedule',
    getDescriptor: (p) => `day=${day}, page=${p}`,
    fetchPage: (p) => scrapeSchedule({ day, page: p }),
    getExtraActions: () => [{ value: 'day', label: 'Ganti hari', hint: `aktif: ${day}` }],
    onExtraAction: async (action) => {
      if (action !== 'day') return null;
      const next = await select({
        message: 'Pilih hari rilis',
        options: SCHEDULE_DAY_OPTIONS,
        initialValue: day,
      });
      if (handleCancel(next)) return 'cancelled';
      day = next;
      return 'reset';
    },
  });
}

export async function runInteractiveCli() {
  console.log('');
  intro(
    `${pc.bgCyan(pc.black(' KURAMANIME SCRAPER '))} ${pc.dim(
      `target: ${CONFIG.source} • author: ${CONFIG.author}`
    )}`
  );

  while (true) {
    const choice = await select({
      message: 'Pilih modul scraping',
      options: [
        { value: 'home', label: 'Home Feed', hint: 'Hero, Ongoing, Finished, Movie & Top Season' },
        { value: 'catalog', label: 'Catalog Listing', hint: 'Ongoing, Finished, Upcoming, Movie, Donghua, All' },
        { value: 'search', label: 'Search Anime', hint: 'Cari anime berdasarkan kata kunci' },
        { value: 'genre', label: 'Browse Genre', hint: '79 genre anime + filter urutan' },
        { value: 'schedule', label: 'Jadwal Rilis', hint: 'Jadwal anime tayang Senin–Minggu' },
        { value: 'anime', label: 'Detail Anime & Episode', hint: 'Info lengkap, sinopsis, daftar episode & server' },
        { value: 'info', label: 'Info Target', hint: 'Konfigurasi aktif & catatan endpoint' },
        { value: 'quit', label: 'Keluar' },
      ],
    });

    if (handleCancel(choice)) return;
    if (choice === 'quit') {
      outro(pc.dim(`Sampai jumpa — ${CONFIG.author}`));
      return;
    }
    if (choice === 'info') {
      note(
        [
          `${pc.cyan('Target')} : ${CONFIG.baseUrl}`,
          `${pc.cyan('Author')} : ${CONFIG.author}`,
          `${pc.cyan('Modul')}  : home, catalog, search, genres, schedule, anime detail, episode`,
          `${pc.cyan('Mode')}   : stdout JSON (tanpa simpan file)`,
        ].join('\n'),
        'Konfigurasi Aktif'
      );
      continue;
    }

    let status = 'menu';
    if (choice === 'home') status = await runHomeFlow();
    else if (choice === 'catalog') status = await runCatalogFlow();
    else if (choice === 'search') status = await runSearchFlow();
    else if (choice === 'genre') status = await runGenreFlow();
    else if (choice === 'schedule') status = await runScheduleFlow();
    else if (choice === 'anime') status = await runAnimeDetailFlow();

    if (status === 'cancelled') return;
    if (status === 'quit') {
      outro(pc.dim(`Sampai jumpa — ${CONFIG.author}`));
      return;
    }
  }
}
