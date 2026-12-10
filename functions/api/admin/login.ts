// POST /api/admin/login: si llega acá, la contraseña ya fue validada por _middleware.ts.
import { json, type Env } from "../../../server/gallery";

export const onRequestPost: PagesFunction<Env> = async () => json({ ok: true });
