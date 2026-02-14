import { NextRequest, NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { splitKoreanLaw } from "@/lib/legal-splitter";
import { embedDocuments } from "@/lib/voyage";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const lawName = formData.get("lawName") as string | null;
    const enforcementDate = formData.get("enforcementDate") as string | null;

    if (!file || !lawName) {
      return NextResponse.json(
        { error: "file and lawName are required" },
        { status: 400 }
      );
    }

    // Parse PDF
    const buffer = Buffer.from(await file.arrayBuffer());
    const pdf = new PDFParse({ data: buffer });
    const textResult = await pdf.getText();
    const text = textResult.text;

    if (!text.trim()) {
      return NextResponse.json(
        { error: "PDF contains no text" },
        { status: 400 }
      );
    }

    // Split into articles
    const articles = splitKoreanLaw(text, lawName);

    if (articles.length === 0) {
      return NextResponse.json(
        { error: "No legal articles found in PDF" },
        { status: 400 }
      );
    }

    // Generate embeddings
    const contents = articles.map((a) => a.content);
    const embeddings = await embedDocuments(contents);

    // Upsert to Supabase
    const supabase = getSupabaseAdmin();
    const rows = articles.map((article, i) => ({
      law_name: article.law_name,
      article_number: article.article_number,
      article_title: article.article_title,
      content: article.content,
      enforcement_date: enforcementDate || null,
      embedding: JSON.stringify(embeddings[i]),
    }));

    const { error } = await supabase
      .from("legal_articles")
      .upsert(rows, { onConflict: "law_name,article_number" });

    if (error) {
      console.error("Supabase upsert error:", error);
      return NextResponse.json(
        { error: `Database error: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      articleCount: articles.length,
      lawName,
      articles: articles.map((a) => ({
        article_number: a.article_number,
        article_title: a.article_title,
      })),
    });
  } catch (error) {
    console.error("Upload error:", error);
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
