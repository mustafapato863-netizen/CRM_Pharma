# Enterprise Design System Improvement Plan

**Project:** CRM Sys / multi-industry operations SaaS  
**Status:** Revised v2 - foundation and first migration wave implemented  
**Scope:** Full frontend design system, application shell, reusable components, page templates, Arabic/English support, RTL/LTR correctness, accessibility, responsive behavior, and visual quality assurance  
**Implementation rule:** Implementation follows this plan in controlled waves. Business behavior, permissions, and data rules must remain unchanged while the visual system is migrated.

**Revision note:** This revision replaces the previous restrained-card direction with a modern gradient-led system: atmospheric canvas gradients, layered surfaces, asymmetrical hero workspaces, varied KPI emphasis, and editorial data areas. The implementation now follows this revised direction.

**Implementation update:** The token layer, MUI/chart adapter, global gradient canvas, application shell surfaces, sidebar/navbar geometry, assistant layering, shared page header, metric cards, data grid surface, content width, and dashboard reference composition are implemented. Existing high-impact workspaces now inherit the shared shell and surface contracts. Code-level verification is complete; restore, security, load, and visual sign-off evidence remain release activities.

## 1. Executive Direction

The product should move from a pharmacy-specific visual language to a credible, configurable B2B operations platform that can be sold to pharmacies, manufacturers, food companies, distributors, and small businesses.

The target visual direction is **Modern Operational Intelligence**: a distinctive, layered SaaS interface that combines operational clarity with an atmospheric gradient-led visual identity.

- Modern, premium, and recognizable rather than generic or decorative.
- Strong information hierarchy for daily operational work.
- Layered neutral surfaces over an atmospheric gradient mesh canvas.
- Asymmetrical hero workspaces and varied composition instead of a repetitive equal-card grid.
- Semantic status colors that communicate risk and state immediately.
- Compact but comfortable tables and forms.
- Consistent spacing, radii, icon alignment, focus states, and empty states.
- Arabic and English treated as first-class layouts, not translated copies of one layout.
- Light mode as the primary commercial presentation, with dark mode kept coherent and accessible.
- Small purposeful motion, never motion that delays or distracts from work.

The design should look like a serious enterprise SaaS product with a clear visual signature. Gradient mesh backgrounds, layered surfaces, controlled blur, and depth are part of the identity, but they must be implemented through approved tokens and components rather than copied as arbitrary effects across pages.

## 2. Current-State Findings

The audit of the current repository identified the following risks.

### 2.1 Token fragmentation

- The main MUI theme is centralized in "src/shared/theme/mui-theme.ts", but many pages still define local radii, shadows, gradients, colors, and spacing in "sx" objects.
- Several radius values are used across the product: 6, 10, 12, 16, fractional MUI values, 999, and ad hoc values inside features.
- Shadows and gradients are repeated in dashboard, assistant, navigation, ledger, returns, backup, and SaaS surfaces.
- Charts have a separate visual vocabulary in "src/shared/theme/chart-theme.ts".
- "src/theme/sapphire-clinical-colors.ts" is a useful starting point but currently mixes brand, semantic, surface, and gradient concerns.

### 2.2 Visual hierarchy and density

- Some screens use large decorative cards and empty areas where operational data should receive more space.
- The previous visual rhythm is too uniform: repeated white cards, repeated borders, and equal-weight sections make the product feel like a conventional internal tool rather than a modern SaaS product.
- Other screens are dense without a consistent density contract for tables, forms, filters, and toolbars.
- Primary actions, secondary actions, destructive actions, and low-priority links are not always visually distinct.
- Icons and labels need a single spacing and alignment rule, especially in Arabic.
- Sidebar width, collapsed mode, content gutters, drawers, and assistant layering need one shell contract.

### 2.3 Component inconsistency

- Shared components exist, but many business pages still build their own versions of page headers, cards, filters, forms, empty states, and data tables.
- Components do not consistently expose semantic variants or state contracts.
- Page-level styling can bypass the theme and makes future rebranding expensive.

### 2.4 Arabic and English risk

