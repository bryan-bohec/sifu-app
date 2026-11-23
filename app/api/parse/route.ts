import { NextResponse } from "next/server";
import { parsePptx } from "@/lib/parse/pptx";
import { parsePdf } from "@/lib/parse/pdf";

export const runtime = "nodejs";
const MAX_BYTES = 20 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "File is larger than 20 MB." }, { status: 413 });

    const name = file.name;
    const ext = name.toLowerCase().split(".").pop();
    const buf = await file.arrayBuffer();
    let slides;
    if (ext === "pptx") slides = await parsePptx(buf);
    else if (ext === "pdf") slides = await parsePdf(buf);
    else return NextResponse.json({ error: "Please upload a .pptx or .pdf file." }, { status: 415 });

    const chars = slides.reduce((n, s) => n + s.text.length, 0);
    if (!slides.length || chars < 80) {
      return NextResponse.json(
        {
          error:
            ext === "pdf"
              ? "We couldn't find any text in this PDF. It may be a scanned document; try exporting the slides as .pptx or a text-based PDF."
              : "We couldn't find any text in these slides. Make sure the slides contain text, not only images.",
        },
        { status: 422 },
      );
    }
    return NextResponse.json({ fileName: name, kind: ext, slides });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "The file could not be read. Is it a valid .pptx or .pdf?" }, { status: 400 });
  }
}
