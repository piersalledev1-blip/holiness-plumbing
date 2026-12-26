/* =========================================================
   HOLINESS PLUMBING — BRAND REFRESH BEHAVIOUR
   Black header navigation states, seamless infinite review
   slider, services quick-nav highlight and contact form
   WhatsApp handoff. Progressive enhancement — the site
   works fully without JavaScript.
========================================================= */
(function () {
    "use strict";

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* -----------------------------------------------------
       0. HEADER HEIGHT — exposed to CSS so full-height heroes
          always sit exactly one viewport tall below the header.
    ----------------------------------------------------- */
    function initHeaderHeight() {
        var header = document.querySelector(".site-header");
        if (!header) return;

        function update() {
            var h = header.getBoundingClientRect().height;
            if (h > 0) {
                document.documentElement.style.setProperty("--header-height", h + "px");
            }
        }

        update();
        window.addEventListener("load", update);
        window.addEventListener("resize", update);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(update);
        }
        if ("ResizeObserver" in window) {
            new ResizeObserver(update).observe(header);
        }
    }

    /* -----------------------------------------------------
       1. NAVIGATION — active page state
    ----------------------------------------------------- */
    function initNav() {
        var nav = document.querySelector(".main-nav");
        if (!nav) return;

        var links = Array.prototype.slice.call(nav.querySelectorAll("a"));
        if (!links.length) return;

        var currentPage = window.location.pathname.split("/").pop() || "index.html";
        if (currentPage === "") currentPage = "index.html";

        var servicePages = [
            "bathroom-renovation.html",
            "biodigester-installation.html",
            "commercial-plumbing.html",
            "drainage-systems.html",
            "leak-detection-repair.html",
            "water-tank-installation.html",
            "water-pump-installation.html",
            "plumber-in-accra.html",
            "plumber-in-kumasi.html"
        ];

        function isActiveTarget(rawHref) {
            /* Links with a #fragment (e.g. index.html#hps-why-holiness) are
               in-page jumps, not the current page tab. */
            if (rawHref.indexOf("#") !== -1) return false;
            var target = rawHref.replace(/^\.?\//, "");
            if (target === currentPage) return true;
            if (currentPage === "index.html" && (target === "" || target === "index.html")) return true;
            if (target === "services.html" && servicePages.indexOf(currentPage) !== -1) return true;
            return false;
        }

        links.forEach(function (link) {
            if (isActiveTarget(link.getAttribute("href") || "")) {
                link.classList.add("is-active");
                link.setAttribute("aria-current", "page");
            }
        });

        function currentActive() {
            return nav.querySelector("a.is-active, a[aria-current='page']");
        }

        var strip = document.createElement("span");
        strip.className = "nav-strip";
        strip.setAttribute("aria-hidden", "true");
        strip.style.transition = "none";
        nav.appendChild(strip);
        nav.classList.add("has-nav-strip");

        var stripTarget = currentActive();

        function moveStripTo(link) {
            if (!link) return;
            stripTarget = link;
            var inset = 15;
            strip.style.width = Math.max(0, link.offsetWidth - inset * 2) + "px";
            strip.style.transform = "translateX(" + (link.offsetLeft + inset) + "px)";
        }

        moveStripTo(stripTarget);
        void strip.offsetWidth;
        strip.style.transition = "";
        nav.classList.add("nav-strip-ready");

        function restoreStrip() {
            moveStripTo(currentActive());
        }

        links.forEach(function (link) {
            link.addEventListener("click", function () {
                links.forEach(function (other) {
                    other.classList.remove("is-active");
                    other.removeAttribute("aria-current");
                });
                link.classList.add("is-active");
                link.setAttribute("aria-current", "page");
                moveStripTo(link);
            });
            link.addEventListener("mouseenter", function () {
                moveStripTo(link);
            });
            link.addEventListener("focus", function () {
                moveStripTo(link);
            });
        });

        nav.addEventListener("mouseleave", restoreStrip);
        nav.addEventListener("focusout", function (event) {
            if (!event.relatedTarget || !nav.contains(event.relatedTarget)) {
                restoreStrip();
            }
        });

        function refreshStripPosition() {
            moveStripTo(stripTarget || currentActive());
        }
        window.addEventListener("resize", refreshStripPosition);
        window.addEventListener("load", refreshStripPosition);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(refreshStripPosition);
        }
    }

    /* -----------------------------------------------------
       2. MOBILE DRAWER + GALLERY PAGES — active state
    ----------------------------------------------------- */
    function initMobileNavActive() {
        var currentPage = window.location.pathname.split("/").pop() || "index.html";
        var servicePages = [
            "bathroom-renovation.html",
            "biodigester-installation.html",
            "commercial-plumbing.html",
            "drainage-systems.html",
            "leak-detection-repair.html",
            "water-tank-installation.html",
            "water-pump-installation.html",
            "plumber-in-accra.html",
            "plumber-in-kumasi.html"
        ];
        document.querySelectorAll(".mobile-nav a").forEach(function (link) {
            var rawHref = link.getAttribute("href") || "";
            if (rawHref.indexOf("#") !== -1) return;
            var target = rawHref.replace(/^\.?\//, "");
            var isActive = target === currentPage ||
                (currentPage === "index.html" && (target === "" || target === "index.html")) ||
                (target === "services.html" && servicePages.indexOf(currentPage) !== -1);
            if (isActive) {
                link.classList.add("active");
                link.setAttribute("aria-current", "page");
            }
        });
    }

    /* -----------------------------------------------------
       3. TESTIMONIALS — one-direction seamless auto-slider
          Always advances forward; cloned slides before/after
          make the wrap invisible (infinite, no rewind).
          Exactly one indicator dot per real review.
    ----------------------------------------------------- */
    function initTestimonials() {
        var slider = document.querySelector(".testimonial-slider");
        var track = document.getElementById("testimonial-track");
        var dotsWrap = document.getElementById("testimonial-dots");

        if (!slider || !track || !dotsWrap) return;
        if (slider.getAttribute("data-slider-ready") === "true") return;
        slider.setAttribute("data-slider-ready", "true");

        var originals = Array.prototype.slice.call(track.querySelectorAll(".testimonial-card"));
        if (!originals.length) return;

        var count = originals.length;
        var index = count;
        var animating = false;
        var autoTimer = null;
        var settleTimer = null;
        var autoplayDelay = 4500;
        var duration = reduceMotion ? 0 : 650;

        if (count === 1) {
            setTransform(0, false);
            return;
        }

        /* Build clones before and after so the track can keep moving
           forward and silently reset when off-screen. */
        var beforeFrag = document.createDocumentFragment();
        var afterFrag = document.createDocumentFragment();

        originals.forEach(function (card) {
            var beforeClone = card.cloneNode(true);
            beforeClone.classList.add("is-clone");
            beforeClone.setAttribute("aria-hidden", "true");
            beforeFrag.appendChild(beforeClone);

            var afterClone = card.cloneNode(true);
            afterClone.classList.add("is-clone");
            afterClone.setAttribute("aria-hidden", "true");
            afterFrag.appendChild(afterClone);
        });

        track.insertBefore(beforeFrag, track.firstChild);
        track.appendChild(afterFrag);

        /* Indicator dots: rebuild from scratch so there is always
           exactly one dot per real review, never duplicates. */
        dotsWrap.innerHTML = "";
        originals.forEach(function () {
            var dot = document.createElement("span");
            dot.className = "testimonial-dot";
            dotsWrap.appendChild(dot);
        });

        var dotItems = Array.prototype.slice.call(dotsWrap.querySelectorAll(".testimonial-dot"));

        function realIndex() {
            return ((index % count) + count) % count;
        }

        function updateDots() {
            var current = realIndex();
            dotItems.forEach(function (dot, i) {
                dot.classList.toggle("active", i === current);
            });
        }

        function setTransform(pos, animate) {
            var canAnimate = animate && !reduceMotion;
            track.style.transition = canAnimate
                ? "transform 650ms cubic-bezier(0.22, 0.61, 0.36, 1)"
                : "none";
            track.style.transform = "translate3d(" + (-pos * 100) + "%, 0, 0)";
            if (!canAnimate) {
                /* Commit the jump with transitions off, then re-arm the
                   transition for the next animated step. */
                void track.offsetWidth;
                track.style.transition = reduceMotion
                    ? "none"
                    : "transform 650ms cubic-bezier(0.22, 0.61, 0.36, 1)";
            }
        }

        function settle() {
            window.clearTimeout(settleTimer);
            settleTimer = window.setTimeout(function () {
                animating = false;
                if (index >= count * 2) {
                    index -= count;
                    setTransform(index, false);
                }
            }, duration + 40);
        }

        /* Forward-only step. */
        function next() {
            if (animating) return;
            animating = true;
            index += 1;
            setTransform(index, true);
            updateDots();
            settle();
        }

        /* Self-rescheduling timer keeps the slider moving in the same
           direction indefinitely, even after the tab regains focus. */
        function stopTimer() {
            window.clearTimeout(autoTimer);
            autoTimer = null;
        }

        function scheduleAutoplay() {
            stopTimer();
            if (reduceMotion) return;
            autoTimer = window.setTimeout(function () {
                if (document.hidden) {
                    scheduleAutoplay();
                    return;
                }
                next();
                scheduleAutoplay();
            }, autoplayDelay);
        }

        document.addEventListener("visibilitychange", function () {
            if (!document.hidden) scheduleAutoplay();
        });

        /* Jump track to first real slide without animation */
        track.style.transition = "none";
        setTransform(index, false);
        updateDots();
        /* Force a style flush so the first animated step transitions cleanly. */
        void track.offsetWidth;
        track.style.transition = reduceMotion
            ? "none"
            : "transform 650ms cubic-bezier(0.22, 0.61, 0.36, 1)";
        scheduleAutoplay();
    }

    /* -----------------------------------------------------
       4. SERVICES QUICK NAV — highlight section in view
    ----------------------------------------------------- */
    function initServicesQuickNav() {
        var quickNav = document.querySelector(".svc-quicknav");
        if (!quickNav) return;

        var links = Array.prototype.slice.call(quickNav.querySelectorAll("a"));
        var groups = links.map(function (link) {
            var id = (link.getAttribute("href") || "").replace("#", "");
            return document.getElementById(id);
        }).filter(Boolean);

        if (!groups.length || !("IntersectionObserver" in window)) return;

        function setCurrent(id) {
            links.forEach(function (link) {
                link.classList.toggle("is-current", link.getAttribute("href") === "#" + id);
            });
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) setCurrent(entry.target.id);
            });
        }, { rootMargin: "-30% 0px -60% 0px", threshold: 0 });

        groups.forEach(function (group) { observer.observe(group); });

        links.forEach(function (link) {
            link.addEventListener("click", function () {
                setCurrent((link.getAttribute("href") || "").replace("#", ""));
            });
        });
    }

    /* -----------------------------------------------------
       5. CONTACT FORM — compose a WhatsApp message
    ----------------------------------------------------- */
    function initContactForm() {
        var form = document.getElementById("contact-form");
        if (!form) return;

        var status = document.getElementById("contact-form-status");

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            if (!form.reportValidity()) return;

            var data = new FormData(form);
            var name = (data.get("name") || "").toString().trim();
            var phone = (data.get("phone") || "").toString().trim();
            var location = (data.get("location") || "").toString().trim();
            var service = (data.get("service") || "").toString().trim();
            var message = (data.get("message") || "").toString().trim();

            var lines = [
                "Hello Holiness Plumbing & Construction,",
                "",
                "Name: " + name,
                "Phone: " + phone,
                "Project location: " + location,
                "Service needed: " + service,
                "Project details: " + message,
                "",
                "I found you through your website and would like to discuss a quote."
            ];

            var submitter = event.submitter || document.activeElement;
            var channel = submitter && submitter.getAttribute
                ? submitter.getAttribute("data-contact-channel")
                : "whatsapp";

            if (channel === "email") {
                var subject = "Plumbing quote request: " + service + " in " + location;
                var mailto = "mailto:holinessplumbingconstruction@gmail.com"
                    + "?subject=" + encodeURIComponent(subject)
                    + "&body=" + encodeURIComponent(lines.join("\n"));

                if (status) {
                    status.textContent = "Opening your email app with your project details…";
                }

                var link = document.createElement("a");
                link.href = mailto;
                link.rel = "noopener";
                link.style.display = "none";
                document.body.appendChild(link);
                link.click();
                link.remove();
                return;
            }

            var url = "https://wa.me/233249771732?text=" + encodeURIComponent(lines.join("\n"));

            if (status) {
                status.textContent = "Opening WhatsApp with your project details…";
            }

            window.open(url, "_blank", "noopener,noreferrer");
        });
    }

    /* -----------------------------------------------------
       6. PAGE TRANSITIONS — native cross-document view
          transitions where available; fade-out fallback
          for browsers that do not support them yet.
    ----------------------------------------------------- */
    function supportsCrossDocumentViewTransitions() {
        if (!("CSSStyleSheet" in window)) return false;
        try {
            var sheet = new CSSStyleSheet();
            sheet.replaceSync("@view-transition { navigation: auto; }");
            var rule = sheet.cssRules && sheet.cssRules[0];
            return !!(rule && "navigation" in rule);
        } catch (error) {
            return false;
        }
    }

    function initPageTransitions() {
        if (reduceMotion) return;
        if (supportsCrossDocumentViewTransitions()) return; /* Handled by refresh.css. */

        var root = document.documentElement;
        root.classList.add("hp-js-fade");

        var leaving = false;

        function isInternalNavigation(link) {
            if (!link || !link.getAttribute) return false;
            if (link.hasAttribute("download")) return false;
            if (link.target && link.target !== "_self") return false;

            var raw = link.getAttribute("href") || "";
            if (!raw || raw.charAt(0) === "#") return false;
            if (/^(mailto:|tel:|sms:|javascript:)/i.test(raw)) return false;

            var url;
            try {
                url = new URL(link.href, window.location.href);
            } catch (error) {
                return false;
            }

            if (url.origin !== window.location.origin) return false;
            if (url.pathname === window.location.pathname && url.search === window.location.search) {
                return false;
            }

            return /\.html?$/i.test(url.pathname) || /\/$/.test(url.pathname);
        }

        document.addEventListener("click", function (event) {
            if (event.defaultPrevented || event.button !== 0) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

            var link = event.target && event.target.closest
                ? event.target.closest("a[href]")
                : null;
            if (!link || !isInternalNavigation(link)) return;

            event.preventDefault();
            if (leaving) return;
            leaving = true;

            var destination = link.href;
            root.classList.add("hp-page-leaving");

            var started = false;
            function go() {
                if (started) return;
                started = true;
                window.location.href = destination;
            }
            window.setTimeout(go, 200);
        });

        window.addEventListener("pageshow", function () {
            leaving = false;
            root.classList.remove("hp-page-leaving");
        });
    }

    function init() {
        initHeaderHeight();
        initNav();
        initMobileNavActive();
        initTestimonials();
        initServicesQuickNav();
        initContactForm();
        initPageTransitions();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
