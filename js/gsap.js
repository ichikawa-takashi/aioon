document.addEventListener("DOMContentLoaded", () => {
    if (!window.gsap || !window.ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);

    // const trigger = document.querySelector(".about__image");
    // if (trigger) {
    //     const svgs = trigger.querySelectorAll("svg");
    //     svgs.forEach((svgEl) => setupDiagramAnimation(svgEl, trigger));
    // }

    const SVG_NS = "http://www.w3.org/2000/svg";

    setupHeroFlowAnimation();
    setupHeroFlowSpAnimation();

    // パスの始点→終点でx座標がどちらに進むか（左→右 or 右→左）を判定する
    function getPathDirection(path) {
        if (!path || !path.getTotalLength) return 1;
        const len = path.getTotalLength();
        if (!len) return 1;
        const start = path.getPointAtLength(0);
        const end = path.getPointAtLength(len);
        return start.x <= end.x ? 1 : -1;
    }

    // 矢印svgの中身を<g>でラップし、進行方向に応じて左→右 or 右→左に伸びる
    // クリップ矩形を仕込む。dasharrayには一切触れないので、描画中もずっと
    // 元の点線パターンのまま見える。
    function prepareArrowClip(svgEl, idx) {
        const vb = svgEl.viewBox.baseVal;
        if (!vb || !vb.width) return null;

        const children = Array.from(svgEl.children).filter((c) => c.tagName.toLowerCase() !== "defs");
        const mainPath = children.find((c) => c.tagName.toLowerCase() === "path") || children[0];
        const direction = getPathDirection(mainPath);

        const g = document.createElementNS(SVG_NS, "g");
        children.forEach((c) => g.appendChild(c));

        const clipId = `hero-flow-arrow-clip-${idx}-${Math.round(vb.width)}-${Math.round(vb.height)}`;
        const rect = document.createElementNS(SVG_NS, "rect");
        rect.setAttribute("y", vb.y);
        rect.setAttribute("height", vb.height);

        if (direction >= 0) {
            rect.setAttribute("x", vb.x);
            rect.setAttribute("width", 0);
        } else {
            rect.setAttribute("x", vb.x + vb.width);
            rect.setAttribute("width", vb.width);
        }

        const clipPath = document.createElementNS(SVG_NS, "clipPath");
        clipPath.setAttribute("id", clipId);
        clipPath.appendChild(rect);

        let defs = svgEl.querySelector("defs");
        if (!defs) {
            defs = document.createElementNS(SVG_NS, "defs");
            svgEl.appendChild(defs);
        }
        defs.appendChild(clipPath);

        g.setAttribute("clip-path", `url(#${clipId})`);
        svgEl.appendChild(g);

        return {
            rect,
            revealVars: direction >= 0 ? {
                attr: {
                    width: vb.width
                }
            } : {
                attr: {
                    x: vb.x
                }
            },
        };
    }

    function prepareArrowClips(container, arrowSelector) {
        const arrowSvgSelector = arrowSelector
            .split(",")
            .map((s) => `${s.trim()} svg`)
            .join(", ");

        const arrowClips = new Map();
        container.querySelectorAll(arrowSvgSelector).forEach((svgEl, idx) => {
            const clip = prepareArrowClip(svgEl, idx);
            if (clip) arrowClips.set(svgEl, clip);
        });
        return arrowClips;
    }

    // PC版：横一列の短いストリップなので、1つのScrollTriggerでまとめて
    // 画像は .feature-note と同じ「ポコっ」ポップイン、矢印は方向に応じて
    // クリップが伸びる描画アニメーションを順番に再生する。
    function setupHeroFlowAnimation() {
        if (!window.matchMedia("(min-width: 768px)").matches) return;

        const container = document.querySelector(".hero__flow");
        if (!container) return;

        const itemSelector = ".hero__item";
        const arrowSelector = ".hero__arrow01, .hero__arrow02";
        const items = Array.from(container.children);

        gsap.set(container.querySelectorAll(itemSelector), {
            opacity: 0,
            y: 32
        });
        const arrowClips = prepareArrowClips(container, arrowSelector);

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: container,
                start: "top 75%",
                once: true,
            },
        });

        items.forEach((el) => {
            if (el.matches(itemSelector)) {
                tl.to(el, {
                    opacity: 1,
                    y: 0,
                    duration: 0.4,
                    ease: "power2.out"
                }, "+=0.02");
                return;
            }

            if (!el.matches(arrowSelector)) return;

            const svgEl = el.querySelector("svg");
            const clip = svgEl ? arrowClips.get(svgEl) : null;
            if (!clip) return;

            tl.to(clip.rect, {
                ...clip.revealVars,
                duration: 0.45,
                ease: "power1.inOut"
            }, "+=0.02");
        });
    }

    // SP版：縦に長いので、要素ごとに画面に入ったタイミングで個別に発火する。
    // ただし早いスクロールで複数要素が一気に画面に入っても同時再生にはせず、
    // 上から順番にキューで直列再生する。
    function setupHeroFlowSpAnimation() {
        if (window.matchMedia("(min-width: 768px)").matches) return;

        const container = document.querySelector(".hero-flow-sp");
        if (!container) return;

        const itemSelector = ".hero-flow-sp__item";
        const arrowSelector = ".hero-flow-sp__arrow";
        const items = Array.from(container.children);

        gsap.set(container.querySelectorAll(itemSelector), {
            opacity: 0,
            y: 32
        });
        const arrowClips = prepareArrowClips(container, arrowSelector);

        let chain = Promise.resolve();

        items.forEach((el) => {
            ScrollTrigger.create({
                trigger: el,
                start: "top 90%",
                once: true,
                onEnter: () => {
                    chain = chain.then(
                        () =>
                        new Promise((resolve) => {
                            if (el.matches(itemSelector)) {
                                gsap.to(el, {
                                    opacity: 1,
                                    y: 0,
                                    duration: 0.4,
                                    ease: "power2.out",
                                    onComplete: resolve,
                                });
                                return;
                            }

                            const svgEl = el.matches(arrowSelector) ? el.querySelector("svg") : null;
                            const clip = svgEl ? arrowClips.get(svgEl) : null;
                            if (!clip) {
                                resolve();
                                return;
                            }

                            gsap.to(clip.rect, {
                                ...clip.revealVars,
                                duration: 0.45,
                                ease: "power1.inOut",
                                onComplete: resolve,
                            });
                        })
                    );
                },
            });
        });
    }

    function parseLineEndpoints(d) {
        const m = d.match(/M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/);
        const x1 = parseFloat(m[1]);
        const y1 = parseFloat(m[2]);

        const l = d.match(/L\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/);
        if (l) {
            return {
                x1,
                y1,
                x2: parseFloat(l[1]),
                y2: parseFloat(l[2])
            };
        }

        const v = d.match(/V\s*(-?[\d.]+)/);
        return {
            x1,
            y1,
            x2: x1,
            y2: parseFloat(v[1])
        };
    }

    function isCircleBearing(el) {
        return el.tagName.toLowerCase() === "circle" || !!el.querySelector("circle");
    }

    function isPlainGlyphPath(el) {
        return (
            el.tagName.toLowerCase() === "path" &&
            el.getAttribute("fill") === "#262626" &&
            !el.hasAttribute("stroke")
        );
    }

    function setupDiagramAnimation(svgEl, triggerEl) {
        const pillFill = svgEl.querySelector('rect[fill*="paint6"]');
        if (!pillFill) return;

        const pillStroke = pillFill.nextElementSibling;
        const px = parseFloat(pillFill.getAttribute("x"));
        const py = parseFloat(pillFill.getAttribute("y"));
        const pw = parseFloat(pillFill.getAttribute("width"));
        const ph = parseFloat(pillFill.getAttribute("height"));
        const centerX = px + pw / 2;
        const centerY = py + ph / 2;

        const rootChildren = Array.from(svgEl.children);
        const pillIndex = rootChildren.indexOf(pillFill);

        // 中央の吹き出し直前にある長いテキストパス（"プロの知識がaioonに集約"）をキャプションとして扱う
        const beforePill = rootChildren[pillIndex - 1];
        const captionEl = beforePill && isPlainGlyphPath(beforePill) ? beforePill : null;

        // 吹き出しの後ろ、<defs>の手前までが "aioon" のロゴ文字パス
        const wordmarkEls = [];
        if (pillStroke) {
            let el = pillStroke.nextElementSibling;
            while (el && el.tagName.toLowerCase() !== "defs") {
                wordmarkEls.push(el);
                el = el.nextElementSibling;
            }
        }

        const centerEls = [pillFill, pillStroke, captionEl, ...wordmarkEls].filter(Boolean);

        const lineEls = Array.from(svgEl.querySelectorAll('path[stroke-dasharray]'));
        const circles = Array.from(svgEl.querySelectorAll("circle"));
        const anchors = rootChildren.filter(isCircleBearing);
        const clusterCache = new Map();

        function getNodeCluster(circle) {
            if (clusterCache.has(circle)) return clusterCache.get(circle);

            let anchor = circle;
            while (anchor.parentElement !== svgEl) anchor = anchor.parentElement;

            const idx = rootChildren.indexOf(anchor);
            let nextIdx = pillIndex;
            anchors.forEach((a) => {
                const aIdx = rootChildren.indexOf(a);
                if (aIdx > idx && aIdx < nextIdx) nextIdx = aIdx;
            });

            let cluster = rootChildren
                .slice(idx, nextIdx)
                .filter((el) => el !== pillFill && el !== pillStroke && el !== captionEl);

            let sawLabel = false;
            cluster = cluster.filter((el) => {
                if (isPlainGlyphPath(el)) {
                    if (sawLabel) return false; // これ以降のキャプション等は除外
                    sawLabel = true;
                }
                return true;
            });

            clusterCache.set(circle, cluster);
            return cluster;
        }

        const lineData = lineEls
            .map((line) => {
                const d = line.getAttribute("d");
                if (!d) return null;

                const {
                    x1,
                    y1,
                    x2,
                    y2
                } = parseLineEndpoints(d);
                const d1 = Math.hypot(x1 - centerX, y1 - centerY);
                const d2 = Math.hypot(x2 - centerX, y2 - centerY);
                const start = d1 <= d2 ? {
                    x: x1,
                    y: y1
                } : {
                    x: x2,
                    y: y2
                };
                const end = d1 <= d2 ? {
                    x: x2,
                    y: y2
                } : {
                    x: x1,
                    y: y1
                };

                let nearest = null;
                let nearestDist = Infinity;
                circles.forEach((c) => {
                    const cx = parseFloat(c.getAttribute("cx"));
                    const cy = parseFloat(c.getAttribute("cy"));
                    const dist = Math.hypot(cx - end.x, cy - end.y);
                    if (dist < nearestDist) {
                        nearestDist = dist;
                        nearest = c;
                    }
                });

                if (!nearest) return null;
                return {
                    line,
                    start,
                    end,
                    circle: nearest
                };
            })
            .filter(Boolean);

        // 初期状態：中央だけが見えている状態にリセット
        gsap.set(centerEls, {
            opacity: 0,
            y: 6
        });

        lineData.forEach(({
            line,
            start
        }) => {
            line.setAttribute("d", `M${start.x} ${start.y} L${start.x} ${start.y}`);
        });

        lineData.forEach(({
            circle
        }) => {
            const cluster = getNodeCluster(circle);
            if (!cluster.length) return;
            gsap.set(cluster, {
                opacity: 0,
                scale: 0.5,
                svgOrigin: `${circle.getAttribute("cx")} ${circle.getAttribute("cy")}`,
            });
        });

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: triggerEl,
                start: "top 75%",
                once: true,
            },
        });

        // 1. 中央の文字（吹き出し＋ロゴ＋キャプション）がフェードイン
        tl.to(centerEls, {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: "power2.out"
        });

        // 2. 点線が中央から6方向へ伸び、伸びきったところでアイコン＋テキストが出現
        lineData.forEach((data, i) => {
            const proxy = {
                t: 0
            };
            const cluster = getNodeCluster(data.circle);
            const offset = 0.25 + i * 0.12;

            tl.to(
                proxy, {
                    t: 1,
                    duration: 0.6,
                    ease: "power2.out",
                    onUpdate: () => {
                        const x = data.start.x + (data.end.x - data.start.x) * proxy.t;
                        const y = data.start.y + (data.end.y - data.start.y) * proxy.t;
                        data.line.setAttribute("d", `M${data.start.x} ${data.start.y} L${x} ${y}`);
                    },
                },
                offset
            );

            if (cluster.length) {
                tl.to(
                    cluster, {
                        opacity: 1,
                        scale: 1,
                        duration: 0.4,
                        ease: "back.out(1.6)"
                    },
                    offset + 0.4
                );
            }
        });
    }


    function setupFeatureNoteAnimation(selector) {
        gsap.utils.toArray(selector).forEach((note) => {
            const contents = note.querySelectorAll(":scope > *");

            gsap.set(note, {
                scale: 0,
                transformOrigin: "right top",
            });

            gsap.set(contents, {
                autoAlpha: 0,
            });

            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: note,
                    start: "top 80%",
                    toggleActions: "play none none none",
                    once: true,
                },
            });

            tl.to(note, {
                    scale: 1,
                    duration: 0.5,
                    ease: "power2.out",
                })
                .to(contents, {
                    autoAlpha: 1,
                    duration: 0.2,
                    ease: "power1.out",
                });
        });
    }

    if (window.matchMedia("(min-width: 768px)").matches) {
        setupFeatureNoteAnimation(".feature-note");
    } else {
        setupFeatureNoteAnimation(".feature-sp__note");
    }

    // 初期状態
    gsap.set(".about__image", {
        clipPath: "circle(0% at 50% 50%)",
    });

    // アニメーション
    gsap.to(".about__image", {
        clipPath: "circle(75% at 50% 50%)",
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
            trigger: ".about__image",
            start: "top 80%",
            toggleActions: "play none none none",
            once: true,
        },
    });


});