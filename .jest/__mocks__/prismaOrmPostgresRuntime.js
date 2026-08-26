const postgres = () => ({
  orm: { public: {} },
  transaction: async (callback) => callback({ orm: { public: {} } }),
  runtime: () => ({ query: async () => [], execute: async () => 0 }),
});

export default postgres;
