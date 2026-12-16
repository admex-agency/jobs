'use strict';

const endpoint = '';
const form = document.querySelector('#story-form');
const fields = document.querySelector('#story-fields');
const button = document.querySelector('#send-story');
const originalButtonLabel = button.innerHTML;
const storyMessages = document.documentElement.lang === 'en' ? {
  closed: 'Video submissions have closed. You can find the results on Nam Long Group’s Facebook page.',
  unavailable: 'Submissions through this form are not open yet. Follow Nam Long Group on Facebook for program updates.',
  invalidLinks: 'Enter up to 20 valid links beginning with https:// or http://.',
  invalidPhone: 'Please check your phone number.',
  submitting: 'Submitting…',
  pending: 'Waiting for submission confirmation.',
  timeout: 'We haven’t received confirmation yet. Your details are still in the form. Try again or share your link in the comments on the launch post.',
  saved: 'We received your video links. Thank you for sharing your Nam Long story.',
  closedByServer: 'The submission form is closed. Results are posted on Nam Long Group’s Facebook page.',
  error: 'We couldn’t save your links. Check your details and try again.',
} : {
  closed: 'Chương trình đã kết thúc nhận link. Bạn có thể xem kết quả trên Fanpage Nam Long Group.',
  unavailable: 'Form chưa mở tiếp nhận. Theo dõi Fanpage Nam Long Group để cập nhật chương trình.',
  invalidLinks: 'Vui lòng nhập tối đa 20 đường link hợp lệ bắt đầu bằng https:// hoặc http://.',
  invalidPhone: 'Vui lòng kiểm tra lại số điện thoại.',
  submitting: 'Đang gửi…',
  pending: 'Đang chờ xác nhận từ chương trình.',
  timeout: 'Chưa nhận được xác nhận. Thông tin vẫn còn trên form. Bạn có thể bấm gửi lại hoặc bình luận link dưới bài phát động.',
  saved: 'Chương trình đã nhận link clip của bạn. Cảm ơn bạn đã chia sẻ câu chuyện về Nam Long.',
  closedByServer: 'Form đã đóng. Kết quả được cập nhật trên Fanpage Nam Long Group.',
  error: 'Chưa lưu được link. Vui lòng kiểm tra thông tin và thử lại.',
};
const feedback = document.querySelector('#form-status');
const linksInput = form.elements.links;
const phoneInput = form.elements.phone;
const firstDay = Date.parse('2026-12-01T00:00:00+07:00');
const closing = Date.parse('2027-03-01T00:00:00+07:00');

let previousFields = '';
let requestId = '';
let waiting = false;
let deadline;

function showStatus(message, state, focus = false) {
  feedback.textContent = message;
  feedback.dataset.state = state;
  if (focus) feedback.focus({ preventScroll: true });
}

function restoreButton() {
  clearTimeout(deadline);
  waiting = false;
  button.disabled = false;
  button.innerHTML = originalButtonLabel;
  form.removeAttribute('aria-busy');
}

function updateAvailability() {
  const now = Date.now();
  if (now >= closing) {
    fields.disabled = true;
    showStatus(storyMessages.closed, 'info');
    return false;
  }
  if (now < firstDay || !endpoint) {
    fields.disabled = true;
    showStatus(storyMessages.unavailable, 'info');
    return false;
  }
  return true;
}

if (updateAvailability()) {
  form.action = endpoint;
  fields.disabled = false;
}

form.addEventListener('input', (event) => {
  if (waiting) return;
  if (event.target === linksInput || event.target === phoneInput) event.target.setCustomValidity('');
  if (feedback.dataset.state === 'error') showStatus('', '');
});

form.addEventListener('submit', (event) => {
  if (waiting || !updateAvailability()) {
    event.preventDefault();
    return;
  }
  const links = [...new Set(linksInput.value.trim().split(/\s+/))];
  const validLinks = links.length <= 20 && links.every((link) =>
    link.length <= 500 && /^https?:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(link)
  );
  linksInput.setCustomValidity(validLinks ? '' : storyMessages.invalidLinks);
  const phone = phoneInput.value.trim();
  const digits = phone.replace(/\D/g, '').length;
  const validPhone = /^[+\d(). -]{8,24}$/.test(phone) && digits >= 8 && digits <= 15;
  phoneInput.setCustomValidity(validPhone ? '' : storyMessages.invalidPhone);
  for (const field of [form.elements.fullName, form.elements.company]) field.value = field.value.trim();
  if (!form.reportValidity()) {
    event.preventDefault();
    return;
  }

  linksInput.value = links.join('\n');
  const current = JSON.stringify(['fullName', 'phone', 'email', 'company', 'links'].map(name => form.elements[name].value));
  if (current !== previousFields) {
    requestId = crypto.randomUUID();
    previousFields = current;
  }
  form.elements.submissionId.value = requestId;
  waiting = true;
  button.disabled = true;
  button.textContent = storyMessages.submitting;
  form.setAttribute('aria-busy', 'true');
  showStatus(storyMessages.pending, 'pending');
  deadline = setTimeout(() => {
    restoreButton();
    showStatus(storyMessages.timeout, 'error', true);
  }, 30000);
});

window.addEventListener('message', (event) => {
  if (!requestId || !/^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/.test(event.origin)) return;
  const result = event.data;
  if (result?.source !== 'nam-long-signature-stories' || result.id !== requestId) return;

  restoreButton();
  if (result.status === 'saved') {
    const current = JSON.stringify(['fullName', 'phone', 'email', 'company', 'links'].map(name => form.elements[name].value));
    if (current === previousFields) form.reset();
    requestId = '';
    previousFields = '';
    showStatus(storyMessages.saved, 'saved', true);
  } else if (result.status === 'closed') {
    fields.disabled = true;
    showStatus(storyMessages.closedByServer, 'info', true);
  } else {
    showStatus(storyMessages.error, 'error', true);
  }
});
