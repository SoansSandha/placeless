// The site's ticket number. Decoration, so screen readers skip it; the sample stub on the
// homepage carries the same number.
const SERIAL = '004217';

const SERIAL_PRINT =
  'text-[20px] leading-none font-bold font-stretch-[70%] tracking-[0.06em] text-ink-on-stock tabular-nums';

/**
 * The paper ticket of the site pages: a coral body and a yellow stub, torn along a line
 * of punched holes. From 980px it lies on its side, slightly askew, with the stub on the
 * right; below, it stands upright with the stub under a horizontal tear line. Both
 * halves print the same serial.
 *
 * `body` and `stub` are what each half holds. The body is a section named by
 * `labelledBy`; the stub is one too when it has a heading (`stubLabelledBy`).
 */
export function Ticket({ labelledBy, body, stub, stubId, stubLabelledBy }) {
  const StubElement = stubLabelledBy ? 'section' : 'div';

  return (
    // The notches clip box-shadow, so the ticket's shadow comes from this wrapper.
    <div className="mx-auto grid max-w-[1248px] text-ink drop-shadow-ticket min-[980px]:-rotate-[1.2deg] min-[980px]:grid-cols-[minmax(0,900fr)_minmax(300px,348fr)]">
      <section
        aria-labelledby={labelledBy}
        className="relative col-start-1 row-start-1 rounded-tl-ticket bg-coral px-[clamp(24px,4.2vw,60px)] pt-16 pb-[clamp(40px,4vw,56px)] notch-x [--notch-at:100%] [--notch-radius:22px] max-[980px]:rounded-tr-ticket min-[980px]:col-start-1 min-[980px]:rounded-bl-ticket min-[980px]:pt-[clamp(40px,4vw,56px)] min-[980px]:notch-y"
      >
        <span aria-hidden="true" className={`absolute top-6 right-6 min-[980px]:top-7 min-[980px]:right-8 ${SERIAL_PRINT}`}>
          No {SERIAL}
        </span>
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
        className="relative col-start-1 row-start-2 rounded-br-ticket bg-yellow px-[clamp(24px,3vw,44px)] pt-12 pb-[88px] notch-x [--notch-at:0%] [--notch-radius:22px] max-[980px]:rounded-bl-ticket min-[980px]:col-start-2 min-[980px]:row-start-1 min-[980px]:rounded-tr-ticket min-[980px]:pt-[clamp(40px,4vw,56px)] min-[980px]:notch-y"
      >
        {stub}
        <span aria-hidden="true" className={`absolute bottom-8 left-[clamp(24px,3vw,44px)] ${SERIAL_PRINT}`}>
          No {SERIAL}
        </span>
      </StubElement>
    </div>
  );
}

function PrintedField({ label, children }) {
  return (
    <div className="border-t-3 border-dotted border-ink pt-2.5">
      <dt className="text-label uppercase text-ink-on-stock">{label}</dt>
      <dd className="mt-1 text-value font-stretch-[75%]">{children}</dd>
    </div>
  );
}

/** What every ticket prints under its headline: the terms of the game in four fields. */
export function TicketFacts() {
  return (
    <dl className="mt-9 grid grid-cols-2 gap-x-7 gap-y-4 min-[980px]:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.6fr)]">
      <PrintedField label="Location">Secret</PrintedField>
      <PrintedField label="Players">3–15</PrintedField>
      <PrintedField label="Price">Free</PrintedField>
      <PrintedField label="Where">On a call or at one table</PrintedField>
    </dl>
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
