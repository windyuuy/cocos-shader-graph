"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NormalMapSpace = exports.ViewDirectionSpace = exports.NormalSpace = exports.PositionSpace = exports.TextureConcretePrecision = exports.ConcretePrecisionType = void 0;
var ConcretePrecisionType;
(function (ConcretePrecisionType) {
    ConcretePrecisionType[ConcretePrecisionType["Min"] = 0] = "Min";
    ConcretePrecisionType[ConcretePrecisionType["Max"] = 1] = "Max";
    ConcretePrecisionType[ConcretePrecisionType["Fixed"] = 2] = "Fixed";
    ConcretePrecisionType[ConcretePrecisionType["Texture"] = 3] = "Texture";
    ConcretePrecisionType[ConcretePrecisionType["AutoScale"] = 4] = "AutoScale";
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidHlwZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NvdXJjZS9wYW5lbC9vcGVyYXRpb24vdHlwZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFDQSxJQUFZLHFCQU1YO0FBTkQsV0FBWSxxQkFBcUI7SUFDN0IsK0RBQUcsQ0FBQTtJQUNILCtEQUFHLENBQUE7SUFDSCxtRUFBSyxDQUFBO0lBQ0wsdUVBQU8sQ0FBQTtJQUNQLDJFQUFTLENBQUE7QUFDYixDQUFDLEVBTlcscUJBQXFCLEdBQXJCLDZCQUFxQixLQUFyQiw2QkFBcUIsUUFNaEM7QUFFRCxJQUFZLHdCQUdYO0FBSEQsV0FBWSx3QkFBd0I7SUFDaEMsbUZBQWUsQ0FBQTtJQUNmLHVGQUFpQixDQUFBO0FBQ3JCLENBQUMsRUFIVyx3QkFBd0IsR0FBeEIsZ0NBQXdCLEtBQXhCLGdDQUF3QixRQUduQztBQUFBLENBQUM7QUFHRixJQUFZLGFBTVg7QUFORCxXQUFZLGFBQWE7SUFDckIscURBQVUsQ0FBQTtJQUNWLGlEQUFJLENBQUE7SUFDSixtREFBSyxDQUFBO0lBQ0wsdURBQU8sQ0FBQTtJQUNQLG1FQUFhLENBQUE7QUFDakIsQ0FBQyxFQU5XLGFBQWEsR0FBYixxQkFBYSxLQUFiLHFCQUFhLFFBTXhCO0FBRUQsSUFBWSxXQU9YO0FBUEQsV0FBWSxXQUFXO0lBQ25CLGdCQUFnQjtJQUNoQiwrQ0FBVSxDQUFBO0lBQ1YsbURBQVksQ0FBQTtJQUNaLCtDQUFJLENBQUE7SUFDSixpREFBSyxDQUFBO0lBQ0wscURBQU8sQ0FBQTtBQUNYLENBQUMsRUFQVyxXQUFXLEdBQVgsbUJBQVcsS0FBWCxtQkFBVyxRQU90QjtBQUVELElBQVksa0JBT1g7QUFQRCxXQUFZLGtCQUFrQjtJQUMxQixnQkFBZ0I7SUFDaEIsNkRBQVUsQ0FBQTtJQUNWLGlFQUFZLENBQUE7SUFDWiw2REFBSSxDQUFBO0lBQ0osK0RBQUssQ0FBQTtJQUNMLG1FQUFPLENBQUE7QUFDWCxDQUFDLEVBUFcsa0JBQWtCLEdBQWxCLDBCQUFrQixLQUFsQiwwQkFBa0IsUUFPN0I7QUFFWSxRQUFBLGNBQWMsR0FBRyxHQUFHLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJcbmV4cG9ydCBlbnVtIENvbmNyZXRlUHJlY2lzaW9uVHlwZSB7XG4gICAgTWluLFxuICAgIE1heCxcbiAgICBGaXhlZCxcbiAgICBUZXh0dXJlLFxuICAgIEF1dG9TY2FsZSxcbn1cblxuZXhwb3J0IGVudW0gVGV4dHVyZUNvbmNyZXRlUHJlY2lzaW9uIHtcbiAgICBUZXh0dXJlMkQgPSAxMDAsXG4gICAgVGV4dHVyZUN1YmUgPSAxMDFcbn07XG5cblxuZXhwb3J0IGVudW0gUG9zaXRpb25TcGFjZSB7XG4gICAgT2JqZWN0ID0gMCxcbiAgICBWaWV3LFxuICAgIFdvcmxkLFxuICAgIFRhbmdlbnQsXG4gICAgQWJzb2x1dGVXb3JsZFxufVxuXG5leHBvcnQgZW51bSBOb3JtYWxTcGFjZSB7XG4gICAgLy8gT2JqZWN0ID0gMTAwLFxuICAgIEJhc2UgPSAxMDAsXG4gICAgT2JqZWN0ID0gMTAwLFxuICAgIFZpZXcsXG4gICAgV29ybGQsXG4gICAgVGFuZ2VudCxcbn1cblxuZXhwb3J0IGVudW0gVmlld0RpcmVjdGlvblNwYWNlIHtcbiAgICAvLyBPYmplY3QgPSAyMDAsXG4gICAgQmFzZSA9IDIwMCxcbiAgICBPYmplY3QgPSAyMDAsXG4gICAgVmlldyxcbiAgICBXb3JsZCxcbiAgICBUYW5nZW50LFxufVxuXG5leHBvcnQgY29uc3QgTm9ybWFsTWFwU3BhY2UgPSAzMDA7XG4iXX0=