import { ShaderNode } from "../../../base";
import { ConcretePrecisionType } from "../../../type";

export default class SubtractNode extends ShaderNode {
    concretePrecisionType = ConcretePrecisionType.AutoScale;

    generateCode () {
        return `${this.getOutputVarDefine(0)} = ${this.getInputValue(0)} - ${this.getInputValue(1)};`;
    }
}

