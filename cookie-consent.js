/* =========================================================
   COOKIE CONSENT — Holiness Plumbing & Construction
   - Stores the visitor's choice in a first-party cookie.
   - No optional scripts run unless the visitor allows optional cookies.
   - Re-open the banner from any [data-cookie-settings] button.
   ========================================================= */

(function () {
    "use strict";

    var COOKIE_NAME = "holiness_cookie_consent";
    var COOKIE_DAYS = 180;
    var COOKIE_MAX_AGE = COOKIE_DAYS * 24 * 60 * 60;

    var banner = null;
    var optionalToggle = null;
    var titleEl = null;

    function readConsent() {
        var parts = document.cookie ? document.cookie.split("; ") : [];
        for (var i = 0; i < parts.length; i++) {
            var pair = parts[i].split("=");
            if (pair[0] === COOKIE_NAME) {
                try {
                    var value = JSON.parse(decodeURIComponent(pair.slice(1).join("=")));
                    if (value && typeof value === "object") {
                        return value;
                    }
                } catch (e) {
                    return null;
                }
            }
        }
        return null;
    }

    function writeConsent(consent) {
        var value = encodeURIComponent(JSON.stringify(consent));
        var cookie = COOKIE_NAME + "=" + value +
            "; path=/; max-age=" + COOKIE_MAX_AGE + "; SameSite=Lax";
        if (window.location.protocol === "https:") {
            cookie += "; Secure";
        }
        document.cookie = cookie;
    }

    function saveConsent(optional) {
        var consent = {
            necessary: true,
            optional: !!optional,
            timestamp: new Date().toISOString(),
            version: 1
        };
        writeConsent(consent);
        hideBanner();
        document.dispatchEvent(new CustomEvent("holiness:cookie-consent", {
            detail: consent
        }));
        if (consent.optional) {
            document.dispatchEvent(new CustomEvent("holiness:optional-cookies-enabled"));
        }
    }

    function hideBanner() {
        if (!banner) {
            return;
        }
        banner.classList.remove("cc-visible");
        window.setTimeout(function () {
            banner.hidden = true;
        }, 260);
    }

    function showBanner() {
        if (!banner) {
            return;
        }
        var current = readConsent();
        if (optionalToggle) {
            optionalToggle.checked = !!(current && current.optional);
        }
        if (titleEl) {
            titleEl.textContent = current ? "Cookie settings" : "Cookies & privacy";
        }
        banner.hidden = false;
        window.requestAnimationFrame(function () {
            banner.classList.add("cc-visible");
        });
    }

    function buildBanner() {
        banner = document.createElement("div");
        banner.className = "cc-banner";
        banner.hidden = true;
        banner.id = "cookie-consent-banner";
        banner.setAttribute("role", "dialog");
        banner.setAttribute("aria-modal", "false");
        banner.setAttribute("aria-labelledby", "cc-title");
        banner.setAttribute("aria-describedby", "cc-text");

        banner.innerHTML =
            '<div class="cc-panel">' +
                '<div class="cc-header">' +
                    '<h2 class="cc-title" id="cc-title">Cookies &amp; privacy</h2>' +
                    '<button type="button" class="cc-close" data-cc-close aria-label="Close cookie banner">&times;</button>' +
                '</div>' +
                '<div class="cc-body">' +
                '<p class="cc-text" id="cc-text">' +
                    'Holiness Plumbing &amp; Construction uses a strictly necessary cookie to remember your cookie choice. ' +
                    'With your permission, optional cookies may be used to understand how the site is used. ' +
                    'Read our <a href="privacy-policy.html#cookies">Cookie Policy</a> for details.' +
                '</p>' +
                '<div class="cc-options">' +
                    '<div class="cc-option">' +
                        '<div>' +
                            '<span class="cc-option-title">Strictly necessary</span>' +
                            '<span class="cc-option-desc">Required for the site to work and to remember your cookie choice. Always on.</span>' +
                        '</div>' +
                        '<span class="cc-option-fixed">Always on</span>' +
                    '</div>' +
                    '<div class="cc-option">' +
                        '<div>' +
                            '<span class="cc-option-title">Optional cookies</span>' +
                            '<span class="cc-option-desc">Allow optional cookies for analytics and embedded content. No optional cookies are set until you allow them.</span>' +
                        '</div>' +
                        '<label class="cc-switch">' +
                            '<input type="checkbox" id="cc-optional" aria-label="Allow optional cookies">' +
                            '<span class="cc-switch-track" aria-hidden="true"></span>' +
                        '</label>' +
                    '</div>' +
                '</div>' +
                '</div>' +
                '<div class="cc-actions">' +
                    '<button type="button" class="cc-btn cc-btn-primary" data-cc-accept>Accept all</button>' +
                    '<button type="button" class="cc-btn" data-cc-essential>Essential only</button>' +
                    '<button type="button" class="cc-btn" data-cc-save>Save choices</button>' +
                '</div>' +
            '</div>';

        document.body.appendChild(banner);
        optionalToggle = banner.querySelector("#cc-optional");
        titleEl = banner.querySelector("#cc-title");

        banner.querySelector("[data-cc-accept]").addEventListener("click", function () {
            saveConsent(true);
        });
        banner.querySelector("[data-cc-essential]").addEventListener("click", function () {
            saveConsent(false);
        });
        banner.querySelector("[data-cc-save]").addEventListener("click", function () {
            saveConsent(optionalToggle ? optionalToggle.checked : false);
        });
        banner.querySelector("[data-cc-close]").addEventListener("click", function () {
            var current = readConsent();
            if (current) {
                hideBanner();
            } else {
                saveConsent(false);
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && banner && !banner.hidden) {
                var current = readConsent();
                if (current) {
                    hideBanner();
                }
            }
        });
    }

    function bindSettingsTriggers() {
        var triggers = document.querySelectorAll("[data-cookie-settings]");
        for (var i = 0; i < triggers.length; i++) {
            triggers[i].addEventListener("click", function (event) {
                event.preventDefault();
                showBanner();
                var focusTarget = banner.querySelector("[data-cc-accept]");
                if (focusTarget) {
                    focusTarget.focus();
                }
            });
        }
    }

    function init() {
        buildBanner();
        bindSettingsTriggers();
        if (!readConsent()) {
            showBanner();
        }
        document.dispatchEvent(new CustomEvent("holiness:cookie-ready", {
            detail: { consent: readConsent() }
        }));
    }

    window.HolinessCookies = {
        getConsent: readConsent,
        hasOptionalConsent: function () {
            var consent = readConsent();
            return !!(consent && consent.optional);
        },
        openSettings: showBanner
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
