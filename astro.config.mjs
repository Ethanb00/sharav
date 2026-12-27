// @ts-check
import { defineConfig, envField } from 'astro/config';
import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";

import react from "@astrojs/react";
import wixHostingAdapter from "@wix/astro-wix-hosting-adapter";

// https://astro.build/config
export default defineConfig({
  integrations: [wix(), wixPages(), react()],
  security: { checkOrigin: false },
  adapter: wixHostingAdapter(),

  image: {
    domains: ["static.wixstatic.com"],
  },

  env: {
    schema: {
      // Who can sign in to the content editor at /edit, separated by commas.
      EDITOR_EMAILS: envField.string({ context: "server", access: "secret", default: "ethan@eatsharav.com" }),
    },
  },

  output: "server",
});

