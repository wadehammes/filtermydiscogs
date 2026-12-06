const React = require("react");

const RendererChart = (props) =>
  React.createElement(
    "button",
    {
      type: "button",
      "data-testid": "fmdTanstackRendererChartStub",
      "aria-label": props.ariaLabel,
      onClick: () => {
        props.onSelect?.({
          datum: { label: "Techno" },
        });
      },
    },
    "chart",
  );

module.exports = {
  RendererChart,
};
