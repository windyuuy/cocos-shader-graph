"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const type_1 = require("../../../type");
const InputNode_1 = __importDefault(require("../InputNode"));
class AmbientNode extends InputNode_1.default {
    constructor(data) {
        super(data);
        this.depVarings.push(type_1.NormalSpace.World);
    }
    generateCode() {
        return `float fAmb = dot(worldNormal, vec3(0.0, -1.0, 0.0)) * 0.5 + 0.5;
vec3 ambDiff = mix(cc_ambientSky.rgb, cc_ambientGround.rgb, fAmb) * cc_ambientSky.w;
${this.getOutputVarDefine(0)} = ambDiff;`;
    }
}
exports.default = AmbientNode;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQW1iaWVudE5vZGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zb3VyY2UvcGFuZWwvb3BlcmF0aW9uL25vZGVzL2lucHV0L2FtYmllbnQvQW1iaWVudE5vZGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7QUFBQSx3Q0FBNEM7QUFDNUMsNkRBQXFDO0FBRXJDLE1BQXFCLFdBQVksU0FBUSxtQkFBUztJQUNqRCxZQUFZLElBQUk7UUFDZixLQUFLLENBQUMsSUFBSSxDQUFDLENBQUE7UUFFWCxJQUFJLENBQUMsVUFBVSxDQUFDLElBQUksQ0FBQyxrQkFBVyxDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQ3pDLENBQUM7SUFFRCxZQUFZO1FBQ1gsT0FBTzs7RUFFUCxJQUFJLENBQUMsa0JBQWtCLENBQUMsQ0FBQyxDQUFDLGFBQWEsQ0FBQztJQUN6QyxDQUFDO0NBQ0Q7QUFaRCw4QkFZQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IE5vcm1hbFNwYWNlIH0gZnJvbSBcIi4uLy4uLy4uL3R5cGVcIjtcclxuaW1wb3J0IElucHV0Tm9kZSBmcm9tIFwiLi4vSW5wdXROb2RlXCI7XHJcblxyXG5leHBvcnQgZGVmYXVsdCBjbGFzcyBBbWJpZW50Tm9kZSBleHRlbmRzIElucHV0Tm9kZSB7XHJcblx0Y29uc3RydWN0b3IoZGF0YSkge1xyXG5cdFx0c3VwZXIoZGF0YSlcclxuXHJcblx0XHR0aGlzLmRlcFZhcmluZ3MucHVzaChOb3JtYWxTcGFjZS5Xb3JsZCk7XHJcblx0fVxyXG5cclxuXHRnZW5lcmF0ZUNvZGUoKSB7XHJcblx0XHRyZXR1cm4gYGZsb2F0IGZBbWIgPSBkb3Qod29ybGROb3JtYWwsIHZlYzMoMC4wLCAtMS4wLCAwLjApKSAqIDAuNSArIDAuNTtcclxudmVjMyBhbWJEaWZmID0gbWl4KGNjX2FtYmllbnRTa3kucmdiLCBjY19hbWJpZW50R3JvdW5kLnJnYiwgZkFtYikgKiBjY19hbWJpZW50U2t5Lnc7XHJcbiR7dGhpcy5nZXRPdXRwdXRWYXJEZWZpbmUoMCl9ID0gYW1iRGlmZjtgO1xyXG5cdH1cclxufVxyXG5cclxuIl19