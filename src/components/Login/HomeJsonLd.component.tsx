import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { buildHomeStructuredData } from "src/utils/structuredData/buildHomeStructuredData";

export const HomeJsonLd = () => (
  <JsonLdScript id="home-json-ld" data={buildHomeStructuredData()} />
);
