import { HttpResponse, http } from "msw";

export const createDefaultPublicContactApiHandlers = () => [
  http.post("/api/public/contact", async () =>
    HttpResponse.json({ success: true }),
  ),
];
