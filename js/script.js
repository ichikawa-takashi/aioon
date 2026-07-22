const header = document.querySelector(".header");
const menuButton = document.querySelector(".header__menu-button");
const menuLinks = document.querySelectorAll(".header__nav a");

const closeMenu = () => {
  header.classList.remove("is-open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "メニューを開く");
};

const openMenu = () => {
  header.classList.add("is-open");
  menuButton.setAttribute("aria-expanded", "true");
  menuButton.setAttribute("aria-label", "メニューを閉じる");
};

menuButton.addEventListener("click", () => {
  if (header.classList.contains("is-open")) {
    closeMenu();
    return;
  }

  openMenu();
});

menuLinks.forEach((link) => {
  link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("is-open")) {
    closeMenu();
    menuButton.focus();
  }
});

window.addEventListener("resize", () => {
  if (window.matchMedia("(min-width: 768px)").matches) {
    closeMenu();
  }
});

const worrySwiperEl = document.querySelector("[data-worry-swiper]");

if (worrySwiperEl && window.Swiper) {
  const spMedia = window.matchMedia("(max-width: 767px)");
  let worrySwiper = null;

  const syncWorrySwiper = () => {
    if (spMedia.matches && !worrySwiper) {
      worrySwiper = new Swiper(worrySwiperEl, {
        slidesPerView: 1.1,
        spaceBetween: 16,
        centeredSlides: true,
        rewind: true,
        autoplay: {
          delay: 3000,
          disableOnInteraction: false,
        },
        pagination: {
          el: ".worry__pagination",
          clickable: true,
        },
      });
      return;
    }

    if (!spMedia.matches && worrySwiper) {
      worrySwiper.destroy(true, true);
      worrySwiper = null;
    }
  };

  syncWorrySwiper();
  spMedia.addEventListener("change", syncWorrySwiper);
}

const logoSwiperEl = document.querySelector("[data-logo-swiper]");

if (logoSwiperEl && window.Swiper) {
  new Swiper(logoSwiperEl, {
    slidesPerView: "auto",
    spaceBetween: 40,
    loop: true,
    speed: 6000,
    allowTouchMove: false,
    autoplay: {
      delay: 0,
      disableOnInteraction: false,
      pauseOnMouseEnter: false,
    },
  });
}

if (window.ScrollHint) {
  new ScrollHint(".js-scrollable", {
    suggestiveShadow: true,
    i18n: {
      scrollable: "スクロールできます",
    },
  });
}

const heroEl = document.querySelector(".hero");
const floatingBadges = document.querySelector(".store-badges--floating");
const footerEl = document.querySelector(".footer");

if (heroEl && floatingBadges && footerEl) {
  const HIDE_BUFFER = 24;
  let showAfterY = 0;
  let isVisible = false;

  const measure = () => {
    const heroRect = heroEl.getBoundingClientRect();
    showAfterY = heroRect.bottom + window.scrollY - window.innerHeight;
    applyState();
  };

  const applyState = () => {
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const badgesHeight = floatingBadges.getBoundingClientRect().height;
    const bottomGap = parseFloat(getComputedStyle(floatingBadges).bottom) || 16;
    const badgesFloatTop = viewportHeight - bottomGap - badgesHeight;
    const footerTop = footerEl.getBoundingClientRect().top;

    const pastHero = scrollY >= showAfterY;
    const nearFooter = footerTop <= badgesFloatTop + HIDE_BUFFER;
    const shouldShow = pastHero && !nearFooter;

    if (shouldShow !== isVisible) {
      floatingBadges.classList.toggle("is-visible", shouldShow);
      isVisible = shouldShow;
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      applyState();
      ticking = false;
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  measure();
}

document.querySelectorAll(".faq__item").forEach((details) => {
  const summary = details.querySelector(".faq__question");
  const content = details.querySelector(".faq__answer");
  let animation = null;
  let isClosing = false;
  let isExpanding = false;

  if (details.open) {
    details.classList.add("faq__item--open");
  }

  const onAnimationFinish = (open) => {
    details.open = open;
    animation = null;
    isClosing = false;
    isExpanding = false;
    details.style.height = "";
    details.style.overflow = "";
  };

  const shrink = () => {
    isClosing = true;
    details.classList.remove("faq__item--open");

    const startHeight = `${details.offsetHeight}px`;
    const endHeight = `${summary.offsetHeight}px`;

    if (animation) animation.cancel();

    details.style.overflow = "hidden";
    animation = details.animate(
      { height: [startHeight, endHeight] },
      { duration: 300, easing: "ease-out" }
    );
    animation.onfinish = () => onAnimationFinish(false);
    animation.oncancel = () => {
      isClosing = false;
    };
  };

  const expand = () => {
    isExpanding = true;
    details.classList.add("faq__item--open");

    const startHeight = `${details.offsetHeight}px`;
    const endHeight = `${summary.offsetHeight + content.offsetHeight}px`;

    if (animation) animation.cancel();

    details.style.overflow = "hidden";
    animation = details.animate(
      { height: [startHeight, endHeight] },
      { duration: 300, easing: "ease-out" }
    );
    animation.onfinish = () => onAnimationFinish(true);
    animation.oncancel = () => {
      isExpanding = false;
    };
  };

  const open = () => {
    details.style.height = `${details.offsetHeight}px`;
    details.open = true;
    window.requestAnimationFrame(() => expand());
  };

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    details.style.overflow = "hidden";

    if (isClosing || !details.open) {
      open();
    } else if (isExpanding || details.open) {
      shrink();
    }
  });
});