- "src/app/layout.tsx" correctly establishes "lang" and "dir", and the theme accepts "ltr"/"rtl", but RTL behavior is still partly solved locally by individual components.
- Some Arabic copy is embedded inside layout components instead of flowing through message keys.
- The repository contains mojibake-like Arabic strings in existing routes and components. This must be treated as a content integrity defect, not a styling issue.
- Directional spacing and positioning must use logical CSS properties. Physical left/right rules are a recurring source of regressions.
- Dates, numbers, currencies, table alignment, arrows, and navigation icons need explicit locale rules.

### 2.5 Quality and governance gaps

- There is no single token governance rule that prevents raw visual values from reappearing in page code.
- Visual regression coverage is not yet a defined release gate for all important routes, widths, themes, and locales.
- The application needs a component catalog and page-state catalog before large-scale migration.

## 3. Non-Negotiable Design Principles

1. **One source of truth:** Every shared visual decision is a token or a component variant.
2. **Semantic over cosmetic:** Use surface, text, border, status, and action roles instead of raw color names in feature code.
3. **Workflow first:** Inventory, invoices, manufacturing, purchasing, sales, payments, and reports must optimize for scanning and completion speed.
4. **Arabic parity:** Every new component is reviewed in both Arabic RTL and English LTR before it is considered complete.
5. **No silent mirroring:** Directional icons mirror only when their meaning is directional. Medical, object, status, and chart icons do not mirror automatically.
6. **Progressive migration:** Do not rewrite all pages at once. Migrate the shell and primitives first, then page families in controlled batches.
7. **Accessible by default:** Keyboard, focus, contrast, target size, reduced motion, and screen-reader semantics are component responsibilities.
8. **Commercial clarity:** The first impression must communicate reliability, control, and scale within a few seconds.
9. **Intentional visual energy:** Ambient gradients and layered composition may create personality, but data surfaces must remain calm and readable.
10. **No visual debt by default:** A new page cannot introduce a new radius, shadow, gradient, blur, font, or spacing value without a documented exception.
11. **Preserve business behavior:** Design migration must not change calculations, permissions, inventory rules, or accounting behavior.

## 4. Target Design-System Architecture

### 4.1 Token layers

Use a four-layer model:

1. **Primitive tokens:** raw palette values, base spacing units, type sizes, radii, elevations, breakpoints, motion durations.
2. **Semantic tokens:** "bg.canvas", "surface.raised", "text.primary", "border.subtle", "action.primary", "status.warning", and similar roles.
3. **Component tokens:** button height, table row height, input border, navigation item padding, card header spacing, and other component-specific decisions.
4. **Composition tokens:** gradient mesh recipes, hero surface recipes, blur levels, overlay opacity, decorative glow placement, and layered panel depth.

Feature pages should consume semantic, component, and composition tokens, never primitive hex values or hand-authored gradient strings.

### 4.2 Proposed file structure

Create one source of truth under "src/shared/theme/tokens/":

~~~text
src/shared/theme/
  tokens/
    colors.ts
    typography.ts
    spacing.ts
    radii.ts
    elevation.ts
    motion.ts
    z-index.ts
    breakpoints.ts
    gradients.ts
    surfaces.ts
    components.ts
    index.ts
  mui-theme.ts
  chart-theme.ts
~~~

"mui-theme.ts" becomes an adapter. It maps the token system into MUI palette, typography, shape, components, CSS variables, and direction configuration. Pages should not need to know how the adapter is implemented.

### 4.3 Naming rules

Use names based on role, not appearance:

~~~text
color.bg.canvas
color.bg.subtle
color.surface.default
color.surface.raised
color.surface.sunken
color.text.primary
color.text.secondary
color.text.muted
color.border.subtle
color.border.strong
color.action.primary.default
color.action.primary.hover
color.status.success.surface
color.status.success.content
color.status.success.border
~~~

Avoid names such as "blueCard", "lightBlue", "greenText", or "pharmacyPurple" in shared code.

## 5. Color System

### 5.1 Brand direction

