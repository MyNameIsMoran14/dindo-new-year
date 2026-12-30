import { parseOrnament } from "@/lib/ornaments";
import { addOrnament, listOrnaments } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    return Response.json({ ornaments: await listOrnaments() }, { headers });
  } catch (error) {
    console.error("Could not read ornaments", error);
    return Response.json({ error: "Не удалось загрузить украшения." }, { status: 503, headers });
  }
}

export async function POST(request: Request) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Не удалось прочитать данные украшения." }, { status: 400, headers });
  }

  const ornament = parseOrnament(input);
  if (!ornament) {
    return Response.json({ error: "Проверь ник, пожелание и место на ёлке." }, { status: 422, headers });
  }

  try {
    return Response.json({ ornament: await addOrnament(ornament) }, { status: 201, headers });
  } catch (error) {
    console.error("Could not save an ornament", error);
    return Response.json({ error: "Украшение пока не сохранилось. Попробуй ещё раз." }, { status: 503, headers });
  }
}
