import sourceMap from "source-map";

export const flattenE2eCoverageSourceMap = async (map) => {
  if (!(map && Array.isArray(map.sections))) {
    return map;
  }

  const consumer = await new sourceMap.SourceMapConsumer(map);

  try {
    return sourceMap.SourceMapGenerator.fromSourceMap(consumer).toJSON();
  } finally {
    consumer.destroy?.();
  }
};
