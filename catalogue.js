
(function () {
    "use strict";

    const BASE = "https://efectus4k.github.io/chaser-catalogue/";
    const EMAIL = "seyithanozkan@chaserblinds.com";
    const CATALOGUE_URL = "/request-catalogue";

    if (window.__chaserV34) return;
    window.__chaserV34 = true;

    window.ChaserCatalogue = {
        version: "3.4",
        status: "active"
    };

    function loadCSS() {
        if (document.getElementById("chaser-central-css")) return;

        const link = document.createElement("link");
        link.id = "chaser-central-css";
        link.rel = "stylesheet";
        link.href = BASE + "catalogue.css?v=2";
        document.head.appendChild(link);
    }

    let busy = false;
    async function init() {
        if (busy || document.querySelector("[data-chaser-new]")) return;
        const path = location.pathname.replace(/\/$/, "").toLowerCase();
        const explicit = document.querySelector("[data-chaser-collection]");
        if (explicit?.dataset.ready) return;
        // Only known collection routes with an existing catalogue mount.
        const match = path.match(/^\/([a-z0-9-]+)-series$/);
        if (!explicit && !match) return;
        const key = explicit ? explicit.dataset.chaserCollection.toUpperCase() : match[1].toUpperCase();
        busy = true;
        try {
            const response = await fetch(BASE + "collections.json", {cache:"no-store"});
            if (!response.ok) throw new Error("Database HTTP " + response.status);
            const database = await response.json();
            if (!Object.prototype.hasOwnProperty.call(database, key)) return;
            const config = database[key];
            if (!config || !Array.isArray(config.fabrics) || !config.fabrics.length) return;
            const current = document.querySelector("[data-chaser-collection]");
            if (current?.dataset.ready) return;
            const legacy = current || document.getElementById("chaser-explorer");
            let grid = null;
            if (!legacy) {
                // Only matching collection routes with the inspected single-grid layout.
                if (!match || match[1].toUpperCase() !== key) return;
                const sections = document.querySelectorAll("main section[data-section-id]");
                if (sections.length !== 1) return;
                const grids = sections[0].querySelectorAll(".content-wrapper .fluid-engine");
                if (grids.length !== 1) return;
                grid = grids[0];
                const imageCount = grid.querySelectorAll("img").length;
                const detailCount = (grid.innerText.match(/Product Details/gi) || []).length;
                if (!imageCount || imageCount !== config.fabrics.length || detailCount !== imageCount) {
                    console.warn("CHASER V3.4 — layout or count mismatch; original retained", key, imageCount, config.fabrics.length);
                    return;
                }
            }
            if (legacy && !current && !legacy.querySelector(".catalogue-layout")) return;
            const root = document.createElement("div");
            root.id = "chaser-explorer";
            root.dataset.chaserCollection = key;
            loadCSS();
            render(root, config);
            root.dataset.ready = "true";
            if (legacy) {
                legacy.replaceWith(root);
            } else {
                // Keep original blocks in the DOM; hide only after rendering.
                grid.insertAdjacentElement("afterend", root);
                grid.style.setProperty("display", "none", "important");
            }
            console.log("CHASER V3.4 — " + key + " LOADED");
        } catch (error) {
            console.error("CHASER V3.4:", error);
        } finally { busy = false; }
    }

    function render(root, config) {

        const fabrics = config.fabrics;
        const collection = config.collection;
        const application = config.application || "To be confirmed";

        let activeIndex = 0;

        root.innerHTML = `
            <div class="catalogue-layout">

                <div class="zoom-container">
                    <img class="main-photo" alt="Fabric preview">
                    <button type="button" class="zoom-icon"
                        aria-label="Enlarge image">⤢</button>
                </div>

                <div>
                    <div class="brand">
                        CHASER BLINDS — FABRIC EXPLORER
                    </div>

                    <div class="collection"></div>

                    <p>Explore our fabric collection.</p>

                    <div class="swatches"></div>

                    <div class="details">
                        <strong class="fabric-code"></strong>
                        <div class="collection-info"></div>
                        <div class="application-info"></div>
                    </div>

                    <a class="sample">
                        REQUEST A CATALOGUE
                    </a>

                    <button type="button"
                        class="compare-toggle"
                        aria-expanded="false">
                        COMPARE FABRICS
                    </button>

                    <details class="technical-panel">
                        <summary>TECHNICAL SPECIFICATIONS</summary>
                        <div class="technical-content"></div>
                    </details>
                </div>
            </div>

            <div class="compare-panel" hidden>

                <div class="compare-heading">
                    COMPARE FABRICS
                </div>

                <div class="compare-grid">

                    <div class="compare-item">
                        <select aria-label="First fabric"></select>
                        <img alt="First fabric">
                        <div class="compare-code"></div>
                    </div>

                    <div class="compare-item">
                        <select aria-label="Second fabric"></select>
                        <img alt="Second fabric">
                        <div class="compare-code"></div>
                    </div>

                </div>

                <a class="compare-request">
                    REQUEST A QUOTATION
                </a>

            </div>
        `;

        const photo = root.querySelector(".main-photo");
        const swatches = root.querySelector(".swatches");
        const zoom = root.querySelector(".zoom-container");

        function mailLink(subject) {
            return "mailto:" + EMAIL +
                "?subject=" + encodeURIComponent(subject);
        }

        root.querySelector(".collection").textContent =
            collection.toUpperCase() + " COLLECTION";

        root.querySelector(".collection-info").textContent =
            "Collection: " + collection;

        root.querySelector(".application-info").textContent =
            "Application: " + application;

        root.querySelector(".sample").href = CATALOGUE_URL;

        function selectFabric(index) {

            activeIndex = index;

            const fabric = fabrics[index];

            photo.src = fabric.image;
            photo.alt = fabric.code;

            root.querySelector(".fabric-code").textContent =
                "Fabric Code: " + fabric.code;

            swatches.querySelectorAll("button").forEach((button, i) => {
                button.classList.toggle("active", i === index);
                button.setAttribute("aria-pressed", String(i === index));
            });
        }

        fabrics.forEach((fabric, index) => {

            const button = document.createElement("button");
            button.type = "button";
            button.className = "swatch";
            button.setAttribute("aria-label", fabric.code);

            const img = document.createElement("img");
            img.src = fabric.image;
            img.alt = fabric.code;
            img.loading = "lazy";

            const label = document.createElement("span");
            label.textContent = fabric.code.split("-").pop();

            button.append(img, label);

            button.onclick = () => selectFabric(index);

            swatches.appendChild(button);
        });

        selectFabric(0);

        // IMAGE ZOOM

        zoom.addEventListener("mousemove", event => {

            const rect = zoom.getBoundingClientRect();

            const x = (event.clientX - rect.left) / rect.width * 100;
            const y = (event.clientY - rect.top) / rect.height * 100;

            photo.style.transformOrigin = x + "% " + y + "%";
        });

        zoom.addEventListener("mouseleave", () => {
            photo.style.transformOrigin = "center";
        });

        // LIGHTBOX

        const lightbox = document.createElement("div");

        lightbox.className = "chaser-lightbox";
        lightbox.hidden = true;

        lightbox.setAttribute("role", "dialog");
        lightbox.setAttribute("aria-modal", "true");
        lightbox.setAttribute("aria-label", "Fabric image viewer");

        lightbox.innerHTML = `
            <button type="button" class="close"
                aria-label="Close">×</button>

            <button type="button" class="prev"
                aria-label="Previous fabric">‹</button>

            <img alt="Fabric preview">

            <button type="button" class="next"
                aria-label="Next fabric">›</button>

            <div class="image-code"></div>
        `;

        document.body.appendChild(lightbox);

        let previousOverflow = "";
        let previousFocus = null;

        function updateLightbox() {

            const fabric = fabrics[activeIndex];

            lightbox.querySelector("img").src = fabric.image;
            lightbox.querySelector("img").alt = fabric.code;

            lightbox.querySelector(".image-code").textContent =
                fabric.code;
        }

        function openLightbox() {

            if (!lightbox.hidden) return;

            previousOverflow = document.body.style.overflow;
            previousFocus = document.activeElement;

            updateLightbox();

            lightbox.hidden = false;
            document.body.style.overflow = "hidden";

            lightbox.querySelector(".close").focus();
        }

        function closeLightbox() {

            lightbox.hidden = true;
            document.body.style.overflow = previousOverflow;

            if (previousFocus) previousFocus.focus();
        }

        function navigate(direction) {

            selectFabric(
                (activeIndex + direction + fabrics.length)
                % fabrics.length
            );

            updateLightbox();
        }

        zoom.onclick = openLightbox;

        lightbox.querySelector(".close").onclick = closeLightbox;
        lightbox.querySelector(".prev").onclick = () => navigate(-1);
        lightbox.querySelector(".next").onclick = () => navigate(1);

        lightbox.onclick = event => {
            if (event.target === lightbox) closeLightbox();
        };

        document.addEventListener("keydown", event => {

            if (lightbox.hidden) return;

            if (event.key === "Escape") closeLightbox();

            if (event.key === "ArrowLeft") navigate(-1);

            if (event.key === "ArrowRight") navigate(1);

            if (event.key === "Tab") {

                const buttons = [...lightbox.querySelectorAll("button")];
                const first = buttons[0];
                const last = buttons[buttons.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });

        // FABRIC COMPARISON

        const panel = root.querySelector(".compare-panel");
        const toggle = root.querySelector(".compare-toggle");
        const items = [...panel.querySelectorAll(".compare-item")];

        function updateComparison() {

            const codes = items.map(item => {

                const index = Number(item.querySelector("select").value);
                const fabric = fabrics[index];

                item.querySelector("img").src = fabric.image;
                item.querySelector("img").alt = fabric.code;

                item.querySelector(".compare-code").textContent =
                    fabric.code;

                return fabric.code;
            });

            panel.querySelector(".compare-request").href =
                mailLink("Quotation Request - " + codes.join(" & "));
        }

        items.forEach((item, index) => {

            const select = item.querySelector("select");

            fabrics.forEach((fabric, i) => {

                const option = document.createElement("option");

                option.value = i;
                option.textContent = fabric.code;

                select.appendChild(option);
            });

            select.value = index === 0 ? 0 : fabrics.length - 1;
            select.onchange = updateComparison;
        });

        if (fabrics.length < 2) toggle.hidden = true;

        toggle.onclick = () => {

            panel.hidden = !panel.hidden;

            toggle.textContent = panel.hidden
                ? "COMPARE FABRICS"
                : "CLOSE COMPARISON";

            toggle.setAttribute("aria-expanded", String(!panel.hidden));

            if (!panel.hidden) {

                items[0].querySelector("select").value = activeIndex;

                if (
                    Number(items[1].querySelector("select").value)
                    === activeIndex
                ) {
                    items[1].querySelector("select").value =
                        (activeIndex + 1) % fabrics.length;
                }

                updateComparison();

                panel.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        };

        updateComparison();

        // TECHNICAL SPECIFICATIONS

        const technical = root.querySelector(".technical-content");

        const specifications = Array.isArray(config.specifications)
            ? config.specifications
            : Object.entries(config.specifications || {});

        const specs = [
            ["Collection", collection],
            ["Product Type", application],
            ...specifications
        ];

        specs.forEach(spec => {

            const row = document.createElement("div");
            row.className = "technical-row";

            const label = document.createElement("span");
            label.textContent = spec[0];

            const value = document.createElement("span");
            value.className = "technical-value";
            value.textContent = spec[1] || "To be confirmed";

            row.append(label, value);
            technical.appendChild(row);
        });

        const note = document.createElement("p");
        note.className = "technical-note";

        note.textContent =
            "Technical information is subject to confirmation. " +
            "Please contact our sales team for detailed specifications.";

        technical.appendChild(note);

        const request = document.createElement("a");

        request.className = "technical-request";
        request.textContent = "REQUEST TECHNICAL INFORMATION";

        request.href = mailLink("Technical Information - " + collection);

        request.addEventListener("click", () => {

            request.href = mailLink(
                "Technical Information - " + fabrics[activeIndex].code
            );
        });

        technical.appendChild(request);
    }

    if (/^\/[a-z0-9-]+-series\/?$/i.test(location.pathname)) {
        if (document.readyState === "complete") setTimeout(init, 500);
        else window.addEventListener("load", () => setTimeout(init, 500), {once:true});
        setTimeout(init, 2500);
    } else if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }

})();