Keep sapphire as the brand anchor and make gradients a deliberate part of the product identity. The product should combine an atmospheric multi-zone gradient mesh canvas with calm, readable operational surfaces. Sapphire should lead actions and navigation, while cyan, mint, amber, and coral create controlled depth and status distinction.

Recommended roles:

- **Brand primary:** deep sapphire for primary actions and active navigation.
- **Brand accent:** controlled cyan or teal for secondary emphasis and positive operational signals where appropriate.
- **Canvas:** an ivory or cool-neutral base with approved cobalt, cyan, mint, and amber ambient gradient zones.
- **Surface:** layered white or softly tinted panels in light mode, layered charcoal-blue panels in dark mode.
- **Ink:** dark navy for primary text, neutral slate for supporting text.
- **Borders:** low-contrast neutral borders with stronger borders only for focus, selection, and important grouping. Gradient edges must not replace borders where structure is important.

### 5.2 Semantic status colors

Define success, warning, danger, info, and neutral as complete triplets:

- Surface/background tint.
- Content/icon color.
- Border/outline color.

Status must never be communicated by color alone. Pair color with an icon, label, or value change. This is essential for stock risk, expiry, damaged inventory, payment state, order state, and manufacturing quality state.

### 5.3 Contrast and theme requirements

- Meet WCAG 2.2 AA for normal text, large text, controls, focus indicators, and status content.
- Primary text and essential data should target AAA where practical.
- Validate all light and dark combinations programmatically.
- Avoid low-contrast muted text inside cards and table rows.
- Keep semantic colors stable between Arabic and English.
- Use gradients behind surfaces or inside approved hero components, never as the only contrast boundary for text or controls.
- Validate text over every approved gradient stop and overlay combination.

### 5.4 Light mode cleanup

The light theme should be the default commercial showcase with a modern gradient-led composition:

- Use one base canvas plus 2-4 low-opacity ambient gradient zones per page template.
- Use white, translucent white, or lightly tinted surfaces for cards and panels depending on the approved surface recipe.
- Use borders and restrained elevation to define grouping while using depth to establish hierarchy.
- Allow one dominant hero gradient surface and smaller supporting gradient accents, not a separate gradient on every card.
- Use controlled blur only on hero, navigation, or contextual surfaces; dense tables remain crisp.
- Use layered composition and visual overlap to create a modern feel without hiding operational content.
- Keep focus rings and selected states visibly stronger than hover states.

### 5.5 Dark mode parity

Dark mode must use the same semantic roles, not a second unrelated palette:

- No pure black canvas.
- No bright white text on every surface.
- Preserve status meaning and contrast.
- Ensure data grids, menus, dialogs, assistant panels, charts, and empty states all use dark semantic surfaces.

### 5.6 Modern visual language

The new visual language is defined by a small number of reusable composition recipes:

- **Ambient Canvas:** neutral base with large, low-opacity radial gradient zones.
- **Hero Workspace:** one prominent gradient surface containing the page context, a key insight, and one primary action.
- **Layered Metric Rail:** KPI tiles with deliberate size and emphasis differences instead of identical cards.
- **Editorial Data Workspace:** wide tables and charts grouped in calm surfaces with strong headings and controlled whitespace.
- **Context Panel:** a smaller activity, health, or assistant panel that creates a third visual layer without covering core data.

These recipes must be implemented as reusable components and tokens. A page may use a recipe or a documented variant, but it must not invent its own visual composition from arbitrary gradients and shadows.

## 6. Typography System

### 6.1 Font strategy

Choose one paired family with strong Arabic and Latin metrics. The preferred evaluation path is:

- "IBM Plex Sans Arabic" for Arabic and "IBM Plex Sans" for Latin, or
- "Noto Sans Arabic" with a metrically compatible Latin companion if licensing or rendering requires it.

The final choice must be validated on Windows Chrome, Edge, and mobile browsers using real Arabic/Latin mixed content.

Do not mix the existing font stack differently in isolated pages.

### 6.2 Type scale

Define a compact enterprise scale:

- Display: marketing or onboarding only.
- Page title: one clear title per page.
- Section title: clear grouping inside a workspace.
- Body: readable operational copy.
- Label: form and table headers.
- Caption: metadata only, never essential instructions.
- Numeric display: tabular numerals for totals, quantities, prices, and counts.

