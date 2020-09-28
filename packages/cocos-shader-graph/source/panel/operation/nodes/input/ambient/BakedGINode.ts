import InputNode from "../InputNode";

export default class BakedGINode extends InputNode {

	generateCode() {
		return `${this.getOutputVarDefine(0)} = vec3(0.0);`;
	}
}
