'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';

import 'swiper/css';

const stats = [
  { value: '4.9/5', label: 'Average rating' },
  { value: '10K+', label: 'Happy customers' },
  { value: '98%', label: 'Would recommend' },
  { value: '5000+', label: 'Five-star reviews' },
];

function Stars({ rating }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[...Array(5)].map((_, index) => (
        <Star
          key={index}
          className={`h-3.5 w-3.5 ${index < rating ? 'fill-[var(--theme-primary)] text-[var(--theme-primary)]' : 'text-[var(--theme-primary)]/25'}`}
          strokeWidth={1.5}
        />
      ))}
    </div>
  );
}

export default function Testimonials({ items = [] }) {
  const swiperRef = useRef(null);
  if (!items.length) return null;

  return (
    <section className="bg-[var(--theme-primary)] py-10 sm:py-16">
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8 md:pl-10">
          <div className="mx-auto max-w-2xl text-center sm:mx-0 sm:text-left">
            <div className="flex items-center justify-center gap-3 sm:justify-start">
              <span className="h-px w-10 bg-[var(--theme-secondary)]/70" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--theme-secondary)]">Customer love</p>
              <span className="h-px w-10 bg-[var(--theme-secondary)]/70 sm:hidden" />
            </div>
            <h2 className="mt-3 text-[1.65rem] font-bold tracking-tight text-[var(--theme-secondary)] sm:mt-4 sm:text-3xl md:text-4xl">
              What our customers say
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[var(--theme-secondary)]/85 sm:mx-0 sm:mt-3">
              Real notes from fleet owners, workshops, and EV riders who shop Prime Fast EV.
            </p>
          </div>

          <div className="hidden gap-2 sm:flex">
            <button
              type="button"
              aria-label="Previous reviews"
              onClick={() => swiperRef.current?.slidePrev()}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--theme-secondary)] bg-[var(--theme-secondary)] text-[var(--theme-primary)] shadow-sm transition hover:bg-[var(--brand-tint)]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next reviews"
              onClick={() => swiperRef.current?.slideNext()}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--theme-secondary)] bg-[var(--theme-secondary)] text-[var(--theme-primary)] shadow-sm transition hover:bg-[var(--brand-tint)]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <Swiper
          modules={[Autoplay]}
          loop={items.length > 6}
          grabCursor
          spaceBetween={14}
          slidesPerView={1.22}
          autoplay={{
            delay: 3200,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          breakpoints={{
            640: { slidesPerView: 2, spaceBetween: 16 },
            1280: { slidesPerView: 3, spaceBetween: 16 },
          }}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
        >
          {items.map((item) => (
            <SwiperSlide key={item.id} className="!h-auto">
              <article className="flex h-full flex-col rounded-2xl border border-[var(--theme-secondary)] bg-[var(--theme-secondary)] p-4 sm:rounded-3xl sm:p-6">
                <Stars rating={item.rating} />
                <p className="mt-3 flex-1 text-sm leading-relaxed text-neutral-700 sm:mt-4">&ldquo;{item.text}&rdquo;</p>
                <div className="mt-5 flex items-center gap-3 border-t border-[var(--theme-primary)]/20 pt-4 sm:mt-6 sm:pt-5">
                  <img src={item.avatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[var(--theme-primary)]/40 sm:h-11 sm:w-11" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-950">{item.name}</p>
                    <p className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--theme-primary)] sm:text-[11px] sm:tracking-[0.16em]">
                      {item.role} · {item.location}
                    </p>
                  </div>
                </div>
              </article>
            </SwiperSlide>
          ))}
        </Swiper>

        <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-3 md:grid-cols-4 md:gap-4">
          {stats.map((stat) => (
            <li key={stat.label} className="rounded-2xl border border-[var(--theme-secondary)] bg-[var(--theme-secondary)] px-3 py-4 text-center sm:px-4 sm:py-5">
              <p className="text-xl font-semibold tracking-tight text-[var(--theme-primary)] sm:text-2xl">{stat.value}</p>
              <p className="mt-1 text-[10px] font-medium uppercase leading-snug tracking-[0.12em] text-neutral-500 sm:text-[11px] sm:tracking-[0.16em]">
                {stat.label}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
