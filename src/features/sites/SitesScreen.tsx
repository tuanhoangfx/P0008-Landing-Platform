import { useCallback, useMemo } from "react";
import { Globe } from "lucide-react";
import {
  DIRECTORY_CELL_TRUNCATE,
  DirectoryTableBodyCell,
  HubBulkActionButton,
  HubCopyBadge,
  HubDirectoryCardHeader,
  HubDirectoryEmptyCell,
  HubDirectoryInteractiveCard,
  HubDirectorySearchHighlightText,
  HubUsersStatusLabel,
  applyStandardDirectoryColumnHints,
  createDirectoryColumnMetaHelpers,
  type DirectoryDefaultSortRow,
  type FilterDef,
  type FilterValues,
  type HubDirectoryColumnDef,
  type KpiTileData,
} from "@tool-workspace/hub-ui";
import { LdpDirectoryScreen } from "../../components/LdpDirectoryScreen";
import { LdpChip, LdpRail, LdpRailFacts, LdpRailSection } from "../../components/LdpRail";
import type { Catalog, CatalogSite } from "../../lib/catalog";
import { createLdpTablePrefs } from "../../lib/ldp-table-prefs";

const { col, toHubDirectoryColumnMeta } = createDirectoryColumnMetaHelpers();

const SITE_COLUMN_META = applyStandardDirectoryColumnHints(
  {
    name: col("Name", "hub-users-col--ldp-site-name", "name", "col.directory.name", "8.5rem", { headerEmoji: "🏷️" }),
    product: col("Product", "hub-users-col--ldp-site-product", "code", "col.directory.code", "7.5rem", { headerEmoji: "📦", enableFit: false }),
    url: col("URL", "hub-users-col--ldp-site-url", "path", "col.directory.url", "11rem", { headerEmoji: "🔗" }),
    template: col("Template", "hub-users-col--ldp-site-template", "kind", "col.directory.type", "9.5rem", { headerEmoji: "🧱", enableFit: false }),
    langs: col("Langs", "hub-users-col--ldp-site-langs", "scope", "col.directory.region", "8.5rem", { headerEmoji: "🌐", enableFit: false }),
    video: col("Video", "hub-users-col--ldp-site-video", "status", "col.directory.status", "8.5rem", { headerEmoji: "🎬", enableFit: false }),
    steps: col("Steps", "hub-users-col--ldp-site-steps", "lines", "col.directory.number", "6.5rem", { headerEmoji: "👣", enableFit: false }),
    registryKey: col("Registry", "hub-users-col--ldp-site-registry", "code", "col.directory.code", "9.5rem", { headerEmoji: "🗝️", enableFit: false }),
  },
  {
    name: "site.config.json name.",
    product: "Product code the site introduces (site.config.json product).",
    url: "Public URL — origin + base. The domain root stays the product's own app.",
    template: "templates/<id> the site renders with.",
    langs: "Languages built for the site; the first one lives at the base path.",
    video: "public/video/tutorial.mp4 + bilingual WebVTT subtitle coverage.",
    steps: "content/steps.json — guided-tour steps.",
    registryKey: "Lenovo hosting key in Tool/scripts/lib/lenovo-spa-products.mjs (Deploy <key>).",
  },
);
const SITE_HUB_COLUMN_META = toHubDirectoryColumnMeta(SITE_COLUMN_META);
type SiteColumnKey = keyof typeof SITE_COLUMN_META;

const SITE_TABLE_PREFS = createLdpTablePrefs<SiteColumnKey>("sites", [
  { key: "name", label: "Name", emoji: "🏷️", required: true },
  { key: "product", label: "Product", emoji: "📦" },
  { key: "url", label: "URL", emoji: "🔗" },
  { key: "template", label: "Template", emoji: "🧱" },
  { key: "langs", label: "Langs", emoji: "🌐" },
  { key: "video", label: "Video", emoji: "🎬" },
  { key: "steps", label: "Steps", emoji: "👣" },
  { key: "registryKey", label: "Registry", emoji: "🗝️" },
]);
const SORT_ROWS: DirectoryDefaultSortRow[] = [{ id: "name", label: "Name", directionHint: "A → Z" }];

