import { scrapeHome } from './scrapers/home.js';
import {
  scrapeCatalog,
  scrapeSearch,
  scrapeGenres,
  scrapeByGenre,
  scrapeSchedule,
} from './scrapers/list.js';
import { scrapeAnimeDetail, scrapeEpisode } from './scrapers/anime.js';
import { runInteractiveCli } from './cli/interactive.js';

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  const positional = [];

  for (const token of rest) {
    if (!token.startsWith('--')) {
      positional.push(token);
      continue;
    }
    const eqIndex = token.indexOf('=');
    if (eqIndex === -1) {
      flags[token.slice(2)] = true;
    } else {
      flags[token.slice(2, eqIndex)] = token.slice(eqIndex + 1);
    }
  }

  return { command, positional, flags };
}

function parsePage(flags) {
  return flags.page ? Number.parseInt(String(flags.page), 10) : 1;
}

function printJson(payload) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

function printHelp() {
  console.log(`Usage:
  node src/index.js                                                CLI interaktif
  node src/index.js home [--section=all]
  node src/index.js list [ongoing|finished|upcoming|movie|donghua|all] [--order=updated] [--page=1]
  node src/index.js search <query> [--order=latest] [--page=1]
  node src/index.js genres
  node src/index.js genre <slug> [--order=updated] [--page=1]
  node src/index.js schedule [all|monday..sunday|random] [--page=1]
  node src/index.js anime <id/slug|url>
  node src/index.js episode <id/slug|url> [ep]`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    await runInteractiveCli();
    return;
  }

  const { command, positional, flags } = parseArgs(argv);
  if (command === 'help' || command === '--help' || flags.help) {
    printHelp();
    return;
  }

  if (command === 'home') {
    const section = typeof flags.section === 'string' ? flags.section : 'all';
    printJson(await scrapeHome({ section }));
    return;
  }

  if (command === 'list' || command === 'catalog') {
    const kind = typeof flags.kind === 'string' ? flags.kind : positional[0] || 'ongoing';
    const orderBy = typeof flags.order === 'string' ? flags.order : 'updated';
    printJson(await scrapeCatalog({ kind, orderBy, page: parsePage(flags) }));
    return;
  }

  if (command === 'search') {
    const query = typeof flags.q === 'string' ? flags.q : positional.join(' ');
    const orderBy = typeof flags.order === 'string' ? flags.order : 'latest';
    printJson(await scrapeSearch({ query, orderBy, page: parsePage(flags) }));
    return;
  }

  if (command === 'genres') {
    printJson(await scrapeGenres());
    return;
  }

  if (command === 'genre') {
    const slug = typeof flags.slug === 'string' ? flags.slug : positional[0];
    const orderBy = typeof flags.order === 'string' ? flags.order : 'updated';
    printJson(await scrapeByGenre({ slug, orderBy, page: parsePage(flags) }));
    return;
  }

  if (command === 'schedule') {
    const day = typeof flags.day === 'string' ? flags.day : positional[0] || 'all';
    printJson(await scrapeSchedule({ day, page: parsePage(flags) }));
    return;
  }

  if (command === 'anime' || command === 'detail') {
    const ref = typeof flags.url === 'string' ? flags.url : positional[0];
    printJson(await scrapeAnimeDetail(ref, positional[1] || null));
    return;
  }

  if (command === 'episode') {
    const ref = typeof flags.url === 'string' ? flags.url : positional[0];
    const ep = typeof flags.ep === 'string' ? flags.ep : positional[1] || null;
    printJson(await scrapeEpisode(ref, ep));
    return;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(`[ERROR] ${error.message}`);
  process.exitCode = 1;
});
