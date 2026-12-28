
import Link from "next/link";
import { LeadOpportunityStatus } from "@prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import LeadImport from "./lead-import";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    q?: string;
    status?: string;
    sort?: string;
  }>;
}

type SortOption =
  | "newest"
  | "oldest"
  | "name_asc"
  | "name_desc"
  | "status";

const PAGE_SIZES = [25, 50, 100] as const;

const STATUSES = Object.values(LeadOpportunityStatus);

function asRecord(value: unknown): Record<string, unknown> {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return {};
}

function score(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(1)
    : "—";
}

function parsePositiveInteger(
  value: string | undefined,
  fallback: number
): number {
  if (!value) return fallback;

  const parsed = Number.parseInt(value, 10);

  return Number.isSafeInteger(parsed) && parsed > 0
    ? parsed
    : fallback;
}

function normalizeSort(value: string | undefined): SortOption {
  const allowed: SortOption[] = [
    "newest",
    "oldest",
    "name_asc",
    "name_desc",
    "status",
  ];

  return allowed.includes(value as SortOption)
    ? (value as SortOption)
    : "newest";
}

function paginationUrl(
  page: number,
  pageSize: number,
  query: string,
  status: string,
  sort: SortOption
): string {
  const params = new URLSearchParams();

  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  if (query) params.set("q", query);
  if (status) params.set("status", status);

  if (sort !== "newest") {
    params.set("sort", sort);
  }

  return `/admin/leads?${params.toString()}`;
}

