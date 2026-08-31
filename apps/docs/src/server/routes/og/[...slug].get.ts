import { generateOgImageResponse } from "@ngxdocs/base-ui/og/takumi";
import { defineEventHandler, getRouterParam } from "h3";

import { resolveOgPage } from "../../utils/og-page";

export default defineEventHandler(async (event) => {
  const page = resolveOgPage(getRouterParam(event, "slug"));
  const response = await generateOgImageResponse({
    ...page,
    format: "webp",
    quality: 88,
  });
  if (page.found) {
    return response;
  }
  return new Response(await response.arrayBuffer(), {
    headers: response.headers,
    status: 404,
  });
});
