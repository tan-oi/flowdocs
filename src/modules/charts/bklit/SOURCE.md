# Bklit source and local changes

Source: https://github.com/bklit/bklit-ui. Main-branch components were retrieved on 2026-10-08 and 2026-10-09. Copyright (c) 2026 uixmat. See LICENSE for the MIT terms.

Imports use local paths. Flowdocs components live in the parent `charts` directory. The files below contain behavioral changes to the upstream components:

- `bar.tsx`: stable datum IDs, persistent Motion updates, update timing, reduced motion and horizontal stacking geometry. Labels can change without changing datum identity.
- `bar-chart.tsx`: horizontal skeleton orientation, stable scale contexts, value-domain overrides and optional loading content for category-based line/area charts, and `edgeToEdge`, which puts the first and last points on the plot edges for line and area.
- `loading-sweep.tsx`: exported shared mask, repeated native SVG sweeps, silhouette updates between cycles, a faint idle silhouette and an explicit animation switch. Optional cycle callbacks do not create a timer when absent.
- `pie-chart.tsx`: inner radii between 0 and 1 are interpreted as fractions of the responsive outer radius.

Pie chart, context, slice, use-enter-complete and use-mount-progress came from the official repository. Flowdocs owns the series selection, center text, category legends, tooltip content and circular skeleton. The circular skeleton reads Bklit's pie context for all dimensions.

Keep this source directory and LICENSE when copying the charts into another app. Review the changes above when replacing files with a newer upstream version.

Added on 2026-10-25 from Bklit main (unchanged except import paths): `pie-center.tsx`, `chart-stat-flow.tsx`, `chart-center-typography.ts` and `legend/` (without `legend-progress.tsx`). Flowdocs uses them for the donut's center total and slice list, and `tooltip/tooltip-content.tsx` for tooltip content.

Also on 2026-10-25: `utils.ts` re-exports `cn` from the `cn` package (Tailwind class merging, like upstream's clsx + tailwind-merge) instead of a plain join, so class props override defaults; `tooltip/tooltip-content.tsx` uses `text-xs` instead of `text-sm` for row labels and values.