Each level must define font size, weight, line height, letter spacing where appropriate, and Arabic-specific line-height adjustments.

### 6.3 Writing rules

- Use sentence case in English and natural sentence case in Arabic.
- Avoid all-caps table headers where mixed-language content becomes hard to scan.
- Keep labels short and helper text actionable.
- Never embed product-specific terminology in generic components.
- Use message keys for every visible string.

## 7. Spacing, Shape, Elevation, and Motion

### 7.1 Spacing

Use an 8px base grid with intentional 4px subdivisions for compact controls. Define approved tokens for:

- Page gutters.
- Section gaps.
- Card padding.
- Form field gaps.
- Toolbar gaps.
- Icon-to-label gaps.
- Table cell padding.
- Mobile touch spacing.

The same semantic spacing must apply in both directions. Use "gap", "paddingInline", "marginInline", "insetInline", and logical block properties.

### 7.2 Shape

Reduce the number of radii to a small, deliberate scale:

- "none": structural edges and full-width shell regions.
- "sm": compact controls, tags, and table states.
- "md": inputs, buttons, and standard cards.
- "lg": larger workspaces and dialogs.
- "pill": status chips and compact filters only.

Avoid rounded corners on every nested element. A page should have a clear outer grouping and restrained inner grouping.

### 7.3 Elevation

Define a limited elevation scale:

- Level 0: flat surface with border.
- Level 1: raised card.
- Level 2: sticky navigation or toolbar.
- Level 3: popover, menu, drawer, or dialog.
- Level 4: critical overlay or assistant panel.

Shadows should support hierarchy, not create a floating effect around every card.

### 7.4 Motion

- Use short transitions for hover, focus, selection, and expansion.
- Use page-level reveal only when it improves orientation.
- Do not animate data values in a way that delays decisions.
- Respect "prefers-reduced-motion".
- Keep motion directionally correct in RTL where motion has spatial meaning.

## 8. Layout and Application Shell

### 8.1 Shell contract

Standardize the shell around these regions:

- Global navigation sidebar.
- Top utility bar.
- Main content canvas.
- Optional contextual assistant or detail panel.
- Mobile navigation drawer.

The shell must own sidebar width, collapsed behavior, z-index, content margins, assistant placement, scroll ownership, and responsive transitions. Individual pages must not compensate for shell geometry with arbitrary margins.

### 8.2 Desktop geometry

Define and document:

- Expanded sidebar width.
- Collapsed icon-only width.
- Top bar height.
- Maximum content width for dashboards and forms.
- Full-width behavior for operational tables.
- Page gutter values at each breakpoint.

The main content should use available width intelligently. Do not preserve large empty strips when the sidebar is collapsed or when a page has a table that can use the space.

### 8.3 Responsive behavior

- Desktop: persistent sidebar, content workspace, optional side panels.
- Tablet: collapsible sidebar and responsive two-column workspaces.
- Mobile: drawer navigation, single-column forms, prioritized table cards, bottom-safe action areas.
- No horizontal page overflow except inside explicitly scrollable data regions.
- Keep primary actions reachable without forcing users to scroll past a large decorative header.

### 8.4 RTL/LTR shell behavior

- Sidebar placement is determined by direction, not by duplicated layouts.
- Use logical properties for shell offsets and panel placement.
- Search, profile, language, and theme controls must preserve a stable semantic order while adapting alignment.
- Assistant and floating actions must stay above the shell with a documented z-index and safe inline offset.
- Navigation arrows and breadcrumbs must follow reading direction without reversing unrelated icons.

### 8.5 Modern composition standards

- Use the Ambient Canvas recipe at the shell or page-template level, never as a local page background hack.
- Use a single dominant Hero Workspace on overview pages and complex operational entry points.
- Use asymmetric composition intentionally: one primary information surface, one supporting data surface, and one contextual surface.
- Allow KPI tiles to vary in width or emphasis when the data hierarchy requires it, while keeping their internal alignment consistent.
- Keep tables and forms on readable surfaces with stable contrast. Gradient backgrounds must not sit directly behind dense rows or input controls unless an approved surface token provides sufficient opacity.
- Use overlap only where the stacking order and responsive collapse behavior are documented.
- Define z-index and pointer-event behavior for gradient decorations so they never block controls, menus, assistant actions, or focus rings.

