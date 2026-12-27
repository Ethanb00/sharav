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
      // Microsoft sign-in for the editor (see README). The button shows once all three are set.
      MICROSOFT_TENANT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      MICROSOFT_CLIENT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      MICROSOFT_EDITORS: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },

  output: "server",
});

