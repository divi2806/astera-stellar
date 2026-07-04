// @ts-nocheck
"use client";

import { useEffect } from "react";

export function AsteraInteractions() {
	useEffect(() => {
		/* Shared interactions: theme toggle, mobile menu, banner, FAQ, scroll reveal */
		(function () {
			"use strict";
		
			/* ---- Mobile menu ---- */
			const burger = document.querySelector(".hamburger");
			const menu = document.querySelector(".mobile-menu");
			function closeMenu() {
				document.body.classList.remove("menu-open");
				if (burger) burger.setAttribute("aria-expanded", "false");
			}
			if (burger) {
				burger.addEventListener("click", function () {
					const open = document.body.classList.toggle("menu-open");
					burger.setAttribute("aria-expanded", String(open));
				});
			}
			if (menu) {
				menu
					.querySelectorAll("a")
					.forEach((a) => a.addEventListener("click", closeMenu));
				const bd = menu.querySelector(".backdrop");
				if (bd) bd.addEventListener("click", closeMenu);
			}
			document.addEventListener("keydown", (e) => {
				if (e.key === "Escape") closeMenu();
			});
		
			/* ---- Promo banner dismiss ---- */
			const close = document.querySelector(".promo-close");
			if (close) {
					if (sessionStorage.getItem("astera-promo") === "hidden")
					document.body.classList.add("promo-hidden");
				close.addEventListener("click", function () {
					document.body.classList.add("promo-hidden");
					try {
						sessionStorage.setItem("astera-promo", "hidden");
					} catch (e) {}
				});
			}
		
			/* ---- Theme toggle (with view-transition circular mask) ---- */
			const toggle = document.querySelector(".theme-toggle");
			function applyTheme(t) {
				document.documentElement.classList.toggle("dark", t === "dark");
				try {
					localStorage.setItem("astera-theme", t);
				} catch (e) {}
			}
			if (toggle) {
				toggle.addEventListener("click", function (ev) {
					const next = document.documentElement.classList.contains("dark")
						? "light"
						: "dark";
					const supportsVT =
						typeof document.startViewTransition === "function" &&
						!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
					if (!supportsVT) {
						applyTheme(next);
						return;
					}
					const x = ev.clientX,
						y = ev.clientY;
					const r = Math.hypot(
						Math.max(x, innerWidth - x),
						Math.max(y, innerHeight - y),
					);
					const tr = document.startViewTransition(() => applyTheme(next));
					tr.ready.then(() => {
						document.documentElement.animate(
							{
								clipPath: [
									`circle(0px at ${x}px ${y}px)`,
									`circle(${r}px at ${x}px ${y}px)`,
								],
							},
							{
								duration: 500,
								easing: "ease-in-out",
								pseudoElement: "::view-transition-new(root)",
							},
						);
					});
				});
			}
		
			/* ---- FAQ accordion ---- */
			document.querySelectorAll(".faq-q").forEach(function (q) {
				q.addEventListener("click", function () {
					const item = q.closest(".faq-item");
					const wasOpen = item.classList.contains("open");
					// single-open behavior within a list
					const list = item.closest(".faq");
					if (list)
						list.querySelectorAll(".faq-item.open").forEach((i) => {
							if (i !== item) i.classList.remove("open");
						});
					item.classList.toggle("open", !wasOpen);
					q.setAttribute("aria-expanded", String(!wasOpen));
				});
			});
		
			/* ---- 3D tilt / click pop for product cards ---- */
			const motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			const canHover = window.matchMedia("(hover: hover)").matches;
			if (motionOK && canHover) {
				document
					.querySelectorAll(
						".swap-dashboard, .product-visual, .protocol-screen, .capital-steps div",
					)
					.forEach((card) => {
						card.classList.add("tilt-3d");
						card.addEventListener("pointermove", (event) => {
							const rect = card.getBoundingClientRect();
							const x = (event.clientX - rect.left) / rect.width - 0.5;
							const y = (event.clientY - rect.top) / rect.height - 0.5;
							card.style.setProperty("--tilt-y", `${(x * 10).toFixed(2)}deg`);
							card.style.setProperty("--tilt-x", `${(-y * 8).toFixed(2)}deg`);
							card.style.setProperty("--tilt-scale", "1.08");
							card.classList.add("is-tilting");
						});
						card.addEventListener("pointerleave", () => {
							card.classList.remove("is-tilting", "is-popped");
							card.style.removeProperty("--tilt-x");
							card.style.removeProperty("--tilt-y");
							card.style.removeProperty("--tilt-scale");
						});
						card.addEventListener("pointerdown", () => {
							card.classList.add("is-popped");
							window.setTimeout(() => card.classList.remove("is-popped"), 420);
						});
					});
			}
		
			/* ---- One-card protocol carousel ---- */
			document.querySelectorAll(".protocol-carousel").forEach((carousel) => {
				const track = carousel.querySelector(".protocol-track");
				const slides = Array.from(carousel.querySelectorAll(".protocol-slide"));
				const prev = carousel.querySelector(".carousel-prev");
				const next = carousel.querySelector(".carousel-next");
				const dots = Array.from(carousel.querySelectorAll(".carousel-dots button"));
				if (!track || slides.length === 0) return;
		
				let active = Math.max(
					0,
					slides.findIndex((slide) => slide.classList.contains("is-active")),
				);
				let timer = null;
				let paused = false;
		
				function render() {
					track.style.transform = `translateX(${-active * 100}%)`;
					slides.forEach((slide, index) => {
						const current = index === active;
						slide.classList.toggle("is-active", current);
						slide.setAttribute("aria-hidden", String(!current));
						slide.tabIndex = current ? 0 : -1;
					});
					dots.forEach((dot, index) => {
						dot.classList.toggle("is-active", index === active);
						dot.setAttribute("aria-current", String(index === active));
					});
				}
				function go(delta) {
					active = (active + delta + slides.length) % slides.length;
					render();
				}
				function start() {
					if (!motionOK || timer) return;
					timer = window.setInterval(() => {
						if (!paused) go(1);
					}, 4200);
				}
				function stop() {
					if (timer) window.clearInterval(timer);
					timer = null;
				}
		
				prev?.addEventListener("click", () => go(-1));
				next?.addEventListener("click", () => go(1));
				dots.forEach((dot, index) => {
					dot.addEventListener("click", () => {
						active = index;
						render();
					});
				});
				carousel.addEventListener("mouseenter", () => {
					paused = true;
				});
				carousel.addEventListener("mouseleave", () => {
					paused = false;
				});
				carousel.addEventListener("focusin", () => {
					paused = true;
				});
				carousel.addEventListener("focusout", () => {
					paused = false;
				});
				document.addEventListener("visibilitychange", () => {
					if (document.hidden) stop();
					else start();
				});
				render();
				start();
			});
		
			/* ---- Scroll reveal ---- */
			const reveals = document.querySelectorAll(".reveal");
			if (reveals.length) {
				reveals.forEach((r, index) => {
					r.style.setProperty("--reveal-i", String(Math.min(index % 6, 5)));
				});
				if (!("IntersectionObserver" in window)) {
					reveals.forEach((r) => r.classList.add("in"));
				} else {
					const io = new IntersectionObserver(
						function (entries) {
							entries.forEach(function (e) {
								if (e.isIntersecting) {
									e.target.classList.add("in");
									io.unobserve(e.target);
								}
							});
						},
						{ threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
					);
					reveals.forEach((r) => io.observe(r));
					// Failsafe: guarantee no element stays permanently hidden if the
					// observer never fires for it (fast scroll, full-page capture, etc).
					// Above-fold items still animate via the observer; this only rescues
					// anything still hidden a moment after the page settles.
					const failsafe = () =>
						document
							.querySelectorAll(".reveal:not(.in)")
							.forEach((r) => r.classList.add("in"));
					window.addEventListener("load", () => setTimeout(failsafe, 1200));
					setTimeout(failsafe, 2500);
				}
			}
		})();
		
	}, []);

	return null;
}
