import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { buildMetaEvent, sendMetaEvent } from "./meta-capi.server";

const cookie = z.string().max(200).regex(/^fb\.\d\.[\w.-]+$/).optional();

/** Server copy of a browser CompleteRegistration; called only after advertising consent. */
export const trackRegistrationServer = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ eventId: z.string().uuid(), fbp: cookie, fbc: cookie, sourceUrl: z.string().url().max(500) }).parse(d))
  .handler(async ({ data }) => {
    const ok = await sendMetaEvent(buildMetaEvent("CompleteRegistration", data.eventId, {
      ip: getRequestIP({ xForwardedFor: true }), userAgent: getRequestHeader("user-agent"), fbp: data.fbp, fbc: data.fbc, sourceUrl: data.sourceUrl,
    }, { content_name: "signup", status: true }));
    return { ok };
  });
