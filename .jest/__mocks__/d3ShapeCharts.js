const pie = () => {
  const layout = (data) =>
    data.map((datum, index) => ({
      data: datum,
      startAngle: index,
      endAngle: index + 1,
      padAngle: 0,
      value: 1,
    }));
  layout.value = () => layout;
  layout.padAngle = () => layout;
  layout.sort = () => layout;
  return layout;
};

module.exports = {
  curveMonotoneX: {},
  pie,
};
