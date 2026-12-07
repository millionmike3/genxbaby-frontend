import "server-only";

import { getSupabaseServer } from "@/lib/supabase/server";

const SIGNED_URL_TTL_SECONDS = 300;

export async function getPrivateDocumentSignedUrl(
objectPath: string
): Promise<string | null> {
if (
!objectPath ||
!objectPath.startsWith("borrower-documents/") ||
objectPath.includes("..")
) {
return null;
}

const bucket = process.env.SUPABASE_BUCKET;

if (!bucket) {
console.error("SUPABASE_BUCKET is not configured.");
return null;
}

try {
const supabase = getSupabaseServer();

const { data, error } = await supabase.storage
.from(bucket)
.createSignedUrl(objectPath, SIGNED_URL_TTL_SECONDS);

if (error || !data?.signedUrl) {
console.error(
"Could not create private document URL:",
error?.message ?? "Signed URL unavailable"
);
return null;
}

return data.signedUrl;
} catch (error) {
console.error("Private document URL error:", error);
return null;
}
}