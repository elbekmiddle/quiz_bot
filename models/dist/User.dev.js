"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports["default"] = void 0;

var _mongoose = _interopRequireDefault(require("mongoose"));

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { "default": obj }; }

var userSchema = new _mongoose["default"].Schema({
  chatId: {
    type: Number,
    required: true,
    unique: true
  },
  rating: {
    type: Number,
    "default": 0
  }
});

var _default = _mongoose["default"].model('User', userSchema);

exports["default"] = _default;