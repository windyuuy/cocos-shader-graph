import { NormalSpace } from "../../../type";
import InputNode from "../InputNode";

export default class AmbientNode extends InputNode {
	constructor(data) {
		super(data)

		this.depVarings.push(NormalSpace.World);
	}

	generateCode() {
		return `float fAmb = dot(worldNormal, vec3(0.0, -1.0, 0.0)) * 0.5 + 0.5;
vec3 ambDiff = mix(cc_ambientSky.rgb, cc_ambientGround.rgb, fAmb) * cc_ambientSky.w;
${this.getOutputVarDefine(0)} = ambDiff;`;
	}
}

