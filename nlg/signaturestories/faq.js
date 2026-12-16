'use strict';

const faq = document.querySelector('#cau-hoi-thuong-gap');

if (faq) {
  const questions = [...faq.querySelectorAll('details')];
  const pagination = faq.querySelector('.faq-pages');
  const pageSize = 5;
  const pageCount = Math.ceil(questions.length / pageSize);

  if (pagination && pageCount > 1) {
    const pageButtons = Array.from({ length: pageCount }, (_, pageIndex) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = String(pageIndex + 1);
      button.setAttribute('aria-label', (document.documentElement.lang === 'en' ? 'Page ' : 'Trang ') + (pageIndex + 1));
      button.addEventListener('click', () => showPage(pageIndex));
      pagination.append(button);
      return button;
    });

    function showPage(pageIndex) {
      const start = pageIndex * pageSize;
      questions.forEach((question, index) => {
        question.hidden = index < start || index >= start + pageSize;
        if (question.hidden) question.open = false;
      });
      pageButtons.forEach((button, index) => {
        if (index === pageIndex) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      });
    }

    showPage(0);
    pagination.hidden = false;
  }
}
