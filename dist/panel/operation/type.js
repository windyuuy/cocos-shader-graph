"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NormalMapSpace = exports.ViewDirectionSpace = exports.NormalSpace = exports.PositionSpace = exports.TextureConcretePrecision = exports.ConcretePrecisionType = void 0;
var ConcretePrecisionType;
(function (ConcretePrecisionType) {
    ConcretePrecisionType[ConcretePrecisionType["Min"] = 0] = "Min";
    ConcretePrecisionType[ConcretePrecisionType["Max"] = 1] = "Max";
    ConcretePrecisionType[ConcretePrecisionType["Fixed"] = 2] = "Fixed";
    ConcretePrecisionType[ConcretePrecisionType["Texture"] = 3] = "Texture";
})(ConcretePrecisionType = exports.ConcretePrecisionType || (exports.ConcretePrecisionType = {}));
var TextureConcretePrecision;
(function (TextureConcretePrecision) {
    TextureConcretePrecision[TextureConcretePrecision["Texture2D"] = 100] = "Texture2D";
    TextureConcretePrecision[TextureConcretePrecision["TextureCube"] = 101] = "TextureCube";
})(TextureConcretePrecision = exports.TextureConcretePrecision || (exports.TextureConcretePrecision = {}));
;
var PositionSpace;
(function (PositionSpace) {
    PositionSpace[PositionSpace["Object"] = 0] = "Object";
    PositionSpace[PositionSpace["View"] = 1] = "View";
    PositionSpace[PositionSpace["World"] = 2] = "World";
    PositionSpace[PositionSpace["Tangent"] = 3] = "Tangent";
    PositionSpace[PositionSpace["AbsoluteWorld"] = 4] = "AbsoluteWorld";
})(PositionSpace = exports.PositionSpace || (exports.PositionSpace = {}));
var NormalSpace;
(function (NormalSpace) {
    // Object = 100,
    NormalSpace[NormalSpace["Base"] = 100] = "Base";
    NormalSpace[NormalSpace["Object"] = 100] = "Object";
    NormalSpace[NormalSpace["View"] = 101] = "View";
    NormalSpace[NormalSpace["World"] = 102] = "World";
    NormalSpace[NormalSpace["Tangent"] = 103] = "Tangent";
})(NormalSpace = exports.NormalSpace || (exports.NormalSpace = {}));
var ViewDirectionSpace;
(function (ViewDirectionSpace) {
    // Object = 200,
    ViewDirectionSpace[ViewDirectionSpace["Base"] = 200] = "Base";
    ViewDirectionSpace[ViewDirectionSpace["Object"] = 200] = "Object";
    ViewDirectionSpace[ViewDirectionSpace["View"] = 201] = "View";
    ViewDirectionSpace[ViewDirectionSpace["World"] = 202] = "World";
    ViewDirectionSpace[ViewDirectionSpace["Tangent"] = 203] = "Tangent";
})(ViewDirectionSpace = exports.ViewDirectionSpace || (exports.ViewDirectionSpace = {}));
exports.NormalMapSpace = 300;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidHlwZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NvdXJjZS9wYW5lbC9vcGVyYXRpb24vdHlwZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFDQSxJQUFZLHFCQUtYO0FBTEQsV0FBWSxxQkFBcUI7SUFDN0IsK0RBQUcsQ0FBQTtJQUNILCtEQUFHLENBQUE7SUFDSCxtRUFBSyxDQUFBO0lBQ0wsdUVBQU8sQ0FBQTtBQUNYLENBQUMsRUFMVyxxQkFBcUIsR0FBckIsNkJBQXFCLEtBQXJCLDZCQUFxQixRQUtoQztBQUVELElBQVksd0JBR1g7QUFIRCxXQUFZLHdCQUF3QjtJQUNoQyxtRkFBZSxDQUFBO0lBQ2YsdUZBQWlCLENBQUE7QUFDckIsQ0FBQyxFQUhXLHdCQUF3QixHQUF4QixnQ0FBd0IsS0FBeEIsZ0NBQXdCLFFBR25DO0FBQUEsQ0FBQztBQUdGLElBQVksYUFNWDtBQU5ELFdBQVksYUFBYTtJQUNyQixxREFBVSxDQUFBO0lBQ1YsaURBQUksQ0FBQTtJQUNKLG1EQUFLLENBQUE7SUFDTCx1REFBTyxDQUFBO0lBQ1AsbUVBQWEsQ0FBQTtBQUNqQixDQUFDLEVBTlcsYUFBYSxHQUFiLHFCQUFhLEtBQWIscUJBQWEsUUFNeEI7QUFFRCxJQUFZLFdBT1g7QUFQRCxXQUFZLFdBQVc7SUFDbkIsZ0JBQWdCO0lBQ2hCLCtDQUFVLENBQUE7SUFDVixtREFBWSxDQUFBO0lBQ1osK0NBQUksQ0FBQTtJQUNKLGlEQUFLLENBQUE7SUFDTCxxREFBTyxDQUFBO0FBQ1gsQ0FBQyxFQVBXLFdBQVcsR0FBWCxtQkFBVyxLQUFYLG1CQUFXLFFBT3RCO0FBRUQsSUFBWSxrQkFPWDtBQVBELFdBQVksa0JBQWtCO0lBQzFCLGdCQUFnQjtJQUNoQiw2REFBVSxDQUFBO0lBQ1YsaUVBQVksQ0FBQTtJQUNaLDZEQUFJLENBQUE7SUFDSiwrREFBSyxDQUFBO0lBQ0wsbUVBQU8sQ0FBQTtBQUNYLENBQUMsRUFQVyxrQkFBa0IsR0FBbEIsMEJBQWtCLEtBQWxCLDBCQUFrQixRQU83QjtBQUVZLFFBQUEsY0FBYyxHQUFHLEdBQUcsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIlxuZXhwb3J0IGVudW0gQ29uY3JldGVQcmVjaXNpb25UeXBlIHtcbiAgICBNaW4sXG4gICAgTWF4LFxuICAgIEZpeGVkLFxuICAgIFRleHR1cmUsXG59XG5cbmV4cG9ydCBlbnVtIFRleHR1cmVDb25jcmV0ZVByZWNpc2lvbiB7XG4gICAgVGV4dHVyZTJEID0gMTAwLFxuICAgIFRleHR1cmVDdWJlID0gMTAxXG59O1xuXG5cbmV4cG9ydCBlbnVtIFBvc2l0aW9uU3BhY2Uge1xuICAgIE9iamVjdCA9IDAsXG4gICAgVmlldyxcbiAgICBXb3JsZCxcbiAgICBUYW5nZW50LFxuICAgIEFic29sdXRlV29ybGRcbn1cblxuZXhwb3J0IGVudW0gTm9ybWFsU3BhY2Uge1xuICAgIC8vIE9iamVjdCA9IDEwMCxcbiAgICBCYXNlID0gMTAwLFxuICAgIE9iamVjdCA9IDEwMCxcbiAgICBWaWV3LFxuICAgIFdvcmxkLFxuICAgIFRhbmdlbnQsXG59XG5cbmV4cG9ydCBlbnVtIFZpZXdEaXJlY3Rpb25TcGFjZSB7XG4gICAgLy8gT2JqZWN0ID0gMjAwLFxuICAgIEJhc2UgPSAyMDAsXG4gICAgT2JqZWN0ID0gMjAwLFxuICAgIFZpZXcsXG4gICAgV29ybGQsXG4gICAgVGFuZ2VudCxcbn1cblxuZXhwb3J0IGNvbnN0IE5vcm1hbE1hcFNwYWNlID0gMzAwO1xuIl19