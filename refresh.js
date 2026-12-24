/* =========================================================
   HOLINESS PLUMBING — BRAND REFRESH BEHAVIOUR
   Sliding gold navigation pill, seamless infinite review
   slider, services quick-nav highlight and contact form
   WhatsApp handoff. Progressive enhancement — the site
   works fully without JavaScript.
========================================================= */
(function () {
    "use strict";

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* -----------------------------------------------------
       0b. PAGE TRANSITIONS — directional slide between pages
           Ranks follow the top nav, with service detail pages
           ordered as listed on the Services page. Moving to a
           page further right slides the filmstrip left; moving
           back reverses it. Native cross-document View
           Transitions handle the animation; browsers without
           support simply navigate normally.
    ----------------------------------------------------- */
    var pageTransitionKey = "hp-page-transition";
    var pageTransitionMaxAge = 20000;
    /* Every destination has a position in the site's page sequence.
       A jump across several entries gets a proportionally longer slide. */
    var pageOrder = [
        "index.html",
        "gallery.html",
        "services.html",
        "commercial-plumbing.html",
        "biodigester-installation.html",
        "water-tank-installation.html",
        "water-pump-installation.html",
        "drainage-systems.html",
        "leak-detection-repair.html",
        "bathroom-renovation.html",
        "plumber-in-accra.html",
        "plumber-in-kumasi.html",
        "contact.html",
        "privacy-policy.html",
        "404.html"
    ];

    function pageFileName(pathname) {
        var file = (pathname || "/").split("/").pop() || "index.html";
        return file.toLowerCase();
    }

    function pagePosition(pathname) {
        var position = pageOrder.indexOf(pageFileName(pathname));
        return position === -1 ? pageOrder.length : position;
    }

    function pageDistance(fromPath, toPath) {
        return Math.max(1, Math.abs(pagePosition(toPath) - pagePosition(fromPath)));
    }

    function slideDirection(fromPath, toPath) {
        return pagePosition(toPath) >= pagePosition(fromPath) ? "forward" : "back";
    }

    function samePagePath(a, b) {
        var cleanA = (a || "").replace(/\/+$/, "") || "/";
        var cleanB = (b || "").replace(/\/+$/, "") || "/";
        return cleanA === cleanB || pageFileName(cleanA) === pageFileName(cleanB);
    }

    function applyPageTransition(data) {
        if (!data || (data.dir !== "forward" && data.dir !== "back")) return;
        var distance = Math.max(1, Math.min(15, Number(data.distance) || 1));
        /* Each extra page position adds 160ms; a one-page move stays at 520ms.
           This keeps long jumps visibly longer without making them sluggish. */
        var duration = 360 + (160 * distance);
        document.documentElement.setAttribute("data-page-transition", data.dir);
        document.documentElement.style.setProperty("--hp-page-transition-duration", duration + "ms");
        document.documentElement.style.setProperty("--hp-page-transition-distance", String(distance));
    }

    function savePageTransition(direction, toPath, distance) {
        try {
            sessionStorage.setItem(pageTransitionKey, JSON.stringify({
                dir: direction,
                to: toPath,
                distance: distance || 1,
                at: Date.now()
            }));
        } catch (e) {}
    }

    function consumePageTransition() {
        try {
            var raw = sessionStorage.getItem(pageTransitionKey);
            if (!raw) return null;
            sessionStorage.removeItem(pageTransitionKey);
            var data = JSON.parse(raw);
            if (!data || (data.dir !== "forward" && data.dir !== "back")) return null;
            if (Date.now() - data.at > pageTransitionMaxAge) return null;
            if (data.to && !samePagePath(data.to, location.pathname)) return null;
            return data;
        } catch (e) {
            return null;
        }
    }

    var pendingTransition = consumePageTransition();
    if (pendingTransition) applyPageTransition(pendingTransition);

    function initPageTransitions() {
        /* Preview frames are used only as visual steps in the filmstrip. */
        if (new URLSearchParams(location.search).has("hp-transition-preview")) return;

        /* The filmstrip is a desktop-only navigation treatment. Mobile
           uses the browser's normal, immediate page navigation. */
        var desktopTransitions = window.matchMedia("(min-width: 961px)");
        if (!desktopTransitions.matches) return;

        var transitionRunning = false;
        var stepDuration = reduceMotion ? 0 : 280;

        function waitForFrame(frame) {
            return new Promise(function (resolve) {
                var settled = false;
                var timer = window.setTimeout(finish, 7000);
                function finish() {
                    if (settled) return;
                    settled = true;
                    window.clearTimeout(timer);
                    resolve();
                }
                frame.addEventListener("load", finish, { once: true });
                if (frame.contentDocument && frame.contentDocument.readyState === "complete") finish();
            });
        }

        function makeFrame(pathname) {
            var frame = document.createElement("iframe");
            var frameUrl = new URL(pathname, location.href);
            frameUrl.searchParams.set("hp-transition-preview", "1");
            frame.setAttribute("title", "Page transition preview");
            frame.setAttribute("aria-hidden", "true");
            frame.tabIndex = -1;
            frame.style.cssText = "display:block;flex:0 0 100vw;width:100vw;height:100%;border:0;margin:0;padding:0;pointer-events:none;background:#0A0C0E;";
            frame.src = frameUrl.href;
            return frame;
        }

        function waitForMovement(track) {
            return new Promise(function (resolve) {
                var settled = false;
                var timer = window.setTimeout(finish, stepDuration + 180);
                function finish() {
                    if (settled) return;
                    settled = true;
                    window.clearTimeout(timer);
                    track.removeEventListener("transitionend", onEnd);
                    resolve();
                }
                function onEnd(event) {
                    if (event.target === track && event.propertyName === "transform") finish();
                }
                track.addEventListener("transitionend", onEnd);
                if (!stepDuration) finish();
            });
        }

        async function runFilmstrip(fromPosition, toPosition, destinationUrl) {
            if (transitionRunning) return;
            transitionRunning = true;
            var overlay = document.createElement("div");
            overlay.setAttribute("aria-hidden", "true");
            overlay.style.cssText = "position:fixed;inset:0;z-index:2147483647;overflow:hidden;background:#0A0C0E;pointer-events:none;";

            var track = document.createElement("div");
            track.style.cssText = "display:flex;width:max-content;height:100%;transform:translate3d(0,0,0);transition:transform " + stepDuration + "ms cubic-bezier(.22,.61,.36,1);will-change:transform;";
            overlay.appendChild(track);
            document.body.appendChild(overlay);

            try {
                var direction = toPosition > fromPosition ? 1 : -1;
                var sourcePath = pageOrder[fromPosition];
                var sourceFrame = makeFrame(sourcePath);
                track.appendChild(sourceFrame);
                await waitForFrame(sourceFrame);

                var currentPosition = fromPosition;
                while (currentPosition !== toPosition) {
                    currentPosition += direction;
                    var frame = makeFrame(pageOrder[currentPosition]);
                    track.appendChild(frame);
                    await waitForFrame(frame);
                    await new Promise(function (resolve) { requestAnimationFrame(function () { requestAnimationFrame(resolve); }); });
                    track.style.transform = "translate3d(-" + (Math.abs(currentPosition - fromPosition) * 100) + "vw,0,0)";
                    await waitForMovement(track);
                }
            } catch (error) {
                /* If a preview frame fails, continue with the real destination. */
            }

            window.location.assign(destinationUrl.href);
        }

        document.addEventListener("click", function (event) {
            if (!desktopTransitions.matches) return;
            if (event.defaultPrevented || event.button !== 0) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (transitionRunning) {
                event.preventDefault();
                return;
            }

            var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
            if (!link) return;
            if (link.hasAttribute("download") || link.getAttribute("data-no-transition") === "true") return;
            if (link.target && link.target.toLowerCase() !== "_self") return;

            var url;
            try { url = new URL(link.href, location.href); } catch (error) { return; }
            if (url.origin !== location.origin || (url.protocol !== "http:" && url.protocol !== "https:")) return;
            if (samePagePath(url.pathname, location.pathname)) return;

            var fromPosition = pagePosition(location.pathname);
            var toPosition = pagePosition(url.pathname);
            if (fromPosition >= pageOrder.length || toPosition >= pageOrder.length) return;
            event.preventDefault();

            if (reduceMotion) {
                window.location.assign(url.href);
                return;
            }
            runFilmstrip(fromPosition, toPosition, url);
        }, false);
    }

    initPageTransitions();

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
       1. NAVIGATION — sliding gold pill + active state
    ----------------------------------------------------- */
    function initNav() {
        var nav = document.querySelector(".main-nav");
        if (!nav) return;

        var links = Array.prototype.slice.call(nav.querySelectorAll("a"));
        if (!links.length) return;

        /* The moving gold pill is designed for the visible horizontal
           desktop navigation only. If links are hidden, stacked or wrapped
           into multiple rows, keep the nav static rather than sliding badly. */
        function hasHorizontalNavLayout() {
            var navStyle = window.getComputedStyle(nav);
            if (navStyle.display === "none" || navStyle.visibility === "hidden") return false;
            if (navStyle.display.indexOf("flex") === -1 || navStyle.flexDirection !== "row") return false;
            var visibleLinks = links.filter(function (link) {
                var rect = link.getBoundingClientRect();
                var style = window.getComputedStyle(link);
                return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
            });
            if (visibleLinks.length < 2) return false;
            var firstTop = visibleLinks[0].getBoundingClientRect().top;
            return visibleLinks.every(function (link) {
                return Math.abs(link.getBoundingClientRect().top - firstTop) <= 2;
            });
        }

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

        var activeLink = null;
        links.forEach(function (link) {
            if (isActiveTarget(link.getAttribute("href") || "")) {
                activeLink = link;
                link.classList.add("is-active");
                link.setAttribute("aria-current", "page");
            }
        });

        if (!hasHorizontalNavLayout()) return;

        var indicator = document.createElement("span");
        indicator.className = "nav-indicator";
        indicator.setAttribute("aria-hidden", "true");
        nav.insertBefore(indicator, nav.firstChild);

        function moveIndicator(link, show) {
            if (!hasHorizontalNavLayout()) {
                indicator.style.opacity = "0";
                return;
            }
            if (!link) {
                indicator.style.opacity = "0";
                return;
            }
            var navRect = nav.getBoundingClientRect();
            var linkRect = link.getBoundingClientRect();
            indicator.style.width = linkRect.width + "px";
            indicator.style.transform = "translate(" + (linkRect.left - navRect.left) + "px, -50%)";
            indicator.style.opacity = show === false ? "0" : "1";
        }

        function moveToActive() { moveIndicator(activeLink, true); }

        requestAnimationFrame(moveToActive);
        window.addEventListener("load", moveToActive);
        window.setTimeout(moveToActive, 350);
        window.addEventListener("resize", moveToActive);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(moveToActive);
        }

        links.forEach(function (link) {
            link.addEventListener("mouseenter", function () { moveIndicator(link, true); });
            link.addEventListener("focus", function () { moveIndicator(link, true); });
            link.addEventListener("click", function () {
                links.forEach(function (other) {
                    other.classList.remove("is-active");
                    other.removeAttribute("aria-current");
                });
                activeLink = link;
                link.classList.add("is-active");
                link.setAttribute("aria-current", "page");
                moveIndicator(link, true);
            });
        });

        nav.addEventListener("mouseleave", moveToActive);
        nav.addEventListener("focusout", function (event) {
            if (!nav.contains(event.relatedTarget)) moveToActive();
        });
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

            var url = "https://wa.me/233249771732?text=" + encodeURIComponent(lines.join("\n"));

            if (status) {
                status.textContent = "Opening WhatsApp with your project details…";
            }

            window.open(url, "_blank", "noopener,noreferrer");
        });
    }

    function init() {
        initHeaderHeight();
        initNav();
        initMobileNavActive();
        initTestimonials();
        initServicesQuickNav();
        initContactForm();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
