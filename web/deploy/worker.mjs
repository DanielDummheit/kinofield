// Serves the prebuilt Kinofield Web site (web/dist) from Cloudflare Workers Assets.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
