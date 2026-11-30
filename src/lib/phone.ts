/** A tel: link for a UK number as the CMS writes it ("07468 493102"): no spaces, and the
    international +44 form, so it dials from any phone, including one abroad. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '').replace(/^0/, '+44')}`;
