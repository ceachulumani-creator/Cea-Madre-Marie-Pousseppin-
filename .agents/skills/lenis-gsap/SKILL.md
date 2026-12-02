---
name: lenis-gsap
description: Integrate Lenis smooth scrolling with GSAP's ticker and ScrollTrigger, including clock synchronization, refresh behavior, and complete cleanup.
---

# Lenis with GSAP

Use this skill when a project combines Lenis with GSAP or ScrollTrigger. Preserve the project's framework and lifecycle patterns; use the installed `gsap-core` or `gsap-scrolltrigger` skills as complementary guidance when available.

For a first integration, use the setup below and explain the seconds-to-milliseconds conversion. For production changes, inspect ticker ownership and cleanup, the configured scroller, and page/layout transitions before editing.

```js
const lenis = new Lenis({ autoRaf: false })
const unsubscribe = lenis.on('scroll', ScrollTrigger.update)
const update = (time) => lenis.raf(time * 1000)

gsap.ticker.add(update)
gsap.ticker.lagSmoothing(0)

// On teardown:
gsap.ticker.remove(update)
unsubscribe()
lenis.destroy()
```

Register `ScrollTrigger` with GSAP when required by the app. `lagSmoothing(0)` changes global GSAP ticker behavior; use it deliberately and coordinate the global setting with the rest of the app.

## Synchronize the animation clock

- Use one frame-loop owner. For GSAP-driven updates, set Lenis `autoRaf: false` and add a stable callback to `gsap.ticker` that calls `lenis.raf(time * 1000)`. GSAP ticker time is in seconds; Lenis expects milliseconds.
- Remove that exact callback from the ticker when the integration is torn down.
- When ScrollTrigger is used, connect Lenis scroll events to `ScrollTrigger.update`. Remove the exact listener during teardown.
- The official Lenis example disables GSAP lag smoothing with `gsap.ticker.lagSmoothing(0)` to avoid delayed scroll-linked updates. This changes shared ticker behavior; mention it when relevant to a larger app and avoid silently imposing it if the app intentionally relies on lag smoothing.
- Do not also enable Lenis `autoRaf` or start another `requestAnimationFrame` loop for the same instance.

## Layout changes and refresh

When content height or pinned layout changes after initialization, ensure the relevant ScrollTrigger measurements are refreshed after the layout settles. Avoid refreshes on every scroll frame. Inspect the existing app for route-transition, image-loading, and dynamic-content hooks before adding refresh logic.

## Troubleshooting

Check timestamp units, duplicate RAF loops, ticker callback identity, plugin registration, and teardown first. Confirm the scroller configuration matches the actual Lenis wrapper; default window scrolling is not interchangeable with a custom container. Keep GSAP's own animation cleanup separate from the Lenis/ticker bridge cleanup.

## Official reference

- https://github.com/darkroomengineering/lenis#setup
- https://github.com/darkroomengineering/lenis/blob/main/packages/react/README.md#gsap-integration
- https://github.com/darkroomengineering/lenis/blob/main/packages/vue/README.md#gsap-integration