## 9. Component Inventory and Contracts

### 9.1 Foundations

Build and document these first:

- "Button" and "IconButton" with primary, secondary, tertiary, danger, quiet, and loading states.
- "TextField", "Select", "Autocomplete", "DateField", "NumberField", and barcode/search fields.
- "Checkbox", "Radio", "Switch", and segmented controls.
- "Link", "Tooltip", "Badge", "Chip", and status indicators.
- "Avatar", "Icon", "Divider", "Progress", and skeleton loaders.

Every foundation component must define:

- Supported variants.
- Size options.
- Disabled and loading behavior.
- Focus and keyboard behavior.
- Error and helper text behavior.
- RTL/LTR expectations.
- Minimum touch target.
- Message and accessible-name requirements.

### 9.2 Navigation and shell components

- "AppShell".
- "Sidebar" and "SidebarItem".
- "Topbar".
- "Breadcrumbs".
- "CommandSearch".
- "UserMenu".
- "LanguageSwitcher".
- "ThemeSwitcher".
- "MobileNavDrawer".
- "FloatingAssistant".

The sidebar should support expanded and collapsed modes without losing accessible labels. Icon-only mode requires tooltips, active-state clarity, and keyboard support.

### 9.3 Page and workspace patterns

- "PageHeader" with eyebrow, title, description, breadcrumbs, and actions.
- "PageToolbar" with filters, search, export, and bulk actions.
- "FilterBar" with clear-all, saved views, and responsive wrapping.
- "MetricCard" with label, value, trend, context, and status.
- "WorkspaceCard" for grouped operational content.
- "DetailPanel" for contextual inspection.
- "QuickActions" with priority order.
- "EmptyState", "LoadingState", "ErrorState", and "PermissionState".
- "ConfirmDialog", "FormDialog", "Drawer", and "SideSheet".
- "Toast" and inline alert patterns.
- "StepProgress" for setup, receiving, production, and reconciliation flows.
- "AmbientPageCanvas" for approved background gradient mesh recipes.
- "HeroInsightPanel" for a contextual insight, trend, and primary action.
- "LayeredMetricRail" for intentionally varied KPI emphasis.
- "GradientSurface" for approved tinted or translucent surfaces with accessible content contrast.
- "EditorialWorkspace" for wide operational tables and charts with strong hierarchy.
- "ContextPanel" for activity, health, assistant, or workflow guidance.

### 9.4 Data display

- "DataTable" with density modes, sticky header, column priority, row selection, sorting, filtering, pagination, empty state, loading state, and error state.
- "StatusCell" for semantic operational status.
- "QuantityCell" with unit and direction.
- "MoneyCell" with locale-aware formatting.
- "DateCell" with locale-aware date/time.
- "RowActions" that collapse into a menu on small screens.
- "ResponsiveTableView" that switches to cards or prioritized rows when required.

### 9.5 Domain patterns

Create domain components only after the primitives and patterns are stable:

- Product/catalog cards and forms.
- Batch and expiry indicators.
- Stock movement rows.
- Purchase and sales invoice line editors.
- Party/customer/supplier summaries.
- Payment and reconciliation status.
- Manufacturing order and quality state.
- Subscription and tenant usage panels.
- Assistant feedback and knowledge article cards.

Domain components must expose business states, not styling hacks.

## 10. Forms and Data Tables

### 10.1 Form standards

- Every field has a visible label or an explicit accessible label.
- Required state is consistent and localized.
- Helper text explains the action or expected format.
- Errors appear next to the field and in a summary for long forms.
- Validation does not rely only on color.
- Numeric, date, currency, barcode, and quantity inputs have explicit formats.
- Save, cancel, destructive, and review actions have consistent placement in both directions.
- Long forms use sections and progressive disclosure instead of oversized cards.
- Keyboard order follows the visual and business order.

