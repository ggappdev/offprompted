import { LLMS_TXT } from "@/lib/llms";
import { text } from "@/lib/http";

export async function GET() {
  return text(LLMS_TXT, "text/plain; charset=utf-8");
}
