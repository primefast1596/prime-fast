const PHRASE = 'Flash sale: trendy styles discounted!';

function TickerHalf({ hidden }) {
  return (
    <p className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {Array.from({ length: 6 }, (_, index) => (
        <span
          key={index}
          className="flex items-center text-sm font-semibold uppercase tracking-[0.14em] text-[var(--theme-secondary)] sm:text-[15px]"
        >
          <span className="mx-5 text-base font-medium tracking-normal text-[var(--theme-secondary)]/75" aria-hidden>
            —
          </span>
          {PHRASE}
        </span>
      ))}
    </p>
  );
}

export default function OfferCarousel() {
  return (
    <section className="overflow-hidden border-b border-black/10 bg-[var(--theme-primary)]" aria-label="Store offers">
      <div className="flex w-max animate-offer-marquee py-3 hover:[animation-play-state:paused] motion-reduce:animate-none sm:py-3.5">
        <TickerHalf />
        <TickerHalf hidden />
      </div>
    </section>
  );
}