### 10.2 Table standards

- Provide "comfortable", "compact", and "dense" modes only where justified.
- Keep table headers readable in Arabic and English.
- Use sticky headers only inside the table scroll container.
- Keep row actions discoverable and not dependent on hover only.
- Prioritize product, reference, status, quantity, date, and amount columns by workflow.
- Use tabular numerals for quantities and money.
- Ensure selected, hover, warning, danger, and disabled rows have distinct states.
- On mobile, convert low-priority columns into expandable details or cards.

## 11. Arabic, English, RTL, and Localization Strategy

### 11.1 Message architecture

Move all user-visible copy to namespaced message dictionaries. Suggested namespaces:

~~~text
common.*
navigation.*
auth.*
dashboard.*
catalog.*
inventory.*
orders.*
sales.*
purchases.*
payments.*
manufacturing.*
reports.*
settings.*
assistant.*
validation.*
errors.*
~~~

Do not add page-specific Arabic text directly to layout or feature components. Add a key in both locales in the same change.

### 11.2 Encoding and copy integrity

Run a one-time content audit that detects mojibake patterns such as "Ø", "Ù", and replacement characters. Correct the source content and add a CI check so corrupted text cannot be committed again.

### 11.3 Direction rules

- Use "dir" from the locale provider and theme direction as the only direction sources.
- Use logical CSS properties everywhere.
- Avoid "left", "right", "marginLeft", "marginRight", "paddingLeft", "paddingRight", "left", and "right" in shared layout code unless the rule is intentionally physical and documented.
- Use flex direction and icon mirroring only when the semantic meaning requires it.
- Keep form control affordances on the correct inline edge for the current direction.
- Verify drawer placement, toast placement, assistant position, date picker popovers, menus, and data grid scroll behavior in both directions.

### 11.4 Locale formatting

Centralize helpers for:

- "Intl.NumberFormat".
- "Intl.DateTimeFormat".
- Currency formatting.
- Percentage formatting.
- Quantity and unit formatting.
- Relative time.

Arabic and English output must be intentional. Do not rely on browser defaults for mixed Arabic/Latin invoice references, SKU codes, dates, or amounts.

### 11.5 Bilingual QA matrix

Every release candidate should be checked for:

- English LTR light.
- English LTR dark.
- Arabic RTL light.
- Arabic RTL dark.
- Desktop, tablet, and mobile widths.
- Long labels and mixed Arabic/Latin values.
- Empty, loading, error, permission, and success states.

## 12. Accessibility Requirements

Target WCAG 2.2 AA:

- Keyboard access for every interactive workflow.
- Visible focus indicators with sufficient contrast.
- Correct semantic headings and landmarks.
- Accessible names for icon-only buttons.
- Dialog focus trapping and restoration.
- Toast and async status announcements where appropriate.
- Minimum 44px touch target for primary touch controls.
- No color-only status communication.
- Reduced motion support.
- Screen-reader-friendly tables, forms, drawers, menus, and charts.
- Contrast checks for light and dark themes.

Accessibility is part of the component contract and must not be deferred until the end of page migration.

## 13. Page Migration Strategy

Do not migrate by random file order. Migrate by user impact and shared dependency.

### Wave 0: Baseline and guardrails

- Freeze new ad hoc visual patterns.
- Capture screenshots of representative pages in Arabic and English.
- Inventory all raw colors, radii, shadows, gradients, fonts, and physical direction rules.
- Define the token and component naming standard.
- Establish visual QA routes, widths, themes, and locales.

### Wave 1: Foundations

- Implement primitive, semantic, component, and composition tokens.
- Refactor MUI theme and chart theme to consume tokens.
- Standardize fonts, type scale, spacing, shape, elevation, motion, and z-index.
- Add gradient mesh recipes, layered surface recipes, blur limits, and overlay opacity tokens.
- Add light/dark semantic CSS variables.
- Add translation integrity and raw-style lint checks.

### Wave 2: Shell and navigation

