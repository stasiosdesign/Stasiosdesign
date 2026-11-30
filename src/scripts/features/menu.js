/* ---------------------------------------------------------------------------
   MENU  (shell feature)

   The side menu opens and closes through Webflow interactions on its two
   buttons: the floating round button (#hamburger-menu) and the "Menu" button
   in the tablet and phone bar (.tablet-nav-right). Each button's first click
   plays "Menu IN" and its second "Menu OUT", so the button that opened the
   menu is the one that closes it. This feature keeps track of which one that
   is and adds what Webflow does not:

   - the page stops scrolling while the menu is open. Lenis is paused, which
     sets overflow: hidden on <html>; the page itself never moves, so sticky
     elements stay where they are (the old lock fixed <body> in place, which
     knocked every sticky element out of position);
   - a click anywhere outside the menu, or Escape, closes it, by clicking the
     button that opened it, so the closing animation is Webflow's own.
--------------------------------------------------------------------------- */
const TRIGGERS = '#hamburger-menu, .tablet-nav-right';

export const menu = {
  name: 'menu',
  mount() {
    const panel = document.querySelector('.menu-container');
    if (!panel) return;
    let opener = null;

    const lenis = () => window.lenis;
    function setOpen(trigger) {
      opener = trigger;
      document.documentElement.classList.toggle('menu-open', !!trigger);
      if (trigger) lenis()?.stop();
      else lenis()?.start();
    }

    function close() {
      // Webflow's own "Menu OUT"; the click comes back through the listener below.
      if (opener) opener.click();
    }

    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const trigger = target.closest(TRIGGERS);

      if (trigger) {
        // Webflow's button links are href="#": never jump or change the address.
        event.preventDefault();
        if (!opener) setOpen(trigger);
        else if (trigger === opener) setOpen(null);
        return;
      }

      // Outside the menu while it is open: close it, and let nothing behind
      // the dimmed page act on this click.
      if (opener && !panel.contains(target)) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }, true);

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && opener) close();
    });
  },
};
