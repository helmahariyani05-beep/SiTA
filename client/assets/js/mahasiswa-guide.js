(() => {
    window.SiTAAuth.mountNavbar('guide');

    function initGuideAccordion() {
        const items = Array.from(document.querySelectorAll('.sita-guide-item'));
        if (!items.length) {
            return;
        }

        const setOpen = (item, open) => {
            const trigger = item.querySelector('.sita-guide-trigger');
            const panel = item.querySelector('.sita-guide-panel');
            item.classList.toggle('is-open', open);
            if (trigger) {
                trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
            }
            if (panel) {
                if (open) {
                    panel.removeAttribute('inert');
                } else {
                    panel.setAttribute('inert', '');
                }
            }
        };

        items.forEach((item) => {
            const trigger = item.querySelector('.sita-guide-trigger');
            if (!trigger) {
                return;
            }
            trigger.addEventListener('click', () => {
                const willOpen = !item.classList.contains('is-open');
                items.forEach((other) => setOpen(other, other === item && willOpen));
            });
            setOpen(item, false);
        });
    }

    async function init() {
        const user = await window.SiTAAuth.requireMahasiswaSession();
        if (!user) {
            return;
        }
        initGuideAccordion();
    }

    init();
})();
