const scaleLinear = Object.assign(
  () => ({
    domain: () => ({
      nice: true,
    }),
  }),
  {
    domain: () => ({}),
  },
);

module.exports = { scaleLinear };