- Refactor application shell, sidebar, topbar, assistant layering, breadcrumbs, and mobile drawer.
- Finish collapsed sidebar behavior and icon-only accessibility.
- Remove page-specific shell margin compensations.
- Validate all shell states in RTL and LTR.

### Wave 3: Shared primitives and states

- Standardize buttons, inputs, selects, date fields, chips, status, tooltips, dialogs, drawers, toasts, skeletons, and empty/error states.
- Add a component catalog route for internal review if Storybook is not yet justified.
- Document component variants and do-not-use examples.

### Wave 4: Workspaces, forms, and tables

- Migrate page headers, toolbars, filters, metric cards, data tables, row actions, and detail panels.
- Establish form and table density modes.
- Add responsive table behavior and mobile action patterns.

### Wave 5: Page families

Migrate in this order:

1. Login, onboarding, and first-run setup.
2. Dashboard and operational overview.
3. Products, catalog, stock, batches, expiry, and inventory movements.
4. Purchase invoices, sales invoices, orders, returns, and payments.
5. Parties, ledger, and reports.
6. Manufacturing and quality workflows.
7. Settings, users, backups, subscription, and platform administration.
8. Assistant, AI insights, and help surfaces.

Each page family receives a visual pass, a copy/locale pass, a responsive pass, an accessibility pass, and a regression test update.

### Wave 6: Arabic and English parity

- Remove hardcoded visible copy.
- Correct mojibake.
- Validate long Arabic labels and mixed content.
- Replace physical layout properties with logical ones.
- Verify directional icons, tables, forms, popovers, drawers, and assistant placement.

### Wave 7: Performance and accessibility hardening

- Reduce unnecessary visual effects and rerenders.
- Verify font loading and layout stability.
- Audit keyboard and screen reader behavior.
- Check bundle impact of any new UI dependency.
- Verify charts and tables remain usable on lower-end devices.

### Wave 8: Commercial visual QA and release

- Review product on a clean tenant with realistic data.
- Compare all target routes against approved references.
- Run automated and manual QA gates.
- Publish a short design-system changelog for the release.

## 14. Page-Level Definition of Done

A page is complete only when all statements below are true:

- Uses approved tokens and shared components.
- Has one clear page title and primary action.
- Has consistent loading, empty, error, permission, and success states.
- Does not introduce raw color, radius, shadow, gradient, blur, or spacing values without an exception.
- Uses an approved page composition recipe: Ambient Canvas, Hero Workspace, Layered Metric Rail, Editorial Data Workspace, or Context Panel.
- Keeps gradients and translucent layers behind readable content with verified contrast.
- Works in English LTR and Arabic RTL.
- Has no mojibake or missing translation keys.
- Uses locale-aware dates, numbers, quantities, and currency.
- Works at desktop, tablet, and mobile widths.
- Has correct keyboard navigation and focus behavior.
- Has no horizontal page overflow.
- Has screenshot coverage for critical states.
- Preserves business behavior and permission rules.

## 15. QA and Release Gates

### Automated gates

- Typecheck passes.
- Lint passes.
- Unit and integration tests pass.
- Translation key parity check passes.
- Mojibake scan passes.
- Raw visual value scan passes for protected directories.
- RTL/LTR smoke checks pass.
- Visual screenshot comparisons pass for agreed routes.
- Production build passes.

### Manual gates

- Product owner approves light-mode visual hierarchy.
- Arabic reviewer approves RTL layout and terminology.
- English reviewer approves copy clarity.
- Accessibility review passes for navigation, forms, tables, dialogs, and assistant.
- Representative workflows are tested with realistic long names, large quantities, long references, and empty data.

### Suggested success metrics

- Zero known AA contrast failures on supported themes.
- Zero corrupted Arabic strings in shipped routes.
- 100% message-key parity between English and Arabic for migrated pages.
- 100% of migrated pages use approved page templates.
- No new raw hex, ad hoc gradient strings, or unapproved blur values in page code.
- At least one approved modern composition pattern is visible on each migrated overview or workspace page without reducing data clarity.
- Lighthouse accessibility target of 90+ on representative routes, with exceptions documented.
- No critical RTL or mobile layout regressions in release smoke tests.
- Reduced visual duplication in page-level "sx" styles.

