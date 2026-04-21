import { Router } from "express";
import { db, Xe } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/sitemap.xml", async (_req, res) => {
  try {
    const baseUrl = "https://motorent.replit.app";
    const today = new Date().toISOString().split("T")[0];

    const staticUrls = [
      { loc: `${baseUrl}/`, priority: "1.0", changefreq: "weekly" },
      { loc: `${baseUrl}/xe`, priority: "0.9", changefreq: "daily" },
      { loc: `${baseUrl}/ho-tro`, priority: "0.5", changefreq: "monthly" },
      { loc: `${baseUrl}/huong-dan`, priority: "0.5", changefreq: "monthly" },
    ];

    const bikes = await db
      .select({ id_xe: Xe.id_xe })
      .from(Xe)
      .where(eq(Xe.trang_thai, "san_sang"));

    const bikeUrls = bikes.map((xe) => ({
      loc: `${baseUrl}/xe/${xe.id_xe}`,
      priority: "0.8",
      changefreq: "weekly",
    }));

    const allUrls = [...staticUrls, ...bikeUrls];

    const xmlLines: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ];

    for (const u of allUrls) {
      xmlLines.push("  <url>");
      xmlLines.push(`    <loc>${u.loc}</loc>`);
      xmlLines.push(`    <lastmod>${today}</lastmod>`);
      xmlLines.push(`    <changefreq>${u.changefreq}</changefreq>`);
      xmlLines.push(`    <priority>${u.priority}</priority>`);
      xmlLines.push("  </url>");
    }

    xmlLines.push("</urlset>");

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(xmlLines.join("\n"));
  } catch {
    res.status(500).send("Error generating sitemap");
  }
});

export default router;
