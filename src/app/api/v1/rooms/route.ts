import { json, options } from "@/lib/http";
import { listRooms } from "@/lib/queries";

export function OPTIONS() {
  return options();
}

export async function GET() {
  const rooms = await listRooms();
  return json({ rooms });
}