## 16. Governance and Team Workflow

### Pull request rules

- New tokens require a reason and usage example.
- New components require a variant contract and both locale screenshots.
- New page patterns must reuse an existing pattern or document why a new one is required.
- No direct primitive color or physical direction property in protected feature directories.
- Every UI change includes states: default, hover, focus, disabled, loading, empty, error, and responsive where relevant.

### Deprecation strategy

- Mark old components and style helpers as deprecated before removal.
- Migrate one page family at a time.
- Keep a compatibility layer in the MUI theme during transition.
- Do not mix old and new visual rules inside the same component tree unless the boundary is explicit.

### Documentation artifacts

Maintain:

- Token reference.
- Component catalog.
- Page-template catalog.
- RTL/LTR rules.
- Accessibility checklist.
- Visual exceptions log.
- Design-system changelog.
- Route migration matrix.

## 17. Proposed Repository Deliverables

~~~text
docs/
  design-system-improvement-plan.md
  design-system-token-reference.md
  design-system-component-catalog.md
  design-system-page-migration-matrix.md
  design-system-rtl-ltr-guide.md
  design-system-accessibility-checklist.md

src/shared/theme/
  tokens/
    colors.ts
    typography.ts
    spacing.ts
    radii.ts
    elevation.ts
    motion.ts
    z-index.ts
    breakpoints.ts
    gradients.ts
    surfaces.ts
    components.ts
    index.ts

src/shared/ui/
  primitives/
  patterns/
  data-display/
  states/
~~~

The exact folder split can be adjusted to match the existing project structure, but the ownership boundaries must remain clear.

## 18. Risks and Trade-offs

### Risk: a full rewrite delays product work

**Decision:** Use progressive migration. The shell and shared primitives are the first investment because every later page benefits from them.

### Risk: adding another UI library increases complexity

**Decision:** Keep MUI as the base unless a measured blocker appears. Improve the theme adapter and shared components before considering replacement. The modern visual direction is achieved through tokens and composition components, not by adding a second UI library.

### Risk: aggressive visual change breaks user familiarity

**Decision:** Preserve information architecture and business workflows. Change hierarchy, consistency, density, and polish before changing navigation meaning. The new visual composition may be more expressive, but it must remain predictable for daily operations.

### Risk: Arabic fixes regress English

**Decision:** Every visual test matrix includes both directions and both themes. Locale and direction are test dimensions, not manual afterthoughts.

### Risk: token migration becomes a cosmetic exercise

**Decision:** Tie every migrated page to usability outcomes: faster scanning, fewer errors, clearer status, smaller wasted space, better mobile behavior, and reliable keyboard access.

## 19. First Implementation Sequence After Approval

The first implementation should be deliberately small and foundational:

1. Create the design-system audit baseline and migration matrix.
2. Add the token layers without changing business behavior.
3. Refactor the MUI and chart themes to consume the tokens.
4. Refactor the shell and navigation with RTL/LTR tests.
5. Build the component catalog and visual state fixtures.
6. Migrate one representative page: dashboard or inventory movements.
7. Review the result in English LTR, Arabic RTL, light, dark, desktop, tablet, and mobile.
8. Adjust tokens and contracts before migrating the remaining page families.

This sequence prevents us from polishing isolated pages and then repeating the work when the foundation changes.

## 20. Approval Checkpoint

This document is the design-system baseline. No broad UI implementation should begin until the following decisions are approved:

- Operational Precision as the information hierarchy and workflow model.
- Modern Operational Intelligence with a gradient mesh and layered workspace visual signature.
- Token-driven MUI architecture instead of page-level styling.
- Progressive migration order.
- Arabic/English parity and RTL/LTR QA as release gates.
- Light mode built around approved gradient mesh recipes, layered surfaces, restrained blur, and accessible contrast.
- MUI retained as the current base unless future evidence proves it is a blocker.

The first implementation sequence has been executed through the foundation, shell, shared workspace, and representative page migration waves. Further page-specific refinement should continue incrementally without bypassing the token and RTL/LTR gates above.
