// SHOW/HIDE HAMBURGER MENU AFTER SCROLLING - shell feature

export const hamburgerAutoHide = {
  name: 'hamburgerAutoHide',
  mount() {
    const hamburgerMenu = document.querySelector('#hamburger-menu');
    if (!hamburgerMenu) return;

    // Hidden from the start, without a transition, so it never flashes on
    // load; the transition is for showing and hiding it afterwards.
    hamburgerMenu.style.opacity = '0';
    hamburgerMenu.style.transform = 'scale(0)';
    requestAnimationFrame(() => {
      hamburgerMenu.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
    });

    let isMenuVisible = false;
    let pending = 0;

    function showMenu() {
      hamburgerMenu.style.opacity = '1';
      hamburgerMenu.style.transform = 'scale(1)';
      isMenuVisible = true;
    }
    function hideMenu() {
      hamburgerMenu.style.opacity = '0';
      hamburgerMenu.style.transform = 'scale(0)';
      isMenuVisible = false;
    }
    // While the menu is open (menu.js) the button is its close button: it stays.
    function isScrollDisabled() { return document.documentElement.classList.contains('menu-open'); }

    function update() {
      pending = 0;
      const scrollY = window.scrollY || window.pageYOffset;
      const triggerPoint = window.innerHeight * 2.2;
      if (scrollY >= triggerPoint && !isMenuVisible && !isScrollDisabled()) {
        showMenu();
      } else if (scrollY < triggerPoint && isMenuVisible && !isScrollDisabled()) {
        hideMenu();
      }
    }

    // Lenis emits scroll continuously, so keep at most one pending check.
    window.addEventListener('scroll', () => {
      if (!pending) pending = setTimeout(update, 50);
    }, { passive: true });

    hamburgerMenu.addEventListener('click', () => {
      if (isMenuVisible && isScrollDisabled()) showMenu();
    });
  },
};
