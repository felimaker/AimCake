// Scroll-triggered reveal animations
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// View mode switcher: Todo / Solo Video / Solo Contenido
const viewButtons = document.querySelectorAll('.pill-btn');
const videoSection = document.querySelector('[data-section="video"]');
const contentWrapper = document.querySelector('[data-section="content"]');

viewButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    viewButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const mode = btn.dataset.view;

    if (mode === 'all') {
      videoSection.classList.remove('hidden');
      contentWrapper.classList.remove('hidden');
    } else if (mode === 'video') {
      videoSection.classList.remove('hidden');
      contentWrapper.classList.add('hidden');
      videoSection.scrollIntoView({ behavior: 'smooth' });
    } else if (mode === 'content') {
      videoSection.classList.add('hidden');
      contentWrapper.classList.remove('hidden');
    }
  });
});

// Approval Modal
const modal = document.getElementById('approveModal');
const openBtn = document.getElementById('openApproveBtn');
const closeBtn = document.getElementById('closeModalBtn');
const confirmBtn = document.getElementById('confirmApproveBtn');
const modalForm = document.getElementById('modalForm');
const modalSuccess = document.getElementById('modalSuccess');
const whatsappLink = document.getElementById('whatsappLink');

openBtn.addEventListener('click', () => {
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
});

const closeModal = () => {
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
};

closeBtn.addEventListener('click', closeModal);
modal.querySelector('.modal-backdrop').addEventListener('click', closeModal);

confirmBtn.addEventListener('click', () => {
  const name = document.getElementById('approverName').value.trim() || 'Vilma Ocampo';
  const notes = document.getElementById('approverNotes').value.trim();
  const msg = encodeURIComponent(
    `Hola Carlos, soy ${name} (Starmedica). Apruebo la propuesta "Executive Communication Experience" por $2.400.000 COP.${notes ? ` Notas: ${notes}` : ''}`
  );
  whatsappLink.href = `https://wa.me/?text=${msg}`;

  modalForm.classList.add('hidden');
  modalSuccess.classList.remove('hidden');
});
