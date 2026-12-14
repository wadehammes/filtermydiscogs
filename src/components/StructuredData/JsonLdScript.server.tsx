import { serializeJsonLd } from "src/utils/structuredData/serializeJsonLd";

type JsonLdScriptProps = {
  id: string;
  data: Record<string, unknown>;
};

export const JsonLdScript = ({ id, data }: JsonLdScriptProps) => (
  <script id={id} type="application/ld+json">
    {serializeJsonLd(data)}
  </script>
);
