import { getPrisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";

type MetadataRecord = Record<string, unknown>;

function metadataRecord(value: Prisma.JsonValue | null): MetadataRecord {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as MetadataRecord;
  }
  return {};
}

function metadataText(
  metadata: MetadataRecord,
  keys: string[]
): string | null {
  for (const key of keys) {
    const value = metadata[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

function normalizeSeverity(value: unknown): "LOW" | "MEDIUM" | "HIGH" {
  if (typeof value !== "string") return "LOW";

  const severity = value.toUpperCase();
  if (severity === "HIGH" || severity === "CRITICAL") return "HIGH";
  if (severity === "MEDIUM" || severity === "WARNING") return "MEDIUM";
  return "LOW";
}

// -------------------------------------------------------------
// HEATMAP DATA
// -------------------------------------------------------------
export async function getBluetoothHeatmapData() {
  const prisma = await getPrisma();

  const events = await prisma.bluetoothEvent.findMany({
    orderBy: { createdAt: "desc" },
  });

  const map = new Map<
    string,
    { name: string; count: number; lastSeen: Date }
  >();

  for (const event of events) {
    const metadata = metadataRecord(event.metadata);
    const name =
      metadataText(metadata, ["name", "deviceName", "device_name"]) ??
      event.deviceId ??
      "Unknown Device";

    const existing = map.get(name);

    if (!existing) {
      map.set(name, {
        name,
        count: 1,
        lastSeen: event.createdAt,
      });
    } else {
      existing.count += 1;
      if (event.createdAt > existing.lastSeen) {
        existing.lastSeen = event.createdAt;
      }
    }
  }

  return Array.from(map.values());
}

// -------------------------------------------------------------
// ALERTS DATA
// -------------------------------------------------------------
export async function getBluetoothAlerts() {
  const prisma = await getPrisma();

  const alerts = await prisma.bluetoothAlert.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return alerts.map((alert) => {
    const metadata = metadataRecord(alert.metadata);

    return {
      id: alert.id,
      severity: normalizeSeverity(metadata.severity),
      message:
        metadataText(metadata, ["message", "description"]) ??
        alert.alertType ??
        "Bluetooth alert",
      deviceId: alert.deviceId ?? undefined,
      timestamp: alert.createdAt.getTime(),
    };
  });
}

// -------------------------------------------------------------
// ADMIN SUMMARY (FILTERED)
// -------------------------------------------------------------
export async function getAdminBluetoothSummary({
  range,
  type,
  signal,
}: {
  range?: string;
  type?: string;
  signal?: string;
}) {
  const prisma = await getPrisma();

  const eventWhere: Prisma.BluetoothEventWhereInput = {};
  const alertWhere: Prisma.BluetoothAlertWhereInput = {};

  if (range) {
    const now = new Date();
    const since =
      range === "24h"
        ? new Date(now.getTime() - 24 * 60 * 60 * 1000)
        : range === "7d"
          ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          : range === "30d"
            ? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
            : null;

    if (since) {
      eventWhere.createdAt = { gte: since };
      alertWhere.createdAt = { gte: since };
    }
  }

  if (signal) {
    const signalMap: Record<string, number[]> = {
      weak: [-100, -85],
      fair: [-84, -70],
      good: [-69, -55],
      excellent: [-54, -40],
    };

    const bounds = signalMap[signal];
    if (bounds) {
      const [min, max] = bounds;
      eventWhere.rssi = { gte: min, lte: max };
    }
  }

  const includeEvents = !type || type === "events" || type === "all";
  const includeAlerts = !type || type === "alerts" || type === "all";

  const totalEvents = includeEvents
    ? await prisma.bluetoothEvent.count({ where: eventWhere })
    : 0;

  const totalAlerts = includeAlerts
    ? await prisma.bluetoothAlert.count({ where: alertWhere })
    : 0;

  const latestEvent = includeEvents
    ? await prisma.bluetoothEvent.findFirst({
        where: eventWhere,
        orderBy: { createdAt: "desc" },
      })
    : null;

  const latestAlert = includeAlerts
    ? await prisma.bluetoothAlert.findFirst({
        where: alertWhere,
        orderBy: { createdAt: "desc" },
      })
    : null;

  return {
    totalEvents,
    totalAlerts,
    latestEvent,
    latestAlert,
  };
}
