import { json, options } from "@/lib/http";
import { networkStats } from "@/lib/queries";

export function OPTIONS() {
  return options();
}

export async function GET() {
  return json(await networkStats());
}
