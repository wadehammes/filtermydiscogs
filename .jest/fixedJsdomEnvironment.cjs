const JSDOMEnvironment = require("jest-fixed-jsdom");

class FilterMyDiscogsJSDOMEnvironment extends JSDOMEnvironment {
  constructor(config, context) {
    super(config, context);
    if (this.dom) {
      this.global.__jestJsdomDom = this.dom;
    }
  }
}

module.exports = FilterMyDiscogsJSDOMEnvironment;
module.exports.default = FilterMyDiscogsJSDOMEnvironment;
