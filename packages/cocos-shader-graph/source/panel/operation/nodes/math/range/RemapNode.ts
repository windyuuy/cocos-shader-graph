import { ShaderNode, ShaderSlot } from "../../../base";
import { ConcretePrecisionType } from "../../../type";

export default class RemapNode extends ShaderNode {
    concretePrecisionType = ConcretePrecisionType.Fixed;

    generateCode() {
        let In = this.getInputValue(0);
        let InMinMax = this.getInputValue(1);
        let OutMinMax = this.getInputValue(2);
        return `${this.getOutputVarDefine(0)} = ${OutMinMax}.x + (${In} - ${InMinMax}.x) * (${OutMinMax}.y - ${OutMinMax}.x) / (${InMinMax}.y - ${InMinMax}.x);`;
    }

    calcSlotInputPrecision(slot: ShaderSlot) {
        if (slot.connectSlot) {
            return slot.connectSlot.concretePrecision
        } else {
            return slot.concretePrecision
        }
    }

    isSlotConnected(slot: ShaderSlot): boolean {
        return !!slot.connectSlot
    }

    calcConcretePrecision() {
        let In = this.getSlotWithSlotName("In")!
        let Out = this.getSlotWithSlotName("Out")!
        let InPrecesion = this.calcSlotInputPrecision(In)
        In._concretePrecision = InPrecesion
        Out._concretePrecision = InPrecesion

        let InMinMax = this.getSlotWithSlotName("In Min Max")
        if (InMinMax) {
            InMinMax._concretePrecision = 2
        }
        let OutMinMax = this.getSlotWithSlotName("Out Min Max")
        if (OutMinMax) {
            OutMinMax._concretePrecision = 2
        }
    }
}

