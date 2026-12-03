import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleError } from "@/lib/api-handler";
import { adminDashboardQuerySchema } from "@/features/users/admin/dashboard/schema";
import { getAdminGlobalSummary } from "@/features/users/admin/dashboard/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const auth = await requireRole(request, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const opts = adminDashboardQuerySchema.parse({
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
      granularity: searchParams.get("granularity") ?? undefined,
    });

    const data = await getAdminGlobalSummary(opts);
    return NextResponse.json(data);
  } catch (e) {
    return handleError(e);
  }
}