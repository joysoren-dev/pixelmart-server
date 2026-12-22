import { getDB } from "../../config/db";

interface RecommendInput {
  prompt: string;
  budget?: number;
  category?: string;
}

interface ProductCandidate {
  _id: unknown;
  title?: string;
  name?: string;
  category?: string;
  price?: number;
  discountPrice?: number;
  shortDescription?: string;
  description?: string;
  tags?: string[];
  averageRating?: number;
}

const getEffectivePrice = (p: ProductCandidate) =>
  typeof p.discountPrice === "number" &&
  p.discountPrice > 0 &&
  p.discountPrice < Number(p.price ?? 0)
    ? p.discountPrice
    : Number(p.price ?? 0);

const fallbackRecommend = (candidates: ProductCandidate[], prompt: string) => {
  const words = prompt
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 2);

  const scored = candidates
    .map((p) => {
      const hay =
        `${p.title ?? ""} ${p.name ?? ""} ${p.category ?? ""} ${p.shortDescription ?? ""} ${(p.tags ?? []).join(" ")}`.toLowerCase();
      const score = words.reduce(
        (acc, w) => (hay.includes(w) ? acc + 1 : acc),
        0,
      );
      return { product: p, score };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.product.averageRating ?? 0) -
          Number(a.product.averageRating ?? 0),
    )
    .slice(0, 4);

  return {
    source: "fallback" as const,
    summary:
      "Matched approved digital assets based on your prompt, budget, and ratings.",
    recommendations: scored.map(({ product, score }) => ({
      productId: String(product._id),
      title: product.title || product.name || "Digital Asset",
      category: product.category || "General",
      price: getEffectivePrice(product),
      reason:
        score > 0
          ? `Matches keywords from "${prompt.slice(0, 80)}".`
          : "Top-rated approved asset within your criteria.",
    })),
  };
};

export const recommendProducts = async (input: RecommendInput) => {
  const filter: Record<string, unknown> = { status: "approved" };
  if (input.category?.trim()) {
    filter.category = input.category.trim();
  }

  const allApproved = (await getDB()
    .collection("products")
    .find(filter)
    .sort({ averageRating: -1, totalSales: -1 })
    .limit(30)
    .toArray()) as unknown as ProductCandidate[];

  const candidates =
    typeof input.budget === "number" &&
    !Number.isNaN(input.budget) &&
    input.budget > 0
      ? allApproved.filter((p) => getEffectivePrice(p) <= input.budget!)
      : allApproved;

  const pool = candidates.length > 0 ? candidates : allApproved;
  if (pool.length === 0) {
    return {
      source: "fallback" as const,
      summary: "No approved products available yet for recommendations.",
      recommendations: [],
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fallbackRecommend(pool, input.prompt);
  }

  const compactCatalog = pool.slice(0, 15).map((p) => ({
    id: String(p._id),
    title: p.title || p.name || "Untitled",
    category: p.category || "General",
    price: getEffectivePrice(p),
    rating: p.averageRating ?? 0,
    tags: p.tags ?? [],
  }));

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: [
                    "You are PixelMart's product recommendation assistant.",
                    "Pick up to 4 products strictly from the provided catalog that best fit the user prompt.",
                    'Respond ONLY with valid JSON: {"summary":"...","picks":[{"id":"...","reason":"..."}]}',
                    `User prompt: ${input.prompt}`,
                    `Budget: ${input.budget ?? "none"}`,
                    `Catalog: ${JSON.stringify(compactCatalog)}`,
                  ].join("\n"),
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
          },
        }),
      },
    );

    if (!response.ok) {
      return fallbackRecommend(pool, input.prompt);
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return fallbackRecommend(pool, input.prompt);
    }

    const parsed = JSON.parse(rawText) as {
      summary?: string;
      picks?: Array<{ id?: string; reason?: string }>;
    };

    const byId = new Map(compactCatalog.map((item) => [item.id, item]));
    const recommendations = (parsed.picks ?? [])
      .filter((pick) => pick.id && byId.has(pick.id))
      .slice(0, 4)
      .map((pick) => {
        const item = byId.get(pick.id!)!;
        return {
          productId: item.id,
          title: item.title,
          category: item.category,
          price: item.price,
          reason: pick.reason || "Recommended for your request.",
        };
      });

    if (recommendations.length === 0) {
      return fallbackRecommend(pool, input.prompt);
    }

    return {
      source: "gemini" as const,
      summary: parsed.summary || "AI-curated picks from PixelMart catalog.",
      recommendations,
    };
  } catch {
    return fallbackRecommend(pool, input.prompt);
  }
};
