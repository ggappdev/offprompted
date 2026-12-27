import { json } from "@/lib/http";
import { OPENAPI } from "@/lib/openapi";

export async function GET() {
  return json(OPENAPI);
}
