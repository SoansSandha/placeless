import { INK } from './room/stubButtons';

// The form printed on a site ticket (DESIGN.md → Inputs): ink on coral or yellow paper,
// with 16px or more in every field so a phone never zooms in on it.
export const TICKET_LABEL = 'mb-2 block text-[15px] leading-[1.4] font-bold';
export const TICKET_INPUT =
  'h-[58px] w-full rounded-control border-3 border-ink bg-white px-4 text-[19px] font-semibold text-ink caret-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink';
export const TICKET_BUTTON = `${INK} min-h-[58px] rounded-control border-3 px-7 text-[19px] leading-[1.1] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink`;

// A page that shows a ticket gives it the homepage's width and edges, so it lands in the
// same place on every page.
export const TICKET_PAGE =
  'mx-auto w-full max-w-[1440px] px-[clamp(16px,6.5vw,96px)] pt-4 pb-[clamp(64px,8vw,120px)]';
