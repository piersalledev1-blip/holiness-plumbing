/* =========================================================
   LIVELY REDESIGN — scroll reveals + WhatsApp float entrance.
   Pure progressive enhancement: site works fully without it.
========================================================= */
(function () {
    document.documentElement.classList.add("lively-ready");

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* --- Scroll reveal with gentle stagger ------------------ */
    var targets = document.querySelectorAll(
        ".work-item, .svc-card, .hps-video-item, .testimonial-card, figure, section h2"
    );

    if (targets.length && "IntersectionObserver" in window && !reduceMotion) {
        targets.forEach(function (el, i) {
            el.classList.add("reveal");
            el.style.transitionDelay = (i % 4) * 80 + "ms";
        });

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

        targets.forEach(function (el) { observer.observe(el); });
    }

    /* --- WhatsApp float: bounce in shortly after load ------- */
    /* Note: this script tag sits before the .wa-float anchor in the
       page, so look it up again on DOMContentLoaded if not found yet. */
    function showWa() {
        var wa = document.querySelector(".wa-float");
        if (wa) {
            setTimeout(function () { wa.classList.add("show"); }, reduceMotion ? 0 : 900);
        }
    }
    if (document.querySelector(".wa-float")) {
        showWa();
    } else {
        document.addEventListener("DOMContentLoaded", showWa);
    }
})();
