const library = document.querySelector<HTMLElement>('.listening-library')!;
const tabs = library.querySelectorAll<HTMLAnchorElement>('.level-switch a');
const levels = [...library.querySelectorAll<HTMLElement>('.lesson-level')];
const query = library.querySelector<HTMLInputElement>('#lesson-query')!;
const count = library.querySelector<HTMLElement>('#lesson-count')!;
const empty = library.querySelector<HTMLElement>('.lesson-empty')!;
const previousState = new Map<HTMLDetailsElement, boolean>();

const normalize = (value: string) => value.trim().toLowerCase().replace(/[’']/g, '');

function filterLessons() {
  const search = normalize(query.value);
  const number = search.match(/^(?:第|lesson)?\s*(\d+)\s*课?$/)?.[1];
  const active = levels.find((level) => !level.hidden)!;
  let matches = 0;

  for (const block of active.querySelectorAll<HTMLDetailsElement>('.lesson-block')) {
    const before = matches;
    for (const link of block.querySelectorAll<HTMLAnchorElement>('.voa-lesson')) {
      const title = link.querySelector('[lang="en"]')!.textContent ?? '';
      const visible = number
        ? Number(link.dataset.lesson ?? link.dataset.level2Lesson) === Number(number)
        : normalize(title).includes(search);
      link.closest('li')!.hidden = !visible;
      if (visible) matches++;
    }
    block.hidden = matches === before;
    if (search) {
      if (!previousState.has(block)) previousState.set(block, block.open);
      block.open = !block.hidden;
    } else if (previousState.has(block)) {
      block.open = previousState.get(block)!;
      previousState.delete(block);
    }
  }

  const reviews = active.querySelector<HTMLElement>('.lesson-reviews');
  if (reviews) reviews.hidden = Boolean(search);
  count.textContent = search && matches ? `找到 ${matches} 课` : '';
  empty.hidden = matches !== 0;
}

function clearSearch() {
  if (query.value || previousState.size) {
    query.value = '';
    filterLessons();
  }
}

function showLevel(level: HTMLElement) {
  clearSearch();
  for (const item of levels) item.hidden = item !== level;
  for (const tab of tabs) {
    if (tab.hash === '#' + level.id) tab.setAttribute('aria-current', 'true');
    else tab.removeAttribute('aria-current');
  }
}

query.addEventListener('input', filterLessons);
library.querySelector('#clear-lessons')!.addEventListener('click', () => {
  clearSearch();
  query.focus();
});
library.querySelector<HTMLElement>('.lesson-search')!.hidden = false;

const units = [...document.querySelectorAll<HTMLElement>('.unit')];
const nav = document.querySelectorAll<HTMLAnchorElement>('.study-nav a');

function followHash() {
  const target = document.getElementById(location.hash.slice(1));
  const level = target?.closest<HTMLElement>('.lesson-level');
  const unit = level ? null : target?.closest<HTMLElement>('.unit') ?? units[0];
  const active = level ?? unit;
  library.hidden = !level;
  if (level) showLevel(level);
  for (const item of units) item.hidden = item !== unit;
  for (const link of nav) {
    if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  const block = target?.closest('details');
  if (block && target) {
    block.open = true;
    target.scrollIntoView({ block: 'center' });
    target.querySelector('a')?.focus({ preventScroll: true });
  } else if (target) {
    const top = level ? library : unit;
    top?.scrollIntoView({ block: 'start' });
  }
}

window.addEventListener('hashchange', followHash);
followHash();
