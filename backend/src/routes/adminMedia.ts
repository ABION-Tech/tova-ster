import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import { requireAdmin } from "../auth/adminSession.js";
import { logAdmin } from "../events/eventsRepo.js";
import { storageService } from "../services/storage/index.js";

/** Shared image upload for admin-managed homepage and campaign media. */
export const adminMediaRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.post("/admin/media", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return;
    const data = await req.file();
    if (!data) return reply.status(400).send({ error: "Choose an image to upload." });
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(data.mimetype)) {
      return reply.status(400).send({ error: "Use a JPG, PNG, WebP or GIF image." });
    }
    const buffer = await data.toBuffer();
    try {
      const upload = await storageService.upload(buffer, { folder: "wellness-ecom/site-media" });
      await logAdmin(admin.id, `${admin.name} uploaded homepage media`, { url: upload.url, size: buffer.length });
      return reply.status(201).send({ media: { url: upload.url, contentType: data.mimetype, size: buffer.length } });
    } catch (err) {
      if (err instanceof Error && /over 5 MB|isn't a JPG|image/i.test(err.message)) {
        return reply.status(400).send({ error: err.message });
      }
      throw err;
    }
  });
};
