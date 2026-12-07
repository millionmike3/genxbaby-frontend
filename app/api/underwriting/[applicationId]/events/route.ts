import { NextResponse } from "next/server";
import { requireApplicationDocumentAccess } from "@/lib/dal/application-document-access";

const clients = new Map<
  string,
  Set<ReadableStreamDefaultController<Uint8Array>>
>();

function broadcast(applicationId: string, event: unknown) {
  const controllers = clients.get(applicationId);
  if (!controllers) return;

  const payload = `data: ${JSON.stringify(event)}\n\n`;

  for (const controller of controllers) {
    try {
      controller.enqueue(new TextEncoder().encode(payload));
    } catch {
      controllers.delete(controller);
    }
  }

  if (controllers.size === 0) {
    clients.delete(applicationId);
  }
}

type RouteContext = {
  params: Promise<{ applicationId: string }>;
};

export async function GET(
  _req: Request,
  { params }: RouteContext
) {
  try {
    const { applicationId } = await params;
    await requireApplicationDocumentAccess(applicationId);

    let clientController:
      | ReadableStreamDefaultController<Uint8Array>
      | undefined;

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        clientController = controller;

        let set = clients.get(applicationId);

        if (!set) {
          set = new Set();
          clients.set(applicationId, set);
        }

        set.add(controller);
        controller.enqueue(
          new TextEncoder().encode('data: "connected"\n\n')
        );
      },
      cancel() {
        if (!clientController) return;

        const set = clients.get(applicationId);
        if (!set) return;

        set.delete(clientController);

        if (set.size === 0) {
          clients.delete(applicationId);
        }
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : 500;

    return NextResponse.json(
      {
        success: false,
        error: status === 500 ? "Internal Server Error" : "Access denied",
      },
      { status }
    );
  }
}

export function emitUnderwritingEvent(
  applicationId: string,
  event: unknown
) {
  broadcast(applicationId, event);
}