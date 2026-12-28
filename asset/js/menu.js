/**
 * Menu behaviour. Without this script every menu section is a plain link.
 */
(function () {
    const header = document.getElementById('site-header');
    if (!header) {
        return;
    }
    const wide = window.matchMedia('(min-width: 1300px)');
    const menu = header.querySelector('.site-menu');
    const menuToggle = header.querySelector('.menu-toggle');
    const searchToggle = header.querySelector('.search-toggle');
    const search = header.querySelector('.site-search');
    const scrim = header.querySelector('.menu-scrim');
    const sectionToggles = Array.from(header.querySelectorAll('.section-toggle'));

    const setOpen = (button, open) => button.setAttribute('aria-expanded', String(open));
    const isOpen = (button) => button.getAttribute('aria-expanded') === 'true';
    const update = () => {
        scrim.hidden = !(wide.matches && (sectionToggles.some(isOpen) || isOpen(searchToggle)));
        document.documentElement.classList.toggle('menu-open', !wide.matches && isOpen(menuToggle));
    };
    const closePanels = () => {
        sectionToggles.concat(searchToggle).forEach((button) => setOpen(button, false));
        update();
    };
    const toggle = (button) => {
        const open = !isOpen(button);
        closePanels();
        setOpen(button, open);
        update();
    };

    sectionToggles.forEach((button) => button.addEventListener('click', () => toggle(button)));
    searchToggle.addEventListener('click', () => {
        toggle(searchToggle);
        if (isOpen(searchToggle)) {
            const field = search.querySelector('input[type="text"], input[type="search"]');
            if (field) {
                field.focus();
            }
        }
    });
    menuToggle.addEventListener('click', () => {
        setOpen(menuToggle, !isOpen(menuToggle));
        closePanels();
    });
    scrim.addEventListener('click', closePanels);
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') {
            return;
        }
        const openButton = sectionToggles.concat(searchToggle).find(isOpen)
            || (isOpen(menuToggle) ? menuToggle : null);
        if (!openButton) {
            return;
        }
        setOpen(openButton, false);
        update();
        openButton.focus();
    });
    header.addEventListener('focusout', (event) => {
        if (wide.matches && event.relatedTarget && !header.contains(event.relatedTarget)) {
            closePanels();
        }
    });
    wide.addEventListener('change', () => {
        setOpen(menuToggle, false);
        closePanels();
    });
}());
