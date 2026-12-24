/**
 * The paper ticket of the site pages: a coral body and a yellow stub, torn along a line
 * of punched holes. From 980px it lies on its side, square to the page, with the stub on
 * the right; below, it stands upright with the stub under a horizontal tear line. It
 * prints only what the player reads or fills in: no serial, no tilt. On its side, each half
 * is a column, so a form can sit at its foot (mt-auto) level with the one beside it.
 *
 * `body` and `stub` are what each half holds. The body is a section named by
 * `labelledBy`; the stub is one too when it has a heading (`stubLabelledBy`).
 */
export function Ticket({ labelledBy, body, stub, stubId, stubLabelledBy }) {
  const StubElement = stubLabelledBy ? 'section' : 'div';

  return (
    // The notches clip box-shadow, so the ticket's shadow comes from this wrapper.
    <div className="mx-auto grid max-w-[1248px] text-ink drop-shadow-ticket min-[980px]:grid-cols-[minmax(0,900fr)_minmax(300px,348fr)]">
      <section
        aria-labelledby={labelledBy}
        className="relative col-start-1 row-start-1 rounded-tl-ticket bg-coral px-[clamp(24px,4.2vw,60px)] py-[clamp(40px,4vw,56px)] notch-x [--notch-at:100%] [--notch-radius:22px] max-[980px]:rounded-tr-ticket min-[980px]:col-start-1 min-[980px]:flex min-[980px]:flex-col min-[980px]:rounded-bl-ticket min-[980px]:notch-y"
      >
        {body}
      </section>

      {/* The tear line between the body and the stub, punched through both papers. It
          sits outside the stub, whose notch mask would clip its other half. */}
      <span
        aria-hidden="true"
        className="pointer-events-none z-10 col-start-1 row-start-2 mx-[26px] h-3.5 -translate-y-1/2 self-start perforation-x holes-counter [--hole-radius:4.5px] [--hole-pitch:22px] min-[980px]:col-start-2 min-[980px]:row-start-1 min-[980px]:mx-0 min-[980px]:my-[26px] min-[980px]:h-auto min-[980px]:w-3.5 min-[980px]:-translate-x-1/2 min-[980px]:translate-y-0 min-[980px]:self-stretch min-[980px]:justify-self-start min-[980px]:perforation-y"
      />

      <StubElement
        id={stubId}
        aria-labelledby={stubLabelledBy}
        className="relative col-start-1 row-start-2 rounded-br-ticket bg-yellow px-[clamp(24px,4.2vw,60px)] pt-12 pb-[clamp(40px,4vw,56px)] notch-x [--notch-at:0%] [--notch-radius:22px] max-[980px]:rounded-bl-ticket min-[980px]:col-start-2 min-[980px]:row-start-1 min-[980px]:flex min-[980px]:flex-col min-[980px]:rounded-tr-ticket min-[980px]:px-[clamp(24px,3vw,44px)] min-[980px]:pt-[clamp(40px,4vw,56px)] min-[980px]:notch-y"
      >
        {stub}
      </StubElement>
    </div>
  );
}

/**
 * A fact printed on a ticket: a label over a value, under a dotted ink rule. Its two rows are
 * TicketFields' own, so a label on two lines keeps the values beside it level.
 */
export function PrintedField({ label, children }) {
  return (
    <div className="row-span-2 grid grid-rows-subgrid gap-y-1 border-t-3 border-dotted border-ink pt-2.5">
      <dt className="text-label uppercase text-ink-on-stock">{label}</dt>
      <dd className="min-w-0 text-value font-stretch-[75%] break-words min-[360px]:text-balance">{children}</dd>
    </div>
  );
}

/** Four printed fields under a ticket's headline; the fourth column is the widest. */
export function TicketFields({ children }) {
  return (
    <dl className="mt-9 grid grid-cols-2 gap-x-7 gap-y-4 min-[980px]:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.6fr)]">
      {children}
    </dl>
  );
}

/** What the entry ticket prints under its headline: the terms of the game. */
export function TicketFacts() {
  return (
    <TicketFields>
      <PrintedField label="Location">Secret</PrintedField>
      <PrintedField label="Players">3–15</PrintedField>
      <PrintedField label="Price">Free</PrintedField>
      <PrintedField label="Where">On a call or at one table</PrintedField>
    </TicketFields>
  );
}

/** A form error printed on the paper: in ink like everything else on it (DESIGN.md → Inputs). */
export function TicketError({ id, children, alert = false }) {
  return (
    <p id={id} role={alert ? 'alert' : undefined} className="mt-2 text-small font-bold text-ink">
      {children}
    </p>
  );
}
