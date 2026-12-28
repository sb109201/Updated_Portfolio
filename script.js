/* =========================================================
   Portfolio interactions
   - One reusable overlay that shows any .detail section
     (configuration comes from the DOM: id + data-title)
   - Hash routing with real browser history (back/forward,
     deep links to sections and to anchors inside them)
   - Focus management, Escape, backdrop click, scroll lock
   - Theme toggle, mobile menu, nav indicator, progress bar,
     count-up stats, pointer glow, magnetic buttons
   Everything is progressive enhancement: without JS the
   detail sections render as a normal long page.
   ========================================================= */

(function () {
    "use strict";

    var root = document.documentElement;
    var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
    var hasIO = "IntersectionObserver" in window;

    function $(sel, ctx) {
        return (ctx || document).querySelector(sel);
    }

    function $$(sel, ctx) {
        return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
    }

    function pad(n) {
        return (n < 10 ? "0" : "") + n;
    }

    /* ---------------- Theme ---------------- */

    var themeBtn = $(".theme-toggle");

    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);
        if (themeBtn) themeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }

    applyTheme(root.getAttribute("data-theme") || "light");

    if (themeBtn) {
        themeBtn.addEventListener("click", function () {
            var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
            applyTheme(next);
            try {
                localStorage.setItem("theme", next);
            } catch (e) {}
        });
    }

    /* ---------------- Mobile menu ---------------- */

    var menuBtn = $(".menu-toggle");
    var nav = $("#site-nav");

    function setMenu(open) {
        if (!menuBtn || !nav) return;
        nav.classList.toggle("is-open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    if (menuBtn && nav) {
        menuBtn.addEventListener("click", function () {
            setMenu(!nav.classList.contains("is-open"));
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && nav.classList.contains("is-open")) {
                setMenu(false);
                menuBtn.focus();
            }
        });
    }

    /* ---------------- Nav indicator ---------------- */

    var indicator = $(".nav-indicator");
    var navLinks = nav ? $$("a", nav) : [];

    function moveIndicator(link) {
        if (!indicator) return;
        if (!link) {
            indicator.style.opacity = "0";
            return;
        }
        indicator.style.width = link.offsetWidth - 22 + "px";
        indicator.style.transform = "translateX(" + (link.offsetLeft + 11) + "px)";
        indicator.style.opacity = "1";
    }

    function currentNavLink() {
        for (var i = 0; i < navLinks.length; i++) {
            if (navLinks[i].getAttribute("aria-current") === "page") return navLinks[i];
        }
        return null;
    }

    navLinks.forEach(function (a) {
        a.addEventListener("mouseenter", function () {
            moveIndicator(a);
        });
        a.addEventListener("focus", function () {
            moveIndicator(a);
        });
    });

    if (nav) {
        nav.addEventListener("mouseleave", function () {
            moveIndicator(currentNavLink());
        });
    }

    /* ---------------- Overlay: configuration ---------------- */

    var sources = $("#detail-sources");
    var sheet = $("#sheet");
    var slot = $("#sheet-slot");
    var body = $("#sheet-body");
    var dotsList = $("#sheet-dots");

    var sections = $$(".detail", sources).map(function (el) {
        return { id: el.id, title: el.getAttribute("data-title") || el.id, el: el };
    });

    var current = -1;
    var opener = null;
    var closing = false;
    var swapping = false;

    var canUseDialog = sheet && typeof sheet.showModal === "function" && sections.length;

    function indexForId(id) {
        if (!id) return -1;
        var el = document.getElementById(id);
        if (!el) return -1;
        var detail = el.classList.contains("detail") ? el : el.closest(".detail");
        if (!detail) return -1;
        for (var i = 0; i < sections.length; i++) {
            if (sections[i].el === detail) return i;
        }
        return -1;
    }

    /* Elements that animate when they scroll into view inside the overlay */
    var liveObserver = hasIO && body
        ? new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-live");
                    liveObserver.unobserve(entry.target);
                }
            });
        }, { root: body, threshold: 0.12 })
        : null;

    function armAnimations(container) {
        $$(".diagram, .journey, .career", container).forEach(function (el) {
            if (el.classList.contains("is-live")) return;
            if (liveObserver) liveObserver.observe(el);
            else el.classList.add("is-live");
        });
    }

    /* Without JS the diagrams are visible; in the no-dialog fallback, animate on page scroll. */
    function armPageAnimations() {
        var els = $$(".diagram, .journey, .career", sources);
        if (!hasIO) {
            els.forEach(function (el) {
                el.classList.add("is-live");
            });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-live");
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        els.forEach(function (el) {
            io.observe(el);
        });
    }

    /* ---------------- Overlay: rendering ---------------- */

    function buildDots() {
        sections.forEach(function (s, i) {
            var li = document.createElement("li");
            var b = document.createElement("button");
            b.type = "button";
            b.setAttribute("aria-label", pad(i + 1) + " " + s.title);
            b.addEventListener("click", function () {
                go(s.id, { replace: true });
            });
            li.appendChild(b);
            dotsList.appendChild(li);
        });
    }

    function updateChrome() {
        var s = sections[current];
        $("#sheet-count").textContent = pad(current + 1) + " / " + pad(sections.length);
        $("#sheet-title").textContent = s.title;

        $$("button", dotsList).forEach(function (b, i) {
            if (i === current) b.setAttribute("aria-current", "step");
            else b.removeAttribute("aria-current");
        });

        var prev = sections[current - 1];
        var next = sections[current + 1];

        $$("[data-prev]", sheet).forEach(function (b) {
            if (b.classList.contains("btn")) {
                b.hidden = !prev;
                if (prev) b.querySelector(".foot-label").textContent = prev.title;
            } else {
                b.disabled = !prev;
            }
        });

        $$("[data-next]", sheet).forEach(function (b) {
            if (b.classList.contains("btn")) {
                b.hidden = !next;
                if (next) b.querySelector(".foot-label").textContent = next.title;
            } else {
                b.disabled = !next;
            }
        });

        navLinks.forEach(function (a) {
            if (a.getAttribute("href") === "#" + s.id) a.setAttribute("aria-current", "page");
            else a.removeAttribute("aria-current");
        });
    }

    function scrollToTarget(targetId, smooth) {
        var target = targetId ? document.getElementById(targetId) : null;
        if (!target || target === sections[current].el) {
            body.scrollTo({ top: 0, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
            return;
        }
        var top = target.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 16;
        body.scrollTo({ top: top, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
    }

    function mount(index, targetId) {
        if (current > -1 && sections[current].el.parentNode === slot) {
            sources.appendChild(sections[current].el);
        }
        current = index;
        var el = sections[index].el;
        el.classList.remove("is-leaving");
        slot.appendChild(el);
        updateChrome();

        if (!reduceMotion) {
            el.classList.add("is-entering");
            setTimeout(function () {
                el.classList.remove("is-entering");
            }, 1000);
        }

        armAnimations(el);
        scrollToTarget(targetId, false);
    }

    function show(index, targetId) {
        if (index === current && sheet.open) {
            scrollToTarget(targetId, true);
            return;
        }

        if (!sheet.open) {
            opener = document.activeElement;
            setMenu(false);
            root.classList.add("modal-open");
            mount(index, targetId);
            sheet.showModal();
            var heading = $("h2", sections[index].el);
            if (heading) {
                heading.setAttribute("tabindex", "-1");
                heading.focus({ preventScroll: true });
            }
            scrollToTarget(targetId, false);
            return;
        }

        /* switching sections inside the open overlay */
        if (swapping) return;
        var leaving = sections[current].el;
        if (reduceMotion) {
            mount(index, targetId);
            focusHeading();
            return;
        }
        swapping = true;
        leaving.classList.add("is-leaving");
        setTimeout(function () {
            swapping = false;
            mount(index, targetId);
            focusHeading();
        }, 170);
    }

    function focusHeading() {
        var heading = $("h2", sections[current].el);
        if (heading) {
            heading.setAttribute("tabindex", "-1");
            heading.focus({ preventScroll: true });
        }
    }

    function hide() {
        if (!sheet.open || closing) return;
        closing = true;

        function finish() {
            sheet.classList.remove("is-closing");
            sheet.close();
            root.classList.remove("modal-open");
            if (current > -1) {
                sections[current].el.classList.remove("is-entering", "is-leaving");
                sources.appendChild(sections[current].el);
            }
            current = -1;
            closing = false;
            navLinks.forEach(function (a) {
                a.removeAttribute("aria-current");
            });
            moveIndicator(null);
            if (opener && document.contains(opener) && typeof opener.focus === "function") {
                opener.focus({ preventScroll: true });
            }
            opener = null;
        }

        if (reduceMotion) {
            finish();
            return;
        }
        sheet.classList.add("is-closing");
        setTimeout(finish, 270);
    }

    /* ---------------- Overlay: routing ---------------- */

    function stateFor(pushed) {
        return { sheet: true, pushed: !!pushed };
    }

    /* Open (or switch to) the section containing `id`. */
    function go(id, opts) {
        opts = opts || {};
        var index = indexForId(id);
        if (index < 0) return false;

        var url = "#" + id;
        if (sheet.open || opts.replace) {
            var pushed = history.state && history.state.pushed;
            history.replaceState(stateFor(pushed), "", url);
        } else {
            history.pushState(stateFor(true), "", url);
        }
        show(index, id);
        return true;
    }

    function step(delta) {
        var next = sections[current + delta];
        if (next) go(next.id, { replace: true });
    }

    /* Close: step back through history if we created the entry, so Back and the
       close button behave the same and the page's own history stays clean. */
    function requestClose() {
        if (!sheet.open) return;
        if (history.state && history.state.pushed) {
            history.back();
        } else {
            history.replaceState(null, "", location.pathname + location.search);
            hide();
        }
    }

    function syncFromLocation() {
        var id = decodeURIComponent(location.hash.slice(1));
        var index = indexForId(id);
        if (index > -1) {
            show(index, id);
        } else if (sheet.open) {
            hide();
        }
    }

    if (canUseDialog) {
        buildDots();

        /* links anywhere that point at a section or at something inside one */
        document.addEventListener("click", function (e) {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            var a = e.target.closest('a[href^="#"]');
            if (!a) return;
            var id = decodeURIComponent(a.getAttribute("href").slice(1));
            if (indexForId(id) < 0) {
                if (nav && nav.contains(a)) setMenu(false);
                return;
            }
            e.preventDefault();
            if (nav && nav.contains(a)) setMenu(false);
            go(id);
        });

        $$("[data-close]", sheet).forEach(function (b) {
            b.addEventListener("click", requestClose);
        });
        $$("[data-prev]", sheet).forEach(function (b) {
            b.addEventListener("click", function () {
                step(-1);
            });
        });
        $$("[data-next]", sheet).forEach(function (b) {
            b.addEventListener("click", function () {
                step(1);
            });
        });

        /* Escape: animate out instead of the dialog's instant close */
        sheet.addEventListener("cancel", function (e) {
            e.preventDefault();
            requestClose();
        });

        /* Backdrop click: the dialog element itself is only hit outside the panel */
        sheet.addEventListener("click", function (e) {
            if (e.target === sheet) requestClose();
        });

        /* Arrow keys move between sections, unless the user is in a form or code block */
        sheet.addEventListener("keydown", function (e) {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            var t = e.target;
            if (t.closest && t.closest("input, textarea, select, pre, summary")) return;
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
        });

        addEventListener("popstate", syncFromLocation);
        addEventListener("hashchange", syncFromLocation);

        /* deep link on first load */
        var initialId = decodeURIComponent(location.hash.slice(1));
        if (indexForId(initialId) > -1) {
            history.replaceState(stateFor(false), "", "#" + initialId);
            show(indexForId(initialId), initialId);
        }
    } else {
        /* No <dialog> support: show sections inline as a long page */
        root.classList.remove("js");
        armPageAnimations();
    }

    /* ---------------- Overview reveal + count-up ---------------- */

    function countUp(el) {
        var target = parseFloat(el.getAttribute("data-count"));
        var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
        var suffix = el.getAttribute("data-suffix") || "";
        if (reduceMotion || isNaN(target)) return;
        var start = null;
        var duration = 1300;
        el.textContent = (0).toFixed(decimals) + suffix;
        function frame(ts) {
            if (start === null) start = ts;
            var t = Math.min(1, (ts - start) / duration);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = (target * eased).toFixed(decimals) + suffix;
            if (t < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    var bento = $(".bento");
    if (bento) {
        var reveal = function () {
            bento.classList.add("is-visible");
            setTimeout(function () {
                $$("[data-count]", bento).forEach(countUp);
            }, 250);
        };
        if (hasIO) {
            var bentoIO = new IntersectionObserver(function (entries) {
                if (entries[0].isIntersecting) {
                    reveal();
                    bentoIO.disconnect();
                }
            }, { threshold: 0.08 });
            bentoIO.observe(bento);
        } else {
            reveal();
        }
    }

    /* ---------------- Pointer glow on tiles ---------------- */

    if (finePointer && !reduceMotion) {
        $$(".tile").forEach(function (tile) {
            tile.addEventListener("pointermove", function (e) {
                var r = tile.getBoundingClientRect();
                tile.style.setProperty("--mx", e.clientX - r.left + "px");
                tile.style.setProperty("--my", e.clientY - r.top + "px");
            });
        });

        /* Magnetic buttons: a small pull toward the cursor */
        $$(".magnetic").forEach(function (btn) {
            btn.addEventListener("pointermove", function (e) {
                var r = btn.getBoundingClientRect();
                var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
                var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
                btn.style.transform = "translate(" + (dx * 8).toFixed(1) + "px," + (dy * 6).toFixed(1) + "px)";
            });
            btn.addEventListener("pointerleave", function () {
                btn.style.transform = "";
            });
        });
    }

    /* ---------------- Scroll progress ---------------- */

    var progress = $(".scroll-progress");
    var ticking = false;

    function updateProgress() {
        var max = document.documentElement.scrollHeight - innerHeight;
        var p = max > 0 ? Math.min(1, scrollY / max) : 0;
        progress.style.setProperty("--progress", p.toFixed(4));
        ticking = false;
    }

    if (progress) {
        addEventListener("scroll", function () {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(updateProgress);
            }
        }, { passive: true });
        updateProgress();
    }

    /* ---------------- Footer year ---------------- */

    var year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
})();
