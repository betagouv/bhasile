// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://3acdbeb9544bbe2ff17673b6c7db2b76@sentry.incubateur.net/251",
  integrations: [Sentry.serveTunnelIntegration()],

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
  enabled:
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_IS_PRODUCTION === "true",
});
