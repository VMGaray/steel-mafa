// Todo lo que está bajo /api/admin requiere la contraseña del panel.
import { isAuthorized, json, unauthorized, type Env } from "../../../server/gallery";

export const onRequest: PagesFunction<Env> = async ({ request, env, next }) => {
  if (!env.ADMIN_PASSWORD) {
    return json({ error: "Falta configurar ADMIN_PASSWORD en Cloudflare." }, 500);
  }
  if (!(await isAuthorized(request, env))) return unauthorized();
  return next();
};
