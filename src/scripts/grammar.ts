const sections = Array.from(document.querySelectorAll<HTMLElement>('.grammar-section'));
const links = document.querySelectorAll<HTMLAnchorElement>('.grammar-nav a');

function showGroup() {
  const target = document.getElementById(location.hash.slice(1));
  const section = target?.closest<HTMLElement>('.grammar-section') ?? sections[0];
  for (const item of sections) item.hidden = item !== section;
  for (const link of links) {
    if (link.hash === `#${section.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }

  // 浏览器处理锚点时，其他组可能仍处于隐藏状态。
  if (target?.matches('.grammar-lesson')) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  } else if (target === section) {
    section.scrollIntoView({ block: 'start' });
  }
}

showGroup();
window.addEventListener('hashchange', showGroup);
