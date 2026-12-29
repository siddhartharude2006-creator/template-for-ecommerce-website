/** FAQ page: one answer open at a time. A file, not inline, because the site's Content-Security-Policy blocks inline scripts. */
const items = document.querySelectorAll('#faq-accordion .faq-item');

items.forEach((item) => {
  const button = item.querySelector('.faq-question');
  const answer = item.querySelector('.faq-answer');
  answer.style.display = 'none';
  button.setAttribute('aria-expanded', 'false');

  button.addEventListener('click', () => {
    const willOpen = !item.classList.contains('active');
    items.forEach((other) => {
      other.classList.remove('active');
      other.querySelector('.faq-question')?.setAttribute('aria-expanded', 'false');
      other.querySelector('.faq-answer').style.display = 'none';
    });
    if (willOpen) {
      item.classList.add('active');
      button.setAttribute('aria-expanded', 'true');
      answer.style.display = 'block';
    }
  });
});
