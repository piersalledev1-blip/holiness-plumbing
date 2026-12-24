/* =========================================================
   HOLINESS PLUMBING — MOTION LAYER
   Smooth scrolling with Lenis + section reveals with
   GSAP ScrollTrigger, matching the agency-starter setup.
   Loaded after the self-hosted vendor scripts:
   assets/vendor/gsap.min.js, ScrollTrigger.min.js, lenis.min.js.
   Progressive enhancement: the site works fully without JS,
   and all motion is skipped when reduced motion is requested.
========================================================= */
(function () {
    "use strict";

    document.documentElement.classList.add("lively-ready");

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    var Lenis = window.Lenis;
    var hasGsap = !!(gsap && ScrollTrigger);

    /* -----------------------------------------------------
       1. WHATSAPP FLOAT — entrance after load
    ----------------------------------------------------- */
    function showWa() {
        var wa = document.querySelector(".wa-float");
        if (wa) {
            window.setTimeout(function () {
                wa.classList.add("show");
            }, reduceMotion ? 0 : 250);
        }
    }
    if (document.querySelector(".wa-float")) {
        showWa();
    } else {
        document.addEventListener("DOMContentLoaded", showWa);
    }

    if (!hasGsap) {
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    /* -----------------------------------------------------
       2. SMOOTH SCROLL — Lenis + GSAP ticker (same setup as
          agency-starter). Wheel scrolling is smoothed; touch
          scrolling stays native. Reduced motion uses native
          scrolling with no Lenis instance.
    ----------------------------------------------------- */
    if (!reduceMotion && Lenis) {
        var lenis = new Lenis({
            autoRaf: false,
            smoothWheel: true,
            lerp: 0.09
        });

        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(function (time) {
            lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);

        /* In-page anchor links: scroll smoothly with Lenis and keep
           the 96px fixed-header offset from scroll-margin-top.
           Native handling is kept for the skip link so focus moves. */
        document.addEventListener("click", function (event) {
            if (event.defaultPrevented || event.button !== 0) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

            var link = event.target && event.target.closest
                ? event.target.closest("a[href]")
                : null;
            if (!link || link.classList.contains("skip-link")) return;
            if (link.target && link.target !== "_self") return;
            if (link.hasAttribute("download")) return;

            var raw = link.getAttribute("href") || "";
            if (raw.charAt(0) !== "#") return;

            var id = raw.slice(1);
            var target = id ? document.getElementById(id) : null;
            if (id && !target) return;

            event.preventDefault();
            if (window.history && window.history.pushState) {
                window.history.pushState(null, "", raw);
            }
            /* Lenis resolves element targets from its internal animatedScroll.
               If something else moved the page natively (focus, find-in-page,
               browser scroll-into-view), that value can be stale; resync it
               with the real scroll position before calculating the target. */
            lenis.resize();
            if (target) {
                lenis.scrollTo(target);
            } else {
                lenis.scrollTo(0);
            }
        });

        /* Pause smooth scroll while the mobile drawer or gallery
           lightbox locks body scrolling. */
        function syncScrollLock() {
            if (document.body.style.overflow === "hidden") {
                lenis.stop();
            } else {
                lenis.start();
            }
        }
        if ("MutationObserver" in window) {
            new MutationObserver(syncScrollLock).observe(document.body, {
                attributes: true,
                attributeFilter: ["style"]
            });
        }
        syncScrollLock();
    }

    /* -----------------------------------------------------
       3. SECTION REVEALS — GSAP + ScrollTrigger
          Subtle fade-up on section headings and repeated cards.
          Elements already visible on load stay static so hero
          content and contact actions are never delayed.
    ----------------------------------------------------- */
    if (reduceMotion) {
        return;
    }

    var pendingAttr = "data-motion-pending";
    var viewport = window.innerHeight;

    function isBelowFold(element) {
        return element.getBoundingClientRect().top > viewport * 0.92;
    }

    gsap.utils.toArray("main h2").forEach(function (heading) {
        if (!isBelowFold(heading)) return;
        heading.setAttribute(pendingAttr, "");
        gsap.fromTo(heading,
            { autoAlpha: 0, y: 22 },
            {
                autoAlpha: 1,
                y: 0,
                duration: 0.7,
                ease: "power3.out",
                onStart: function () {
                    heading.removeAttribute(pendingAttr);
                },
                scrollTrigger: {
                    trigger: heading,
                    start: "top 90%",
                    once: true
                }
            }
        );
    });

    var batchSelectors = [
        ".trust-item",
        ".why-item",
        ".process-step",
        ".work-item",
        ".service-row",
        ".materials-item",
        ".areas-city",
        ".faq-item",
        ".google-review-cta",
        ".about-facts",
        ".explore-list a",
        ".svc-card",
        ".svc-faq-item",
        ".contact-side",
        ".sp-figure",
        ".sp-steps li",
        ".sp-faq-item",
        ".sp-related-grid a"
    ];

    batchSelectors.forEach(function (selector) {
        var pending = gsap.utils.toArray(selector).filter(isBelowFold);
        if (!pending.length) return;

        pending.forEach(function (element) {
            element.setAttribute(pendingAttr, "");
        });
        gsap.set(pending, { autoAlpha: 0, y: 18 });

        ScrollTrigger.batch(pending, {
            start: "top 90%",
            once: true,
            interval: 0.08,
            batchMax: 4,
            onEnter: function (batch) {
                batch.forEach(function (element) {
                    element.removeAttribute(pendingAttr);
                });
                gsap.to(batch, {
                    autoAlpha: 1,
                    y: 0,
                    duration: 0.65,
                    stagger: 0.07,
                    ease: "power3.out",
                    overwrite: true
                });
            }
        });
    });

    /* Safety net: after layout settles (fonts/images), show anything
       already in or above the viewport that a trigger missed, e.g.
       after browser scroll restoration or a gallery filter change. */
    function revealPendingInView() {
        var pending = document.querySelectorAll("[" + pendingAttr + "]");
        var height = window.innerHeight;
        Array.prototype.forEach.call(pending, function (element) {
            if (element.getBoundingClientRect().top < height * 0.9) {
                element.removeAttribute(pendingAttr);
                gsap.to(element, {
                    autoAlpha: 1,
                    y: 0,
                    duration: 0.4,
                    ease: "power2.out",
                    overwrite: true
                });
            }
        });
    }

    /* FAQ toggles and gallery filters change page height. */
    document.addEventListener("toggle", function (event) {
        if (event.target && event.target.matches && event.target.matches("details")) {
            ScrollTrigger.refresh();
        }
    }, true);

    document.addEventListener("click", function (event) {
        var filter = event.target && event.target.closest
            ? event.target.closest(".work-filter")
            : null;
        if (!filter) return;
        window.setTimeout(function () {
            ScrollTrigger.refresh();
            revealPendingInView();
        }, 80);
    });

    function refreshMotion() {
        ScrollTrigger.refresh();
        revealPendingInView();
    }

    window.addEventListener("load", refreshMotion, { once: true });
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(refreshMotion);
    }
    window.addEventListener("pageshow", function (event) {
        if (event.persisted) refreshMotion();
    });
})();
