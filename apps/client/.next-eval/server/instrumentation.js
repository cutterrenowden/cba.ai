"use strict";
/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
(() => {
var exports = {};
exports.id = "instrumentation";
exports.ids = ["instrumentation"];
exports.modules = {

/***/ "(instrument)/./src/instrumentation.ts":
/*!********************************!*\
  !*** ./src/instrumentation.ts ***!
  \********************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   register: () => (/* binding */ register)\n/* harmony export */ });\n/**\r\n * Next.js instrumentation hook - runs once when the server bootstraps\r\n * (dev server or `next start`), never during `next build`.\r\n * Hard-fails production startup on missing or unsafe configuration.\r\n */ async function register() {\n    if (true) {\n        const { assertProductionEnv } = await __webpack_require__.e(/*! import() */ \"_instrument_src_lib_env_ts\").then(__webpack_require__.bind(__webpack_require__, /*! ./lib/env */ \"(instrument)/./src/lib/env.ts\"));\n        assertProductionEnv();\n    }\n}\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKGluc3RydW1lbnQpLy4vc3JjL2luc3RydW1lbnRhdGlvbi50cyIsIm1hcHBpbmdzIjoiOzs7O0FBQUE7Ozs7Q0FJQyxHQUNNLGVBQWVBO0lBQ3BCLElBQUlDLElBQXFDLEVBQUU7UUFDekMsTUFBTSxFQUFFRyxtQkFBbUIsRUFBRSxHQUFHLE1BQU0seUtBQW1CO1FBQ3pEQTtJQUNGO0FBQ0YiLCJzb3VyY2VzIjpbIkM6XFxVc2Vyc1xcZmVubGVpXFxEb3dubG9hZHNcXGNiYVxcY2JhLmFpXFxhcHBzXFxjbGllbnRcXHNyY1xcaW5zdHJ1bWVudGF0aW9uLnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBOZXh0LmpzIGluc3RydW1lbnRhdGlvbiBob29rIC0gcnVucyBvbmNlIHdoZW4gdGhlIHNlcnZlciBib290c3RyYXBzXHJcbiAqIChkZXYgc2VydmVyIG9yIGBuZXh0IHN0YXJ0YCksIG5ldmVyIGR1cmluZyBgbmV4dCBidWlsZGAuXHJcbiAqIEhhcmQtZmFpbHMgcHJvZHVjdGlvbiBzdGFydHVwIG9uIG1pc3Npbmcgb3IgdW5zYWZlIGNvbmZpZ3VyYXRpb24uXHJcbiAqL1xyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcmVnaXN0ZXIoKTogUHJvbWlzZTx2b2lkPiB7XHJcbiAgaWYgKHByb2Nlc3MuZW52Lk5FWFRfUlVOVElNRSA9PT0gXCJub2RlanNcIikge1xyXG4gICAgY29uc3QgeyBhc3NlcnRQcm9kdWN0aW9uRW52IH0gPSBhd2FpdCBpbXBvcnQoXCIuL2xpYi9lbnZcIik7XHJcbiAgICBhc3NlcnRQcm9kdWN0aW9uRW52KCk7XHJcbiAgfVxyXG59XHJcbiJdLCJuYW1lcyI6WyJyZWdpc3RlciIsInByb2Nlc3MiLCJlbnYiLCJORVhUX1JVTlRJTUUiLCJhc3NlcnRQcm9kdWN0aW9uRW52Il0sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VSb290IjoiIn0=\n//# sourceURL=webpack-internal:///(instrument)/./src/instrumentation.ts\n");

/***/ })

};
;

// load runtime
var __webpack_require__ = require("./webpack-runtime.js");
__webpack_require__.C(exports);
var __webpack_exec__ = (moduleId) => (__webpack_require__(__webpack_require__.s = moduleId))
var __webpack_exports__ = (__webpack_exec__("(instrument)/./src/instrumentation.ts"));
module.exports = __webpack_exports__;

})();