const KPI_ITEMS = [
  { key: "sites", label: "Sites" },
  { key: "products", label: "Products" },
  { key: "videos", label: "Video guides" },
  { key: "languages", label: "Languages" },
  { key: "steps", label: "Guide steps" },
];
const DEFAULT_KPI_KEYS = new Set(KPI_ITEMS.map((k) => k.key));

const openSite = (row: CatalogSite) => window.open(row.url, "_blank", "noopener");

function siteVideoState(row: CatalogSite): "ready" | "partial" | "missing" {
  if (!row.hasTutorialVideo) return "missing";
  const vtts = row.langsVtt ?? [];
  return row.langs.every((l) => vtts.includes(l)) ? "ready" : "partial";
}

function formatDuration(sec?: number | null): string {
  if (!sec || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

function sortValue(row: CatalogSite, key: SiteColumnKey): string | number {
  if (key === "langs") return row.langs.join(",");
  if (key === "video") {
    const st = siteVideoState(row);
    return st === "ready" ? 2 : st === "partial" ? 1 : 0;
  }
  if (key === "steps") return row.steps;
  return String(row[key] ?? "");
}

function renderSiteCell(col: HubDirectoryColumnDef<SiteColumnKey>, row: CatalogSite, terms: readonly string[]) {
  const { key, colClass } = col;
  const text = (value: string, cls: string) =>
    value ? (
      <span className={`${DIRECTORY_CELL_TRUNCATE} ${cls}`}>
        {terms.length ? <HubDirectorySearchHighlightText text={value} terms={[...terms]} /> : value}
      </span>
    ) : (
      <HubDirectoryEmptyCell className={`${DIRECTORY_CELL_TRUNCATE} ${cls}`} />
    );
  switch (key) {
    case "name":
      return <DirectoryTableBodyCell key={key} colClass={colClass}>{text(row.name, "hub-users-name-title")}</DirectoryTableBodyCell>;
    case "product":
      return <DirectoryTableBodyCell key={key} colClass={colClass}>{text(row.product ?? "", "hub-users-directory-body-text font-mono")}</DirectoryTableBodyCell>;
    case "url":
      return <DirectoryTableBodyCell key={key} colClass={colClass}>{text(row.domain, "hub-users-directory-body-text")}</DirectoryTableBodyCell>;
    case "template":
      return <DirectoryTableBodyCell key={key} colClass={colClass}>{text(row.template, "hub-users-directory-body-text")}</DirectoryTableBodyCell>;
    case "langs":
      return (
        <DirectoryTableBodyCell key={key} colClass={colClass}>
          <span className={`${DIRECTORY_CELL_TRUNCATE} hub-users-directory-body-text`}>{row.langs.map((l) => l.toUpperCase()).join(" / ")}</span>
        </DirectoryTableBodyCell>
      );
    case "video": {
      const vState = siteVideoState(row);
      const vtts = (row.langsVtt ?? []).map((l) => l.toUpperCase()).join("/") || "none";
      const dur = formatDuration(row.videoDurationSec);
      const videoTitle = dur ? `tutorial.mp4 (${dur}) · VTT: ${vtts}` : `tutorial.mp4 · VTT: ${vtts}`;
      return (
        <DirectoryTableBodyCell key={key} colClass={colClass}>
          {vState === "ready" ? (
            <HubUsersStatusLabel label="Ready" tone="online" live capitalize={false} title={videoTitle} />
          ) : vState === "partial" ? (
            <HubUsersStatusLabel label="Partial VTT" tone="idle" capitalize={false} title={videoTitle} />
          ) : (
            <HubUsersStatusLabel label="No Video" tone="offline" capitalize={false} title="No public/video/tutorial.mp4 recorded yet" />
          )}
        </DirectoryTableBodyCell>
      );
    }
    case "steps":
      return (
        <DirectoryTableBodyCell key={key} colClass={colClass}>
          <span className={`${DIRECTORY_CELL_TRUNCATE} hub-users-cell-num`}>{row.steps}</span>
        </DirectoryTableBodyCell>
      );
    case "registryKey":
      return (
        <DirectoryTableBodyCell key={key} colClass={colClass}>
          {row.registryKey ? <HubCopyBadge value={row.registryKey} display="chip" /> : <HubDirectoryEmptyCell />}
        </DirectoryTableBodyCell>
      );
    default:
      return null;
  }
}

/** Sites — every sites/<id> on the platform, with open-site action and og image in the rail. */
export function SitesScreen({ catalog, tabActive }: { catalog: Catalog; tabActive: boolean }) {
  const rows = catalog.sites;

  const filters = useMemo<FilterDef[]>(() => {
    const templates = [...new Set(rows.map((s) => s.template))];
    const langs = [...new Set(rows.flatMap((s) => s.langs))];
    return [
      { key: "template", label: "Template", triggerEmoji: "🧱", options: templates.map((t) => ({ value: t, label: t, emoji: "🧱" })) },
      { key: "lang", label: "Language", triggerEmoji: "🌐", options: langs.map((l) => ({ value: l, label: l.toUpperCase(), emoji: "🌐" })) },
      {
        key: "video",
        label: "Video",
        triggerEmoji: "🎬",
        options: [
          { value: "ready", label: "Ready (Full VTT)", emoji: "🎬" },
          { value: "partial", label: "Partial VTT", emoji: "📝" },
          { value: "missing", label: "No Video", emoji: "⏳" },
        ],
      },
    ];
  }, [rows]);

  const matches = useCallback((row: CatalogSite, values: FilterValues) => {
    const template = values.template ?? [];
    const lang = values.lang ?? [];
    const video = values.video ?? [];
    if (template.length && !template.includes(row.template)) return false;
    if (lang.length && !row.langs.some((l) => lang.includes(l))) return false;
    if (video.length && !video.includes(siteVideoState(row))) return false;
    return true;
  }, []);

  const kpis = useCallback(
    (_all: readonly CatalogSite[], shown: readonly CatalogSite[]): KpiTileData[] => [
      { prefKey: "sites", label: "Sites", value: shown.length, emojiGlyph: "🌐", tone: "amber" },
      { prefKey: "products", label: "Products", value: new Set(shown.map((s) => s.product).filter(Boolean)).size, emojiGlyph: "📦", tone: "indigo" },
      { prefKey: "videos", label: "Video guides", value: shown.filter((s) => s.hasTutorialVideo).length, emojiGlyph: "🎬", tone: "rose" },
      { prefKey: "languages", label: "Languages", value: new Set(shown.flatMap((s) => s.langs)).size, emojiGlyph: "🗣️", tone: "sky" },
      { prefKey: "steps", label: "Guide steps", value: shown.reduce((n, s) => n + s.steps, 0), emojiGlyph: "👣", tone: "emerald" },
    ],
    [],
  );

  return (
    <LdpDirectoryScreen<CatalogSite, SiteColumnKey>
      screen="sites"
      tabActive={tabActive}
      title="Site"
      titleIcon={Globe}
      titleEmojiGlyph="🌐"
      titleIconClass="text-amber-300"
      noun="sites"
      countIcon={Globe}
      searchPlaceholder="Search sites, products, domains…"
      rows={rows}
      getId={(row) => row.id}
      haystack={(row) => [row.id, row.name, row.product ?? "", row.domain, row.template, row.registryKey ?? "", row.lead].join(" ")}
      columnMeta={SITE_HUB_COLUMN_META}
      tablePrefs={SITE_TABLE_PREFS}
      renderCell={renderSiteCell}
      sortValue={sortValue}
      defaultSort={{ key: "name", dir: "asc" }}
      sortRows={SORT_ROWS}
      filters={filters}
      matches={matches}
      kpis={kpis}
      kpiItems={KPI_ITEMS}
      defaultKpiKeys={DEFAULT_KPI_KEYS}
      emptyMessage="No sites match the current search and filters."
      moreActions={(selected, active) => {
        const target = selected[0] ?? active;
        return [
          {
            key: "open-site",
            label: "Open site",
            emoji: "↗️",
            disabled: !target,
            title: target ? `Open ${target.url}` : "Select a site",
            onClick: () => target && openSite(target),
          },
        ];
      }}
      renderCard={(row, ctx) => (
        <HubDirectoryInteractiveCard
          key={row.id}
          ariaLabel={row.name}
          onActivate={ctx.onActivate}
          selected={ctx.selected || ctx.active}
          variant="grid"
          className="ldp-site-card p-3"
        >
          <img className="ldp-site-card__og" src={row.ogImage} alt="" loading="lazy" width={1200} height={630} />
          <HubDirectoryCardHeader
            title={row.name}
            subtitle={[row.product, row.domain].filter(Boolean).join(" · ")}
          />
        </HubDirectoryInteractiveCard>
      )}
      renderRail={(row) => <SiteRail row={row} />}
    />
  );
}

function SiteRail({ row }: { row: CatalogSite | null }) {
  if (!row) return <LdpRail title="Site" emptyMessage="No site selected." />;
  return (
    <LdpRail
      title={
        <>
          <span aria-hidden>🌐</span> {row.name}
        </>
      }
      subtitle={row.domain}
      actions={
        <HubBulkActionButton
          icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>↗️</span>}
          label="Open site"
          title={`Open ${row.url}`}
          hint={{
            title: "Open Site",
            titleGlyph: { emoji: "↗️" },
            description: "Open the published landing page URL in a new browser tab.",
            optionsLabel: "Site",
            lines: [
              { label: "Domain", detail: row.domain },
              { label: "URL", detail: row.url },
            ],
          }}
          tone="amber"
          variant="ghost"
          onClick={() => openSite(row)}
        />
      }
    >
      <div className="ldp-rail__scroll hub-split-scroll">
        <a className="ldp-og" href={row.url} target="_blank" rel="noreferrer" aria-label={`Open ${row.name}`}>
          <img
            key={row.ogImage}
            src={row.ogImage}
            alt=""
            width={1200}
            height={630}
            onError={(e) => {
              e.currentTarget.parentElement?.setAttribute("data-missing", "og.png not deployed yet");
              e.currentTarget.style.visibility = "hidden";
            }}
          />
        </a>
        <LdpRailSection title="📝 Lead">
          <p className="ldp-rail__text">{row.lead || null}</p>
        </LdpRailSection>
        <LdpRailSection title="📌 Facts">
          <LdpRailFacts
            rows={[
              ["Product", row.product],
              ["Template", row.template],
              ["Registry key", row.registryKey ? <code key="r">{row.registryKey}</code> : null],
              ["Content", `${row.chapters} chapters · ${row.steps} steps · ${row.features} features · ${row.faq} FAQ`],
              ["Dev port", row.devPort ? <code key="d">{`:${row.devPort}`}</code> : null],
              ["Releases", row.releasesRepo],
              ["Config", <code key="c">{row.configPath}</code>],
            ]}
          />
        </LdpRailSection>
        <LdpRailSection title="🎬 Video Tutorial">
          <LdpRailFacts
            rows={[
              [
                "Status",
                row.hasTutorialVideo
                  ? siteVideoState(row) === "ready"
                    ? "Ready (Bilingual VTT)"
                    : "Partial Subtitles"
                  : "Not recorded yet",
              ],
              ["Duration", formatDuration(row.videoDurationSec)],
              [
                "Subtitles",
                row.langsVtt && row.langsVtt.length
                  ? row.langsVtt.map((l) => l.toUpperCase()).join(" / ")
                  : null,
              ],
              [
                "Chapters & Poster",
                row.hasTutorialVideo
                  ? `${row.chapterVideos ?? 0}/${row.chapters} clips · ${row.hasChaptersVtt ? "chapters.vtt" : "no chapters"} · ${row.hasVideoPoster ? "poster.jpg" : "no poster"}`
                  : null,
              ],
              [
                "Stream URL",
                row.videoUrl ? (
                  <a key="vurl" className="ldp-link" href={row.videoUrl} target="_blank" rel="noreferrer">
                    {row.videoUrl}
                  </a>
                ) : null,
              ],
            ]}
          />
        </LdpRailSection>
        <LdpRailSection title={`🗣️ Languages (${row.langUrls.length})`}>
          <ul className="ldp-lang-list">
            {row.langUrls.map((l) => (
              <li key={l.lang}>
                <LdpChip tone="accent">{l.lang.toUpperCase()}</LdpChip>
                <a className="ldp-link" href={l.url} target="_blank" rel="noreferrer">
                  {l.url}
                </a>
              </li>
            ))}
          </ul>
        </LdpRailSection>
        <LdpRailSection title="🚀 Deploy">
          <code className="ldp-cmd">{`node Tool/scripts/deploy-lenovo-static.mjs --code ${row.registryKey ?? "<CODE>-SITE"}`}</code>
        </LdpRailSection>
      </div>
    </LdpRail>
  );
}