function displayStatus(status: string): string {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getOrderBy(sort: SortOption) {
  switch (sort) {
    case "oldest":
      return [{ createdAt: "asc" as const }, { id: "asc" as const }];

    case "name_asc":
      return [{ name: "asc" as const }, { id: "asc" as const }];

    case "name_desc":
      return [{ name: "desc" as const }, { id: "desc" as const }];

    case "status":
      return [
        { status: "asc" as const },
        { createdAt: "desc" as const },
        { id: "desc" as const },
      ];

    default:
      return [{ createdAt: "desc" as const }, { id: "desc" as const }];
  }
}

export default async function LeadsPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const prisma = await getPrisma();

  const requestedPage = parsePositiveInteger(params.page, 1);
  const requestedPageSize = parsePositiveInteger(
    params.pageSize,
    50
  );

  const pageSize = PAGE_SIZES.includes(
    requestedPageSize as (typeof PAGE_SIZES)[number]
  )
    ? requestedPageSize
    : 50;

  const query = (params.q ?? "").trim().slice(0, 100);

  const selectedStatus = STATUSES.includes(
    params.status as (typeof STATUSES)[number]
  )
    ? params.status!
    : "";

  const sort = normalizeSort(params.sort);

  const where = {
    ...(query
      ? {
          OR: [
            {
              name: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
            {
              email: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
            {
              phone: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
    ...(selectedStatus
      ? {
          status: selectedStatus as (typeof STATUSES)[number],
        }
      : {}),
  };

  const totalLeads = await prisma.lead.count({ where });

  const totalPages = Math.max(
    1,
    Math.ceil(totalLeads / pageSize)
  );

  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  const [leads] = await Promise.all([
    prisma.lead.findMany({
      where,
      orderBy: getOrderBy(sort),
      skip,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        scores: true,
        scoringResults: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            fraudScore: true,
            riskScore: true,
            impulsivenessScore: true,
          },
        },
      },
    }),
  ]);

  const firstRecord = totalLeads === 0 ? 0 : skip + 1;
  const lastRecord = Math.min(skip + leads.length, totalLeads);

  return (
    <main className="space-y-6 p-6 text-white">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            Lead Management
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            Search, organize, score, and manage your property leads.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
          <p className="text-xs text-gray-400">Matching leads</p>
          <p className="text-xl font-bold text-emerald-400">
            {totalLeads.toLocaleString()}
          </p>
        </div>
      </header>

      <LeadImport />

      {/* Search and filters */}
      <section className="rounded-xl border border-gray-700 bg-[#0c131d] p-5">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">
            Find leads
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Search by name, email, or phone number and narrow results by status.
          </p>
        </div>

        <form
          action="/admin/leads"
          method="GET"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <input
            type="hidden"
            name="page"
            value="1"
          />

          <input
            type="hidden"
            name="pageSize"
            value={pageSize}
          />

          <div className="xl:col-span-2">
            <label
              htmlFor="lead-search"
              className="mb-2 block text-sm font-medium text-gray-300"
            >
              Search leads
            </label>

            <input
              id="lead-search"
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Name, email, or phone..."
              maxLength={100}
              className="w-full rounded-lg border border-gray-700 bg-[#111b27] px-4 py-3 text-sm text-white placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="lead-status"
              className="mb-2 block text-sm font-medium text-gray-300"
            >
              Lead status
            </label>

            <select
              id="lead-status"
              name="status"
              defaultValue={selectedStatus}
              className="w-full rounded-lg border border-gray-700 bg-[#111b27] px-3 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="">All statuses</option>

              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {displayStatus(status)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="lead-sort"
              className="mb-2 block text-sm font-medium text-gray-300"
            >
              Sort by
            </label>

            <select
              id="lead-sort"
              name="sort"
              defaultValue={sort}
              className="w-full rounded-lg border border-gray-700 bg-[#111b27] px-3 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name_asc">Name A–Z</option>
              <option value="name_desc">Name Z–A</option>
              <option value="status">Lead status</option>
            </select>
          </div>

          <div className="flex flex-wrap items-end gap-2 md:col-span-2 xl:col-span-4">
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              Search and filter
            </button>

            <Link
              href="/admin/leads"
              className="rounded-lg border border-gray-700 px-6 py-3 text-sm font-medium text-gray-300 transition hover:border-emerald-500 hover:text-white"
            >
              Clear filters
            </Link>
          </div>
        </form>
      </section>

      {/* Results summary and page size */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-300">
            Showing{" "}
            <span className="font-semibold text-white">
              {firstRecord.toLocaleString()}–{lastRecord.toLocaleString()}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-white">
              {totalLeads.toLocaleString()}
            </span>{" "}
            matching leads
          </p>

          {(query || selectedStatus) && (
            <p className="mt-1 text-xs text-emerald-400">
              Filters are active
              {query ? ` · Search: "${query}"` : ""}
              {selectedStatus
                ? ` · ${displayStatus(selectedStatus)}`
                : ""}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-300">
          <span>Rows per page:</span>

          {PAGE_SIZES.map((size) => (
            <Link
              key={size}
              href={paginationUrl(
                1,
                size,
                query,
                selectedStatus,
                sort
              )}
              className={`rounded-md border px-3 py-1.5 ${
                pageSize === size
                  ? "border-emerald-500 bg-emerald-600 text-white"
                  : "border-gray-700 bg-[#111b27] text-gray-300 hover:border-emerald-500"
              }`}
              aria-current={pageSize === size ? "page" : undefined}
            >
              {size}
            </Link>
          ))}
        </div>
      </div>

      {/* Lead table */}
      <div className="overflow-x-auto rounded-xl border border-gray-700">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#111b27] text-gray-200">
            <tr>
              <th className="p-3">Lead</th>
              <th className="p-3">Status</th>
              <th className="p-3">Hardship</th>
              <th className="p-3">Investor Potential</th>
              <th className="p-3">Impulsiveness</th>
              <th className="p-3">Fraud</th>
              <th className="p-3">Risk</th>
              <th className="p-3">Created</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>

          <tbody>
            {leads.map((lead) => {
              const stored = asRecord(lead.scores);
              const calculation = asRecord(stored.leadScoring);
              const latest = lead.scoringResults[0];

              return (
                <tr
                  key={lead.id}
                  className="border-t border-gray-800 transition hover:bg-[#111b27]"
                >
                  <td className="p-3">
                    <p className="font-medium text-white">
                      {lead.name}
                    </p>

                    <p className="text-xs text-gray-400">
                      {lead.email ??
                        lead.phone ??
                        "No contact details"}
                    </p>
                  </td>

                  <td className="p-3">
                    <span className="inline-flex rounded-full border border-gray-700 bg-[#111b27] px-2.5 py-1 text-xs text-gray-300">
                      {displayStatus(lead.status)}
                    </span>
                  </td>

                  <td className="p-3">
                    {calculation.hardshipInputsAvailable === true
                      ? score(calculation.hardshipScore)
                      : "Unavailable"}
                  </td>

                  <td className="p-3">
                    {calculation.investorInputsAvailable === true
                      ? score(calculation.investorPotentialScore)
                      : "Unavailable"}
                  </td>

                  <td className="p-3">
                    {score(
                      calculation.impulsivityScore ??
                        latest?.impulsivenessScore
                    )}
                  </td>

                  <td className="p-3">
                    {score(latest?.fraudScore)}
                  </td>

                  <td className="p-3">
                    {score(latest?.riskScore)}
                  </td>

                  <td className="whitespace-nowrap p-3">
                    {lead.createdAt.toLocaleDateString()}
                  </td>

                  <td className="p-3">
                    <Link
                      href={`/admin/leads/${lead.id}`}
                      className="font-medium text-emerald-400 hover:text-emerald-300 hover:underline"
                    >
                      View lead
                    </Link>
                  </td>
                </tr>
              );
            })}

            {leads.length === 0 && (
              <tr>
                <td
                  colSpan={9}
                  className="p-10 text-center"
                >
                  <p className="font-medium text-gray-300">
                    No matching leads found.
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    Try changing your search or status filters.
                  </p>

                  <Link
                    href="/admin/leads"
                    className="mt-4 inline-block text-sm font-medium text-emerald-400 hover:underline"
                  >
                    Clear filters
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <nav
        aria-label="Lead pagination"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-sm text-gray-400">
          Page {currentPage.toLocaleString()} of{" "}
          {totalPages.toLocaleString()}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={paginationUrl(
              1,
              pageSize,
              query,
              selectedStatus,
              sort
            )}
            aria-disabled={currentPage === 1}
            className={`rounded-md border px-3 py-2 text-sm ${
              currentPage === 1
                ? "pointer-events-none border-gray-800 text-gray-600"
                : "border-gray-700 text-white hover:border-emerald-500"
            }`}
          >
            First
          </Link>

          <Link
            href={paginationUrl(
              Math.max(1, currentPage - 1),
              pageSize,
              query,
              selectedStatus,
              sort
            )}
            aria-disabled={currentPage === 1}
            className={`rounded-md border px-3 py-2 text-sm ${
              currentPage === 1
                ? "pointer-events-none border-gray-800 text-gray-600"
                : "border-gray-700 text-white hover:border-emerald-500"
            }`}
          >
            Previous
          </Link>

          <span className="px-2 text-sm text-gray-300">
            {currentPage} / {totalPages}
          </span>

          <Link
            href={paginationUrl(
              Math.min(totalPages, currentPage + 1),
              pageSize,
              query,
              selectedStatus,
              sort
            )}
            aria-disabled={currentPage === totalPages}
            className={`rounded-md border px-3 py-2 text-sm ${
              currentPage === totalPages
                ? "pointer-events-none border-gray-800 text-gray-600"
                : "border-gray-700 text-white hover:border-emerald-500"
            }`}
          >
            Next
          </Link>

          <Link
            href={paginationUrl(
              totalPages,
              pageSize,
              query,
              selectedStatus,
              sort
            )}
            aria-disabled={currentPage === totalPages}
            className={`rounded-md border px-3 py-2 text-sm ${
              currentPage === totalPages
                ? "pointer-events-none border-gray-800 text-gray-600"
                : "border-gray-700 text-white hover:border-emerald-500"
            }`}
          >
            Last
          </Link>
        </div>
      </nav>
    </main>
  );
}
