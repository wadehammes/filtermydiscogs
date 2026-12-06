const mark = () => ({});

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

module.exports = {
  areaY: mark,
  barX: mark,
  barY: mark,
  d3Curve: () => ({}),
  defineChart: (config) => config,
  lineY: mark,
  tooltip: {},
  scaleLinear,
};
